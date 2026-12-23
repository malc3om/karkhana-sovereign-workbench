"""Repo integrity tests - stdlib only, matching the rest of the suite.

Run:  python -m pytest tests/

These guard the failure mode that is invisible in review: a document, comment
or data file pointing at a file that does not exist. PS 26117 is graded partly
on verifiable claims, and "ARCHITECTURE.md 4.3" reads exactly like a verified
claim right up until someone follows the reference and finds nothing there.
"""
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from orchestrator import config, registry  # noqa: E402

SCANNED_SUFFIXES = {".md", ".py", ".yaml", ".yml", ".ts"}
SKIP_DIRS = {"node_modules", "__pycache__", ".git", ".chrome-smoke", "ui",
             "workspace", "dist", "bundle", ".pytest_cache"}

# Documents that exist outside this package root. The design dossier is a
# sibling of the repo, linked from README as ../.
KNOWN_EXTERNAL = {Path(__file__).name}

# Documents cited as PLANNED deliverables rather than as existing files. Each is
# a required artifact the locked docs have not produced yet, so the citation is
# a promise rather than a link. Listed by name on purpose: adding an entry here
# means someone states why, instead of the check quietly widening until it
# starts passing things it should not. See docs/03-backend-architecture-and-flows.md
# section 14, "What is NOT built (locked - do not claim)".
PLANNED_ARTIFACTS = {
    "eval/report.md",  # doc 02 R-C2-3 / R-X-6: eval harness calibration report
    "STATE.md",        # doc 03 section 14: session-resume state, not built
}


def _scannable_files():
    for path in ROOT.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in SCANNED_SUFFIXES:
            continue
        if any(part in SKIP_DIRS for part in path.relative_to(ROOT).parts):
            continue
        yield path


def _document_targets():
    """Every existing *.md name reachable from the workspace root.

    The workspace root is sihe/, NOT this package. ARCHITECTURE.md,
    IMPLEMENTATION_PLAN.md, PRODUCT.md, the design dossier and the user guide
    all live one level ABOVE sovereign-workbench/, alongside it. An earlier
    version of this check searched only the package directory and reported four
    working citations as broken - worse than having no check at all, because
    the response is to "correct" references that were correct from the start.
    """
    names = set()
    for base in (ROOT, ROOT.parent):
        for path in base.glob("*.md"):
            names.add(path.name)
    for path in ROOT.rglob("*.md"):
        if ".git" not in path.parts:
            names.add(path.name)
    return names


def test_no_references_to_documents_that_do_not_exist():
    """Every *.md a file names as a navigational reference must exist.

    Three draft documents were renamed into docs/0N-*.md at lock time and the
    citations were left behind in code comments, the registry and the role
    README. A dangling citation is a broken link to a human reader and a false
    claim to a jury, so it fails the build.

    Scoped deliberately. A bare "any *.md token" rule also fires on prose that
    names something unbuilt - doc 03's "What is NOT built" section lists
    `STATE.md` and doc 02 cites a future `eval/report.md`. Those are honest
    statements about absent work rather than links, so they are allowlisted by
    name in PLANNED_ARTIFACTS instead of being papered over with a narrower
    regex that would also hide real breakage.

    This file is excluded: it must be able to name the dead documents to
    explain what it guards against, and a test that cannot pass on its own
    prose is a test that gets deleted.
    """
    known = _document_targets() | PLANNED_ARTIFACTS
    # Capture the whole citation INCLUDING any leading ./ or ../ . The previous
    # leading-character class could not match '.', so "../X.md" was never
    # captured with its prefix: it degraded to a bare "X.md" and was then only
    # name-checked. That silently exempts precisely the form a document outside
    # the package root has to be cited in, which is how a wrong-depth
    # "../PS26117_AUDIT_REPORT.md" shipped green while pointing at nothing.
    pattern = re.compile(r"((?:\.{1,2}/)*[A-Za-z0-9_][A-Za-z0-9._/-]*\.md)")
    broken = []
    for path in _scannable_files():
        if path.name in KNOWN_EXTERNAL:
            continue
        text = path.read_text(encoding="utf-8", errors="replace")
        rel = path.relative_to(ROOT)
        for match in pattern.findall(text):
            if "*" in match:
                # An extension glob such as "*.md", not a file reference.
                continue
            if match.startswith(("./", "../")):
                # Explicitly relative: the author is asserting a specific depth,
                # so the depth IS the claim. Resolve only against the citing
                # file's own directory - no name fallback, which is the whole
                # point of handling this branch separately.
                if not (path.parent / match).is_file():
                    broken.append(
                        f"{rel} references missing path {match} "
                        f"(resolved against {path.parent})"
                    )
                continue
            if "/." in match:
                # An extension list such as ".txt/.md" - a glob, not a filename.
                # Checked here, after the relative branch has returned, so it
                # cannot be used to excuse a "../" citation.
                continue
            if "/" in match:
                # Path-shaped and repo-relative. It must resolve against the
                # citing file, the repo root, or the KB root - the last because
                # deliverable locators like [okf/approval-note.md, L14-L52] are
                # KB-root-relative by convention, and they are data rather than
                # links. A bare "does this filename exist anywhere" fallback is
                # deliberately NOT used here: it accepts any depth, which is how
                # two wrong-depth citations stayed green.
                if match in PLANNED_ARTIFACTS:
                    continue
                if any((base / match).is_file()
                       for base in (path.parent, ROOT, ROOT / "kb")):
                    continue
                broken.append(f"{rel} references missing path {match}")
            elif match not in known:
                broken.append(f"{rel} references {match}")
    assert not broken, "dangling document references:\n" + "\n".join(sorted(set(broken)))


def test_registry_parses_and_matches_the_approved_policy():
    """models/registry.yaml must load and obey the eligibility rules.

    Guarded because the registry is data, not code: nothing in the type checker
    catches a malformed entry, and an unapproved checkpoint reaching a user is
    the failure the registry's own `status` field exists to prevent.
    """
    reg = registry.Registry.load(config.REGISTRY_PATH)
    assert reg.all_entries, "registry is empty"
    for entry in reg.all_entries:
        assert entry.status in registry.LIFECYCLE, \
            f"{entry.id} has status {entry.status!r}, not one of {registry.LIFECYCLE}"
        assert entry.license, f"{entry.id} has no license recorded"
        assert entry.devices, f"{entry.id} declares no devices"
        for device in entry.devices:
            assert device in registry.DEVICES, \
                f"{entry.id} declares unknown device {device!r}"
    assert reg.model_ids(), "no model is eligible for routing"


def test_no_third_party_import_without_a_declaration():
    """Every third-party import must appear in some requirements file.

    Pillow was importable on the build machine and absent from requirements.txt
    everywhere else, so a clean install degraded silently. Enumerated rather
    than derived from installed packages, because the point is to catch what a
    fresh machine would NOT have.
    """
    declared = set()
    for name in ("requirements.txt", "requirements-dev.txt", "requirements-routing.txt"):
        path = ROOT / "orchestrator" / name
        if not path.is_file():
            continue
        for line in path.read_text(encoding="utf-8").splitlines():
            # Requirement lines only. A prose comment may name a package while
            # explaining why it is NOT installed, and matching that would make
            # this check pass on a file that declares nothing.
            stripped = line.strip()
            if not stripped or stripped.startswith("#"):
                continue
            declared.add(re.sub(r"[<>=!~;\[ ].*$", "", stripped).strip().lower())
    # module -> distribution that provides it
    mapping = {
        "yaml": "pyyaml", "docx": "python-docx", "pptx": "python-pptx",
        "multipart": "python-multipart", "argon2": "argon2-cffi",
        "pil": "pillow", "fastapi": "fastapi", "httpx": "httpx",
    }
    import_re = re.compile(r"^\s*(?:from|import)\s+([A-Za-z_][A-Za-z0-9_]*)", re.M)
    missing = []
    for path in _scannable_files():
        if path.suffix != ".py":
            continue
        text = path.read_text(encoding="utf-8", errors="replace")
        for module in set(import_re.findall(text)):
            dist = mapping.get(module.lower())
            if dist and dist not in declared:
                missing.append(f"{path.relative_to(ROOT)} imports {module} ({dist} undeclared)")
    assert not missing, "undeclared dependencies:\n" + "\n".join(sorted(set(missing)))

def test_registry_yaml_is_valid_yaml():
    """A YAML syntax error must fail here, not at first request on the venue."""
    data = yaml.safe_load((ROOT / "models" / "registry.yaml").read_text(encoding="utf-8"))
    assert isinstance(data, dict) and "registry" in data
    assert isinstance(data["registry"], list) and data["registry"]


def test_generated_ui_is_current_with_the_frontend_sources():
    """ui/ is served verbatim, so a stale build means a stale product.

    Comparing mtimes is the cheap check that catches "forgot to build": the
    served index.html must be at least as new as everything in frontend/src.
    """
    served = ROOT / "ui" / "index.html"
    assert served.is_file(), "ui/index.html missing; run `bun run build`"
    newest = max(
        p.stat().st_mtime for p in (ROOT / "frontend" / "src").rglob("*") if p.is_file()
    )
    assert served.stat().st_mtime >= newest, (
        "ui/index.html is older than frontend/src - run `bun run build`"
    )
