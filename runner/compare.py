"""Isolated answer comparator and custom checker runner."""

from __future__ import annotations

import argparse
import ast
import io
import json
import math
import os
import resource
import sys
from contextlib import redirect_stdout, suppress
from dataclasses import dataclass
from typing import Any

RLIMIT_AS_BYTES = 384 << 20
RLIMIT_FSIZE_BYTES = 4 << 20
RLIMIT_NOFILE_COUNT = 32
RLIMIT_NPROC_COUNT = 16
MAX_ARRAY_INDEX = 4_294_967_294

# Exact 25-character JavaScript whitespace set matching shared/answers.ts and constraints.py.
JS_SPACES = (
    "\t\n\v\f\r \u00a0\u1680\u2028\u2029\u202f\u205f\u3000\ufeff"
    + "".join(chr(code) for code in range(0x2000, 0x200B))
)


@dataclass(frozen=True, slots=True)
class CanonicalOk:
    value: str


@dataclass(frozen=True, slots=True)
class CanonicalError:
    message: str


@dataclass(frozen=True, slots=True)
class CheckerLoaded:
    check_fn: Any


@dataclass(frozen=True, slots=True)
class CheckerLoadError:
    message: str


@dataclass(frozen=True, slots=True)
class CheckItemResult:
    ok: bool
    error: str | None = None

    def to_dict(self) -> dict[str, Any]:
        if self.error is not None:
            return {"ok": self.ok, "error": self.error}
        return {"ok": self.ok}


def _set_rlimit(limit_kind: int, limit_value: int) -> None:
    _soft, hard = resource.getrlimit(limit_kind)
    target = limit_value if hard == resource.RLIM_INFINITY else min(limit_value, hard)
    resource.setrlimit(limit_kind, (target, target))


def apply_rlimits(timeout_sec: float) -> None:
    """Apply POSIX resource limits before running comparison or custom checkers."""
    cpu_sec = max(1, math.ceil(timeout_sec) + 1)
    _set_rlimit(resource.RLIMIT_CPU, cpu_sec)
    _set_rlimit(resource.RLIMIT_FSIZE, RLIMIT_FSIZE_BYTES)
    _set_rlimit(resource.RLIMIT_NOFILE, RLIMIT_NOFILE_COUNT)
    if sys.platform == "linux":
        _set_rlimit(resource.RLIMIT_AS, RLIMIT_AS_BYTES)
        _set_rlimit(resource.RLIMIT_NPROC, RLIMIT_NPROC_COUNT)


def _js_array_index(key: str) -> int | None:
    if not key or len(key) > 10:
        return None
    if key == "0":
        return 0
    if key[0] == "0" or not all("0" <= ch <= "9" for ch in key):
        return None
    number = int(key)
    return number if number <= MAX_ARRAY_INDEX else None


def _normalize_value(value: Any) -> Any:
    if value is None or isinstance(value, bool):
        return value
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        if math.isnan(value):
            raise ValueError("NaN is not a valid literal")
        if value == 0.0:
            return 0
        if math.isfinite(value) and value.is_integer():
            return int(value)
        return value
    if isinstance(value, str):
        return value
    if isinstance(value, (list, tuple)):
        return [_normalize_value(item) for item in value]
    if isinstance(value, dict):
        indexed: list[tuple[int, str]] = []
        named: list[str] = []
        for key in value:
            if not isinstance(key, str):
                raise TypeError("dictionary key must be a string")
            idx = _js_array_index(key)
            if idx is not None:
                indexed.append((idx, key))
            else:
                named.append(key)
        indexed.sort(key=lambda pair: pair[0])
        ordered: dict[str, Any] = {}
        for _idx, key in indexed:
            ordered[key] = _normalize_value(value[key])
        for key in named:
            ordered[key] = _normalize_value(value[key])
        return ordered
    raise ValueError(f"unsupported literal type: {type(value).__name__}")


def _canonical_repr(value: Any) -> str:
    if value is None:
        return "None"
    if isinstance(value, bool):
        return "True" if value else "False"
    if isinstance(value, int):
        return str(value)
    if isinstance(value, float):
        if math.isinf(value):
            return "Infinity" if value > 0 else "-Infinity"
        return repr(value)
    if isinstance(value, str):
        return repr(value)
    if isinstance(value, list):
        return "[" + ", ".join(_canonical_repr(item) for item in value) + "]"
    if isinstance(value, dict):
        parts = [f"{k!r}: {_canonical_repr(v)}" for k, v in value.items()]
        return "{" + ", ".join(parts) + "}"
    raise ValueError(f"unsupported canonical type: {type(value).__name__}")


def _canonical_call(order: str, text: str) -> CanonicalOk | CanonicalError:
    stripped = text.strip(JS_SPACES)
    if not stripped:
        return CanonicalError("empty literal")
    try:
        parsed = ast.literal_eval(stripped)
        normalized = _normalize_value(parsed)
    except (SyntaxError, ValueError, TypeError, MemoryError, RecursionError) as exc:
        return CanonicalError(str(exc))

    if not order or order == "exact":
        return CanonicalOk(_canonical_repr(normalized))
    if not isinstance(normalized, list):
        return CanonicalError("value is not a list")
    if order == "any":
        sorted_items = sorted(_canonical_repr(item) for item in normalized)
        return CanonicalOk(json.dumps(sorted_items, ensure_ascii=False))
    if order == "any-nested":
        inner_groups: list[str] = []
        for item in normalized:
            if not isinstance(item, list):
                return CanonicalError("nested item is not a list")
            sorted_inner = sorted(_canonical_repr(elem) for elem in item)
            inner_groups.append(json.dumps(sorted_inner, ensure_ascii=False))
        inner_groups.sort()
        return CanonicalOk(json.dumps(inner_groups, ensure_ascii=False))
    return CanonicalError(f"unsupported order: {order}")


def _compare_builtin(spec: dict[str, Any], expected: str, output: str) -> CheckItemResult:
    from constraints import split_tokens

    if spec["mode"] == "stdio":
        want_tokens = split_tokens(expected)
        got_tokens = split_tokens(output)
        if spec.get("ignoreCase"):
            want_tokens = [token.lower() for token in want_tokens]
            got_tokens = [token.lower() for token in got_tokens]
        return CheckItemResult(ok=want_tokens == got_tokens)

    order = spec.get("order") or "exact"
    want = _canonical_call(order, expected)
    got = _canonical_call(order, output)
    if isinstance(want, CanonicalOk) and isinstance(got, CanonicalOk):
        return CheckItemResult(ok=want.value == got.value)
    return CheckItemResult(ok=False)


def _load_checker(checker_code: str) -> CheckerLoaded | CheckerLoadError:
    ns: dict[str, Any] = {"__name__": "custom_checker"}
    try:
        with redirect_stdout(io.StringIO()):
            compiled = compile(checker_code, "<checker>", "exec")
            exec(compiled, ns)
    except BaseException as exc:
        return CheckerLoadError(f"checker load error: {type(exc).__name__}: {exc}")
    check_fn = ns.get("check")
    if not callable(check_fn):
        return CheckerLoadError("checker load error: missing callable check()")
    return CheckerLoaded(check_fn=check_fn)


def _evaluate_items(payload: dict[str, Any]) -> list[dict[str, Any]]:
    spec: dict[str, Any] = payload["spec"]
    items: list[dict[str, str]] = payload["items"]
    checker_code: str | None = payload.get("checkerCode")

    if checker_code is not None:
        loaded = _load_checker(checker_code)
        if isinstance(loaded, CheckerLoadError):
            return [CheckItemResult(ok=False, error=loaded.message).to_dict() for _ in items]
        results: list[dict[str, Any]] = []
        for item in items:
            try:
                with redirect_stdout(io.StringIO()):
                    ok = bool(loaded.check_fn(item["input"], item["expected"], item["output"]))
                results.append(CheckItemResult(ok=ok).to_dict())
            except BaseException as exc:
                results.append(
                    CheckItemResult(
                        ok=False,
                        error=f"checker error: {type(exc).__name__}: {exc}",
                    ).to_dict()
                )
        return results

    return [
        _compare_builtin(spec, item["expected"], item["output"]).to_dict()
        for item in items
    ]


def _parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Isolated answer comparator.")
    parser.add_argument("--lib-dir", default=None)
    parser.add_argument("--timeout", type=float, default=5.0)
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = _parse_args(sys.argv[1:] if argv is None else argv)
    raw_payload = sys.stdin.buffer.read()
    payload = json.loads(raw_payload.decode("utf-8"))

    result_fd = os.dup(1)
    devnull_fd = os.open(os.devnull, os.O_WRONLY)
    os.dup2(devnull_fd, 1)
    os.close(devnull_fd)

    try:
        if args.lib_dir:
            sys.path.append(args.lib_dir)
        apply_rlimits(args.timeout)
        results = _evaluate_items(payload)
        encoded = json.dumps({"results": results}, ensure_ascii=False).encode("utf-8")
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
