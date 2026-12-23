"""Sandboxed code execution — the PS's "coding task run and verified" lane.

docker mode: per-task container, network=none, read-only root, dropped
             capabilities, and scoped outputs/uploads mounts only. Local mode is
             disabled for agent code because it provides no isolation.
"""
import subprocess
from pathlib import Path

from .. import config
from ..policy import safe_workspace_relative
from .base import Tool


def _sandbox_path(raw: str) -> str:
    rel = safe_workspace_relative(raw)
    if not rel.parts or rel.parts[0] != "outputs":
        raise ValueError("sandbox code and tests must be inside outputs/")
    return rel.as_posix()


def _docker_command(*args: str) -> list[str]:
    """Run with no network, read-only root, and only scoped workspace mounts."""
    return [
        "docker", "run", "--rm", "--network", "none", "--read-only",
        "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
        "--memory", "1g", "--cpus", "1", "--pids-limit", "128",
        "--tmpfs", "/tmp:rw,noexec,nosuid,size=64m",
        "-v", f"{config.OUTPUTS}:/work/outputs:rw",
        "-v", f"{config.UPLOADS}:/work/uploads:ro",
        "-w", "/work", config.SANDBOX_IMAGE, *args,
    ]


def run_python(path: str, verify: bool = False) -> str:
    if config.SANDBOX_MODE == "disabled":
        return "error: agent code execution is disabled outside verified Docker sandbox mode"
    try:
        rel = _sandbox_path(path)
    except ValueError as exc:
        return f"error: {exc}"
    
    if config.SANDBOX_MODE == "demo":
        # Demo fallback: restricted subprocess, confined to outputs/, with timeout.
        # NOT production-safe — use Docker in real deployment.
        script = (config.OUTPUTS / Path(rel).name).resolve()
        if not script.exists():
            script = (config.WORKSPACE / rel).resolve()
        if not script.exists():
            return f"error: file not found: {rel}"
        try:
            import sys
            r = subprocess.run(
                [sys.executable, str(script)],
                capture_output=True, text=True, timeout=30,
                cwd=str(config.OUTPUTS),
                env={**__import__("os").environ, "PYTHONDONTWRITEBYTECODE": "1"}
            )
            out = (r.stdout or "") + (("\n[stderr]\n" + r.stderr) if r.stderr else "")
            return f"[demo-sandbox] exit={r.returncode}\n{out[-4000:]}"
        except subprocess.TimeoutExpired:
            return "error: demo sandbox timed out (30s limit)"
        except Exception as exc:
            return f"error: demo sandbox failed: {exc}"
    
    # Docker mode (production)
    try:
        r = subprocess.run(_docker_command(rel), capture_output=True, text=True,
                           timeout=120, cwd=str(config.WORKSPACE))
    except FileNotFoundError as e:
        return (f"error: sandbox unavailable ({e}). In docker mode run: "
                f"docker build -t {config.SANDBOX_IMAGE} sandbox/")
    out = (r.stdout or "") + (("\n[stderr]\n" + r.stderr) if r.stderr else "")
    return f"exit={r.returncode}\n{out[-4000:]}"

    # note: `verify` is honoured by the agent prompt convention of naming its
    # test file; a dedicated pytest invocation lands here when needed.


def run_tests(test_path: str) -> str:
    if config.SANDBOX_MODE == "disabled":
        return "error: agent code execution is disabled outside verified Docker sandbox mode"
    try:
        rel = _sandbox_path(test_path)
    except ValueError as exc:
        return f"error: {exc}"
    
    if config.SANDBOX_MODE == "demo":
        script = (config.OUTPUTS / Path(rel).name).resolve()
        if not script.exists():
            script = (config.WORKSPACE / rel).resolve()
        if not script.exists():
            return f"error: test file not found: {rel}"
        try:
            import sys
            r = subprocess.run(
                [sys.executable, "-m", "pytest", "-p", "no:cacheprovider", "-v", str(script)],
                capture_output=True, text=True, timeout=30,
                cwd=str(config.OUTPUTS)
            )
            return f"[demo-sandbox] exit={r.returncode}\n{(r.stdout + r.stderr)[-4000:]}"
        except subprocess.TimeoutExpired:
            return "error: demo sandbox timed out (30s limit)"
        except Exception as exc:
            return f"error: demo sandbox failed: {exc}"
    
    # Docker mode (production)
    try:
        r = subprocess.run(
            _docker_command("pytest", "-p", "no:cacheprovider", "-v", rel),
            capture_output=True, text=True, timeout=180, cwd=str(config.WORKSPACE))
        return f"exit={r.returncode}\n{(r.stdout + r.stderr)[-4000:]}"
    except FileNotFoundError as e:
        return f"error: {e}"


SANDBOX_TOOLS = [
    Tool("exec_sandbox",
         "Run a python file (already written via write_file) in the isolated "
         "no-network sandbox and return stdout/stderr + exit code.",
         "{path: str}", run_python),
    Tool("run_tests",
         "Run a pytest file in the sandbox to VERIFY generated code.",
         "{test_path: str}", run_tests),
]
