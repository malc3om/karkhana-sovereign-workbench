"""Tests for the two-host accelerator probe.

The bug these lock down: the scan used to answer "which lane are we in?" from
the local ``nvidia-smi`` even when the engine that loads the weights was a GPU
pod reached over a tunnel. The result was a report saying "no GPU, cpu lane"
above a router that was already serving a 96 GB card, with every ``devices:
[gpu]`` model marked ``wrong_device``.

These tests are about the *honesty* of that report, not about the arithmetic of
a fit, so each one asserts on the words an operator would read as well as the
numbers.
"""
from __future__ import annotations

import unittest
from unittest import mock

from orchestrator import config, hardware, system

# Two real-looking nvidia-smi CSV rows, as the query in system.py asks for them.
_LOCAL_CSV = "0, NVIDIA RTX A4000, 16376, 16000, 550.54.14"
_REMOTE_CSV = "0, NVIDIA RTX PRO 6000 Blackwell Server Edition, 97887, 1024, 595.91.07"
_BANNER = "NVIDIA-SMI 580.65.06   Driver Version: 595.91.07   CUDA Version: 13.2"


class _SshTransport:
    """Stand-in for the ssh transport, keyed on the query being run."""

    def __init__(self, csv: str | None = _REMOTE_CSV, banner: str = _BANNER) -> None:
        self.csv, self.banner, self.calls = csv, banner, []

    def __call__(self, argv, timeout=None):
        self.calls.append(list(argv))
        # The query arrives as "--query-gpu=<fields>", so match the prefix. An
        # exact-element membership test would never fire and the fake would
        # silently answer every probe with the banner.
        if any(a.startswith("--query-gpu") for a in argv):
            return (0, self.csv) if self.csv else (1, "")
        return (0, self.banner)


class AcceleratorTransportTests(unittest.TestCase):
    def setUp(self) -> None:
        self.saved = {name: getattr(config, name) for name in (
            "INFERENCE_SSH", "INFERENCE_SSH_KEY", "INFERENCE_SSH_TIMEOUT_S")}
        system._profile_cache.update({"at": 0.0, "value": None})
        hardware._probe_cache.clear()

    def tearDown(self) -> None:
        for name, value in self.saved.items():
            setattr(config, name, value)
        system._profile_cache.update({"at": 0.0, "value": None})
        hardware._probe_cache.clear()

    # --- the shared parser ---------------------------------------------------

    def test_one_parser_produces_interchangeable_cards_from_either_host(self) -> None:
        """A remote card must be shaped exactly like the same card found locally.

        If the transports owned their own parsing, a field could come back
        UNAVAILABLE on one host and populated on the other, and the fit maths
        would then prefer whichever host happened to be better instrumented.
        """
        remote = system.parse_nvidia_csv(_REMOTE_CSV, "13.2", "over ssh", "inference", "ssh")
        local = system.parse_nvidia_csv(_LOCAL_CSV, "12.4", "locally", "orchestrator", "local")
        self.assertEqual(set(remote[0]), set(local[0]))
        self.assertEqual(remote[0]["host"], "inference")
        self.assertEqual(local[0]["host"], "orchestrator")
        self.assertEqual(remote[0]["vram_total_gb"], 95.6)
        self.assertEqual(remote[0]["vram_free_gb"], 1.0)
        self.assertEqual(local[0]["vram_total_gb"], 16.0)

    def test_short_or_empty_csv_yields_no_cards_rather_than_a_partial_one(self) -> None:
        self.assertEqual(system.parse_nvidia_csv("", "13.2", "s", "inference", "ssh"), [])
        self.assertEqual(system.parse_nvidia_csv("0, truncated, 1", "13.2", "s", "i", "ssh"), [])

    # --- the ssh prefix ------------------------------------------------------

    def test_no_declared_host_means_no_argv_and_no_probe(self) -> None:
        config.INFERENCE_SSH = ""
        self.assertEqual(system._ssh_prefix(), [])
        with mock.patch.object(system, "_run") as run:
            self.assertEqual(system._gpu_inference(), [])
            run.assert_not_called()

    def test_ssh_is_non_interactive_and_never_prints_the_key(self) -> None:
        """BatchMode matters: without it ssh can block on a passphrase prompt.

        The onboarding screen may have no TTY at all, so an ssh that waits for a
        human does not fail -- it hangs, which reads as a broken scan.
        """
        config.INFERENCE_SSH = "root@203.0.113.10:2222"
        config.INFERENCE_SSH_KEY = "/secret/path/id_ed25519"
        argv = system._ssh_prefix()
        self.assertIn("BatchMode=yes", argv)
        self.assertIn("StrictHostKeyChecking=accept-new", argv)
        self.assertIn("-p", argv)
        self.assertIn("2222", argv)
        self.assertIn("root@203.0.113.10", argv)
        self.assertEqual(argv[argv.index("-i") + 1], "/secret/path/id_ed25519")

    def test_unparseable_target_is_reported_not_guessed(self) -> None:
        config.INFERENCE_SSH = ""
        self.assertEqual(system.gpu_inference_error(), "")
        config.INFERENCE_SSH = ":"
        self.assertIn("could not be parsed", system.gpu_inference_error())

    def test_a_failed_connection_is_named_rather_than_looking_like_no_gpu(self) -> None:
        """The dangerous reading is "the pod has no card" when the key was wrong."""
        config.INFERENCE_SSH = "root@pod:22"
        config.INFERENCE_SSH_KEY = ""
        with mock.patch.object(system.shutil, "which", return_value="/usr/bin/ssh"), \
                mock.patch.object(system, "_run", return_value=(255, "Permission denied")):
            self.assertEqual(system._gpu_inference(), [])
            self.assertIn("SWB_SSH_KEY", system.gpu_inference_error())

    # --- the report ----------------------------------------------------------

    def test_remote_card_becomes_the_report_subject(self) -> None:
        config.INFERENCE_SSH = "root@pod:22"
        config.INFERENCE_SSH_KEY = ""
        config.PROFILE_ENV = "auto"
        system.PROFILE_ENV = "auto"
        with mock.patch.object(system.shutil, "which", return_value="/usr/bin/ssh"), \
                mock.patch.object(system, "_run", _SshTransport()), \
                mock.patch.object(hardware, "_gpu_nvidia", return_value=[]), \
                mock.patch.object(hardware, "_gpu_apple", return_value=[]):
            hw = hardware.detect(probe_engine=False)
        summary = hw["gpu_summary"]
        self.assertEqual(summary["lane"], "gpu")
        self.assertEqual(summary["max_vram_gb"], 95.6)
        self.assertEqual(summary["best_card_host"], "inference")
        self.assertIn("RTX PRO 6000", summary["reason"])
        self.assertIn("inference host", summary["reason"])
        self.assertEqual(summary["physical"]["inference_probe"], "ok")
        self.assertEqual(summary["effective"]["source"], "remote probe")

    def test_scan_lane_and_router_lane_cannot_disagree(self) -> None:
        """The whole point: one function decides the lane, so one answer exists."""
        config.INFERENCE_SSH = "root@pod:22"
        config.INFERENCE_SSH_KEY = ""
        system.PROFILE_ENV = "auto"
        with mock.patch.object(system.shutil, "which", return_value="/usr/bin/ssh"), \
                mock.patch.object(system, "_run", _SshTransport()), \
                mock.patch.object(hardware, "_gpu_nvidia", return_value=[]), \
                mock.patch.object(hardware, "_gpu_apple", return_value=[]):
            hw = hardware.detect(probe_engine=False)
            system._profile_cache.update({"at": 0.0, "value": None})
            router = system.detected_profile()
        self.assertEqual(hw["gpu_summary"]["lane"], router["profile"])
        self.assertEqual(hw["gpu_summary"]["effective"]["profile"], router["profile"])

    def test_laptop_only_host_still_reports_the_cpu_lane_honestly(self) -> None:
        """With no remote declared, behaviour is unchanged: no card, cpu lane."""
        config.INFERENCE_SSH = ""
        system.PROFILE_ENV = "auto"
        with mock.patch.object(hardware, "_gpu_nvidia", return_value=[]), \
                mock.patch.object(hardware, "_gpu_apple", return_value=[]):
            hw = hardware.detect(probe_engine=False)
        self.assertEqual(hw["gpu_summary"]["lane"], "cpu")
        self.assertEqual(hw["gpu_summary"]["max_vram_gb"], 0.0)
        self.assertIn("no NVIDIA GPU", hw["gpu_summary"]["reason"])
        self.assertEqual(hw["gpu_summary"]["physical"]["inference_probe"], "not attempted")

    def test_an_operator_override_is_labelled_as_an_override(self) -> None:
        """A lane chosen by a human must never read as a measured result."""
        config.INFERENCE_SSH = ""
        system.PROFILE_ENV = "gpu"
        with mock.patch.object(hardware, "_gpu_nvidia", return_value=[]), \
                mock.patch.object(hardware, "_gpu_apple", return_value=[]):
            hw = hardware.detect(probe_engine=False)
        self.assertEqual(hw["gpu_summary"]["lane"], "gpu")
        self.assertEqual(hw["gpu_summary"]["effective"]["source"], "operator override")
        self.assertIn("no card was measured anywhere", hw["gpu_summary"]["reason"])

    def test_network_access_names_the_ssh_call_instead_of_denying_egress(self) -> None:
        """A hardcoded "no egress" string outlives the config that made it true."""
        config.INFERENCE_SSH = ""
        with mock.patch.object(hardware, "_gpu_nvidia", return_value=[]), \
                mock.patch.object(hardware, "_gpu_apple", return_value=[]):
            self.assertIn("no other outbound call", hardware.detect(probe_engine=False)["network_access"])
        config.INFERENCE_SSH = "root@pod:22"
        with mock.patch.object(system.shutil, "which", return_value="/usr/bin/ssh"), \
                mock.patch.object(system, "_run", _SshTransport()), \
                mock.patch.object(hardware, "_gpu_nvidia", return_value=[]), \
                mock.patch.object(hardware, "_gpu_apple", return_value=[]):
            self.assertIn("ssh call running nvidia-smi on root@pod:22",
                          hardware.detect(probe_engine=False)["network_access"])

    def test_engine_source_stops_claiming_loopback_when_the_engine_is_remote(self) -> None:
        config.INFERENCE_SSH = "root@pod:22"
        response = mock.MagicMock()
        response.json.return_value = {"models": [{"name": "qwen3:4b-instruct"}]}
        response.raise_for_status.return_value = None
        # httpx is imported inside _ollama, so it is patched where it lives.
        import httpx
        with mock.patch.object(httpx, "get", return_value=response):
            result = hardware._ollama()
        self.assertIn("root@pod:22", result["source"])
        self.assertNotIn("loopback only", result["source"])
        self.assertEqual(result["engine_host"], "root@pod:22")


class CapacityBudgetTests(unittest.TestCase):
    """Free VRAM is a cache-policy reading, not a hardware capacity limit.

    A pod kept warm holds most of its VRAM in resident models, so free VRAM
    reads near zero on a card that could hold every model at once. Budgeting
    against it declared the whole registry will_not_fit.
    """

    def _hw(self, free_gb: float, host: str = "inference") -> dict:
        return {
            "gpu_summary": {
                "max_vram_gb": 95.6, "lane": "gpu",
                "best_card": {"name": "NVIDIA RTX PRO 6000", "host": host,
                              "vram_total_gb": 95.6, "vram_free_gb": free_gb,
                              "driver": "595.91.07", "cuda": "13.2"},
            },
            "memory": {"total_gb": 15.7, "available_gb": 3.9,
                       "available_source": "test fixture"},
        }

    def _entry(self, vram_gb: float, devices=("gpu",)):
        from orchestrator.registry import ModelEntry
        return ModelEntry(id="m", provider="ollama", quant="Q4_K_M",
                          vram_gb=vram_gb, devices=list(devices), status="approved",
                          enabled=True, capabilities=["chat"], rank=5)

    def test_a_fully_occupied_card_still_fits_what_it_can_hold(self) -> None:
        row = hardware.score(self._entry(9.0), self._hw(free_gb=1.0))
        self.assertEqual(row["verdict"], "recommended")
        self.assertEqual(row["memory"]["vram_budget_gb"], 95.6)
        self.assertTrue(row["memory"]["vram_free_is_observation"])

    def test_the_basis_names_the_capacity_and_the_observation_separately(self) -> None:
        basis = hardware.score(self._entry(9.0), self._hw(free_gb=1.0))["memory"]["basis"]
        self.assertIn("Budgeted against 95.6 GB of VRAM on the inference host", basis)
        self.assertIn("Observed free VRAM right now is 1.0 GB", basis)
        self.assertIn("evicts idle models on keep_alive", basis)

    def test_a_model_bigger_than_the_card_is_still_refused(self) -> None:
        """Total-VRAM budgeting must not turn the check into a rubber stamp."""
        self.assertEqual(hardware.score(self._entry(120.0), self._hw(free_gb=1.0))["verdict"],
                         "will_not_fit")

    def test_the_headroom_band_is_reported_as_a_swap_not_a_clean_fit(self) -> None:
        """Between 75% and 100% of the card is a real warning, still runnable.

        The operator-facing ``VRAM_BUDGET`` ceiling is the router's job at
        selection time, not this row's, so what is asserted here is the band
        score() itself draws: enough room, but not enough to be comfortable.
        """
        row = hardware.score(self._entry(80.0), self._hw(free_gb=1.0))
        self.assertEqual(row["verdict"], "fits_with_swap")
        self.assertIn("95.6 GB of VRAM on NVIDIA RTX PRO 6000", row["missing_reason"])
        self.assertIn("model swap", row["missing_reason"])

    def test_a_model_that_easily_fits_is_recommended(self) -> None:
        row = hardware.score(self._entry(9.0), self._hw(free_gb=1.0))
        self.assertEqual(row["verdict"], "recommended")
        self.assertIsNone(row["missing_reason"])


if __name__ == "__main__":
    unittest.main()
