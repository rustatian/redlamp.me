"""Isolated answer comparator and custom checker runner with exact answers.ts/answers.go parity."""

from __future__ import annotations

import argparse
import importlib.util
import io
import json
import math
import pathlib
import sys
from contextlib import redirect_stdout
from dataclasses import dataclass
from typing import Any


def _load_common() -> Any:
    common_path = pathlib.Path(__file__).resolve().parent / "_common.py"
    spec = importlib.util.spec_from_file_location("_runner_common_private", common_path)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_COMMON = _load_common()

MAX_ARRAY_INDEX = 4_294_967_294
_ESCAPES: dict[str, str] = {
    "\\": "\\",
    "'": "'",
    '"': '"',
    "n": "\n",
    "r": "\r",
    "t": "\t",
}
_SHOWN: dict[str, str] = {"\n": "\\n", "\r": "\\r", "\t": "\\t"}
_MARKS = frozenset("[](){},:")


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
class CheckMatch:
    matched: bool

    def to_dict(self) -> dict[str, Any]:
        return {"ok": self.matched}


@dataclass(frozen=True, slots=True)
class CheckError:
    message: str

    def to_dict(self) -> dict[str, Any]:
        return {"ok": False, "error": self.message}


type CheckItemOutcome = CheckMatch | CheckError


def _is_ascii_digit(ch: str) -> bool:
    return "0" <= ch <= "9"


def _is_word_char(ch: str) -> bool:
    return ("a" <= ch <= "z") or ("A" <= ch <= "Z") or ("0" <= ch <= "9") or ch == "_"


def _js_array_index(key: str) -> int | None:
    if not key or len(key) > 10:
        return None
    if key == "0":
        return 0
    if key[0] == "0" or not all(_is_ascii_digit(ch) for ch in key):
        return None
    number = int(key)
    return number if number <= MAX_ARRAY_INDEX else None


def _order_dict(entries: list[tuple[str, Any]]) -> dict[str, Any]:
    # Follow JavaScript object key order: uint32 array indices first, then insertion order.
    values: dict[str, Any] = {}
    order: list[str] = []
    for key, val in entries:
        if key not in values:
            order.append(key)
        values[key] = val
    indexed: list[tuple[int, str]] = []
    named: list[str] = []
    for key in order:
        idx = _js_array_index(key)
        if idx is not None:
            indexed.append((idx, key))
        else:
            named.append(key)
    indexed.sort(key=lambda pair: pair[0])
    ordered: dict[str, Any] = {}
    for _idx, key in indexed:
        ordered[key] = values[key]
    for key in named:
        ordered[key] = values[key]
    return ordered


class _LiteralParser:
    """Zero-regex recursive-descent Python literal parser matching shared/answers.ts."""

    def __init__(self, text: str, spaces: frozenset[str]) -> None:
        self._text = text
        self._len = len(text)
        self._at = 0
        self._spaces = spaces

    def _fail(self) -> ValueError:
        return ValueError(f"no Python literal at character {self._at + 1}")

    def _skip_spaces(self) -> None:
        while self._at < self._len and self._text[self._at] in self._spaces:
            self._at += 1

    def _peek(self) -> str:
        self._skip_spaces()
        if self._at >= self._len:
            raise self._fail()
        return self._text[self._at]

    def _read_number(self) -> float:
        start = self._at
        if self._text[self._at] == "-":
            self._at += 1
        int_start = self._at
        while self._at < self._len and _is_ascii_digit(self._text[self._at]):
            self._at += 1
        has_int = self._at > int_start

        has_frac = False
        if self._at < self._len and self._text[self._at] == ".":
            self._at += 1
            frac_start = self._at
            while self._at < self._len and _is_ascii_digit(self._text[self._at]):
                self._at += 1
            has_frac = self._at > frac_start

        if not has_int and not has_frac:
            self._at = start
            raise self._fail()

        if self._at < self._len and self._text[self._at] in ("e", "E"):
            self._at += 1
            if self._at < self._len and self._text[self._at] in ("+", "-"):
                self._at += 1
            exp_start = self._at
            while self._at < self._len and _is_ascii_digit(self._text[self._at]):
                self._at += 1
            if self._at == exp_start:
                self._at = start
                raise self._fail()

        token = self._text[start : self._at]
        return float(token)

    def _read_string(self) -> str:
        quote = self._text[self._at]
        self._at += 1
        chars: list[str] = []
        while self._at < self._len:
            ch = self._text[self._at]
            self._at += 1
            if ch == quote:
                return "".join(chars)
            if ch == "\n":
                raise self._fail()
            if ch == "\\":
                if self._at >= self._len:
                    raise self._fail()
                esc = self._text[self._at]
                self._at += 1
                plain = _ESCAPES.get(esc)
                if plain is None:
                    raise self._fail()
                chars.append(plain)
            else:
                chars.append(ch)
        raise self._fail()

    def _read_name(self) -> bool | None:
        for word, val in (("True", True), ("False", False), ("None", None)):
            if self._text.startswith(word, self._at):
                end = self._at + len(word)
                if end < self._len and _is_word_char(self._text[end]):
                    raise self._fail()
                self._at = end
                return val
        raise self._fail()

    def _read_sequence(self, closing: str) -> tuple[list[Any], bool]:
        items: list[Any] = []
        comma = False
        ch = self._peek()
        while ch != closing:
            items.append(self._read_value())
            ch = self._peek()
            if ch == ",":
                comma = True
                self._at += 1
                ch = self._peek()
            elif ch != closing:
                raise self._fail()
        self._at += 1
        return items, comma

    def _read_dict(self) -> dict[str, Any]:
        entries: list[tuple[str, Any]] = []
        ch = self._peek()
        while ch != "}":
            key = self._read_value()
            if not isinstance(key, str):
                raise self._fail()
            if self._peek() != ":":
                raise self._fail()
            self._at += 1
            val = self._read_value()
            entries.append((key, val))
            ch = self._peek()
            if ch == ",":
                self._at += 1
                ch = self._peek()
            elif ch != "}":
                raise self._fail()
        self._at += 1
        return _order_dict(entries)

    def _read_value(self) -> Any:
        ch = self._peek()
        if ch == "-" or ch == "." or _is_ascii_digit(ch):
            return self._read_number()
        if ch in ("'", '"'):
            return self._read_string()
        if ch in ("T", "F", "N"):
            return self._read_name()
        if ch == "[":
            self._at += 1
            items, _comma = self._read_sequence("]")
            return items
        if ch == "(":
            self._at += 1
            items, comma = self._read_sequence(")")
            if len(items) == 1 and not comma:
                return items[0]
            return items
        if ch == "{":
            self._at += 1
            return self._read_dict()
        if ch in _MARKS:
            raise self._fail()
        raise self._fail()

    def parse(self) -> Any:
        value = self._read_value()
        self._skip_spaces()
        if self._at != self._len:
            raise self._fail()
        return value


def _format_js_number(value: float) -> str:
    if math.isnan(value):
        return "NaN"
    if math.isinf(value):
        return "Infinity" if value > 0 else "-Infinity"
    if value == 0.0:
        return "0"

    sign = "-" if value < 0 else ""
    text = repr(abs(value))
    if "e" in text:
        mantissa, exp_str = text.split("e", 1)
        exp = int(exp_str)
        digits = mantissa.replace(".", "")
        dot_pos = mantissa.index(".") if "." in mantissa else len(mantissa)
        new_pos = dot_pos + exp
        if -6 <= exp < 21:
            if new_pos <= 0:
                return sign + "0." + ("0" * (-new_pos)) + digits
            if new_pos >= len(digits):
                return sign + digits + ("0" * (new_pos - len(digits)))
            return sign + digits[:new_pos] + "." + digits[new_pos:]
        exp_sign = "+" if exp >= 0 else "-"
        return f"{sign}{mantissa}e{exp_sign}{abs(exp)}"

    if text.endswith(".0"):
        return sign + text[:-2]
    return sign + text


def _repr_py_str(text: str) -> str:
    quote = '"' if "'" in text and '"' not in text else "'"
    parts: list[str] = [quote]
    for ch in text:
        if ch == "\\" or ch == quote:
            parts.append("\\" + ch)
        elif ch in _SHOWN:
            parts.append(_SHOWN[ch])
        else:
            code = ord(ch)
            if code < 0x20 or code == 0x7F:
                parts.append(f"\\x{code:02x}")
            else:
                parts.append(ch)
    parts.append(quote)
    return "".join(parts)


def repr_py(value: Any) -> str:
    """Format a parsed Python literal matching shared/answers.ts and answers.go."""
    if value is None:
        return "None"
    if isinstance(value, bool):
        return "True" if value else "False"
    if isinstance(value, int):
        return _format_js_number(float(value))
    if isinstance(value, float):
        return _format_js_number(value)
    if isinstance(value, str):
        return _repr_py_str(value)
    if isinstance(value, list):
        return "[" + ", ".join(repr_py(item) for item in value) + "]"
    if isinstance(value, dict):
        ordered = _order_dict(list(value.items()))
        parts = [f"{_repr_py_str(key)}: {repr_py(val)}" for key, val in ordered.items()]
        return "{" + ", ".join(parts) + "}"
    raise TypeError(f"unsupported literal type: {type(value).__name__}")


def parse_py(text: str) -> Any:
    """Parse one Python literal using the exact grammar of shared/answers.ts."""
    from constraints import _JS_SPACES

    return _LiteralParser(text, _JS_SPACES).parse()


def _canonical_call(order: str, text: str) -> CanonicalOk | CanonicalError:
    try:
        parsed = parse_py(text)
    except (ValueError, TypeError, MemoryError, RecursionError) as exc:
        return CanonicalError(str(exc))

    if not order or order == "exact":
        return CanonicalOk(repr_py(parsed))
    if not isinstance(parsed, list):
        return CanonicalError("value is not a list")
    if order == "any":
        sorted_items = sorted(repr_py(item) for item in parsed)
        return CanonicalOk(json.dumps(sorted_items, ensure_ascii=False))
    if order == "any-nested":
        inner_groups: list[str] = []
        for item in parsed:
            if not isinstance(item, list):
                return CanonicalError("nested item is not a list")
            sorted_inner = sorted(repr_py(elem) for elem in item)
            inner_groups.append(json.dumps(sorted_inner, ensure_ascii=False))
        inner_groups.sort()
        return CanonicalOk(json.dumps(inner_groups, ensure_ascii=False))
    return CanonicalError(f"unsupported order: {order}")


def _compare_builtin(spec: dict[str, Any], expected: str, output: str) -> CheckItemOutcome:
    from constraints import split_tokens

    if spec["mode"] == "stdio":
        want_tokens = split_tokens(expected)
        got_tokens = split_tokens(output)
        if spec.get("ignoreCase"):
            want_tokens = [token.lower() for token in want_tokens]
            got_tokens = [token.lower() for token in got_tokens]
        return CheckMatch(matched=want_tokens == got_tokens)

    order = spec.get("order") or "exact"
    want = _canonical_call(order, expected)
    got = _canonical_call(order, output)
    if isinstance(want, CanonicalOk) and isinstance(got, CanonicalOk):
        return CheckMatch(matched=want.value == got.value)
    return CheckMatch(matched=False)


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

    if spec.get("checker") and (checker_code is None or not checker_code.strip()):
        return [
            CheckError("checkerCode is required when spec.checker is set").to_dict()
            for _ in items
        ]

    if checker_code is not None:
        loaded = _load_checker(checker_code)
        if isinstance(loaded, CheckerLoadError):
            return [CheckError(loaded.message).to_dict() for _ in items]
        results: list[dict[str, Any]] = []
        for item in items:
            try:
                with redirect_stdout(io.StringIO()):
                    ok = bool(loaded.check_fn(item["input"], item["expected"], item["output"]))
                results.append(CheckMatch(matched=ok).to_dict())
            except BaseException as exc:
                results.append(
                    CheckError(f"checker error: {type(exc).__name__}: {exc}").to_dict()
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

    def _dispatch(payload: dict[str, Any]) -> dict[str, Any]:
        if args.lib_dir:
            sys.path.append(args.lib_dir)
        _COMMON.apply_rlimits(args.timeout)
        _COMMON.install_seccomp_sandbox()
        return {"results": _evaluate_items(payload)}

    return int(_COMMON.run_isolated_json(_dispatch))


if __name__ == "__main__":
    raise SystemExit(main())
