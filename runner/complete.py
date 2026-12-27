"""Isolated Jedi code completion worker."""

from __future__ import annotations

import argparse
import importlib.util
import os
import pathlib
import sys
from typing import Any


def _load_common() -> Any:
    common_path = pathlib.Path(__file__).resolve().parent / "_common.py"
    spec = importlib.util.spec_from_file_location("_runner_common_private", common_path)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_COMMON = _load_common()
PRELUDE: str = _COMMON.PRELUDE
PRELUDE_LINES = PRELUDE.count("\n")
RLIMIT_NOFILE_COUNT = 64


def complete_names(code: str, line: int, column: int, mode: str) -> list[str]:
    """Return Jedi completion names excluding private names and keywords."""
    saved_limit = sys.getrecursionlimit()
    import jedi

    # jedi.api raises the recursion limit to 3000 at import. Restore the original value.
    sys.setrecursionlimit(saved_limit)
    jedi.settings.cache_directory = os.environ.get("TMPDIR", os.getcwd())

    if mode == "call":
        source = PRELUDE + code
        target_line = line + PRELUDE_LINES
    else:
        source = code
        target_line = line

    env = jedi.api.environment.SameEnvironment()
    try:
        items = jedi.Script(source, environment=env).complete(target_line, column)
    except ValueError:
        return []
    return [
        item.name
        for item in items
        if not item.name.startswith("_") and item.type != "keyword"
    ]


def _parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Isolated Jedi completion helper.")
    parser.add_argument("--deps-dir", default=None)
    parser.add_argument("--timeout", type=float, default=5.0)
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = _parse_args(sys.argv[1:] if argv is None else argv)

    def _dispatch(payload: dict[str, Any]) -> dict[str, Any]:
        if args.deps_dir:
            sys.path.append(args.deps_dir)
        _COMMON.apply_rlimits(args.timeout, nofile=RLIMIT_NOFILE_COUNT)
        _COMMON.install_seccomp_sandbox()
        names = complete_names(
            payload["code"],
            payload["line"],
            payload["column"],
            payload["mode"],
        )
        return {"names": names}

    return int(_COMMON.run_isolated_json(_dispatch))


if __name__ == "__main__":
    raise SystemExit(main())
