"""Isolated Jedi code completion worker."""

from __future__ import annotations

import argparse
import json
import math
import os
import resource
import sys
from contextlib import suppress
from typing import Any

PRELUDE = (
    "from typing import *\n"
    "import collections, heapq, math, itertools, functools, bisect, string\n"
)
PRELUDE_LINES = PRELUDE.count("\n")
RLIMIT_AS_BYTES = 384 << 20
RLIMIT_FSIZE_BYTES = 4 << 20
RLIMIT_NOFILE_COUNT = 64
RLIMIT_NPROC_COUNT = 16


def _set_rlimit(limit_kind: int, limit_value: int) -> None:
    _soft, hard = resource.getrlimit(limit_kind)
    target = limit_value if hard == resource.RLIM_INFINITY else min(limit_value, hard)
    resource.setrlimit(limit_kind, (target, target))


def apply_rlimits(timeout_sec: float) -> None:
    """Apply POSIX resource limits before running Jedi."""
    cpu_sec = max(1, math.ceil(timeout_sec) + 1)
    _set_rlimit(resource.RLIMIT_CPU, cpu_sec)
    _set_rlimit(resource.RLIMIT_FSIZE, RLIMIT_FSIZE_BYTES)
    _set_rlimit(resource.RLIMIT_NOFILE, RLIMIT_NOFILE_COUNT)
    if sys.platform == "linux":
        _set_rlimit(resource.RLIMIT_AS, RLIMIT_AS_BYTES)
        _set_rlimit(resource.RLIMIT_NPROC, RLIMIT_NPROC_COUNT)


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
    raw_payload = sys.stdin.buffer.read()
    payload: dict[str, Any] = json.loads(raw_payload.decode("utf-8"))

    result_fd = os.dup(1)
    devnull_fd = os.open(os.devnull, os.O_WRONLY)
    os.dup2(devnull_fd, 1)
    os.close(devnull_fd)

    try:
        if args.deps_dir:
            sys.path.append(args.deps_dir)
        apply_rlimits(args.timeout)
        names = complete_names(
            payload["code"],
            payload["line"],
            payload["column"],
            payload["mode"],
        )
        encoded = json.dumps({"names": names}, ensure_ascii=False).encode("utf-8")
        with os.fdopen(result_fd, "wb") as out_stream:
            out_stream.write(encoded)
            out_stream.flush()
    except BaseException:
        with suppress(OSError):
            os.close(result_fd)
        raise
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
