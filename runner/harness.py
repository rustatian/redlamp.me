"""Isolated execution harness for student code and reference solutions."""

from __future__ import annotations

import argparse
import ast
import io
import json
import math
import os
import resource
import sys
import time
import traceback
from contextlib import redirect_stdout, suppress
from dataclasses import dataclass
from typing import Any

FILE = "<решение>"
PRELUDE = (
    "from typing import *\n"
    "import collections, heapq, math, itertools, functools, bisect, string\n"
)
MAX_OUTPUT_UTF16_UNITS = 1_000_000
MAX_OUTPUT_BYTES = 4 * MAX_OUTPUT_UTF16_UNITS
RLIMIT_AS_BYTES = 384 << 20
RLIMIT_FSIZE_BYTES = 4 << 20
RLIMIT_NOFILE_COUNT = 32
RLIMIT_NPROC_COUNT = 16


class _OutputLimitError(Exception):
    """Raised when captured output exceeds the maximum allowed size."""


class _BoundedRawOutput(io.RawIOBase):
    """In-memory writable binary stream with a hard byte limit."""

    def __init__(self, max_bytes: int) -> None:
        self._max_bytes = max_bytes
        self._chunks: list[bytes] = []
        self._size = 0

    def writable(self) -> bool:
        return True

    def write(self, data: bytes | bytearray | memoryview) -> int:
        chunk = bytes(data)
        self._size += len(chunk)
        if self._size > self._max_bytes:
            raise _OutputLimitError("output limit exceeded")
        self._chunks.append(chunk)
        return len(chunk)

    def getvalue(self) -> bytes:
        return b"".join(self._chunks)


@dataclass(frozen=True, slots=True)
class ErrorDetail:
    message: str
    line: int | None

    def to_dict(self) -> dict[str, Any]:
        return {"message": self.message, "line": self.line}


@dataclass(frozen=True, slots=True)
class ExecOutcome:
    output: str
    stdout: str
    error: ErrorDetail | None
    ms: int
    output_exceeded: bool = False


def _utf16_len(text: str) -> int:
    return len(text.encode("utf-16-le")) // 2


def _set_rlimit(limit_kind: int, limit_value: int) -> None:
    _soft, hard = resource.getrlimit(limit_kind)
    target = limit_value if hard == resource.RLIM_INFINITY else min(limit_value, hard)
    resource.setrlimit(limit_kind, (target, target))


def apply_rlimits(timeout_sec: float) -> None:
    """Apply POSIX resource limits before user code runs."""
    cpu_sec = max(1, math.ceil(timeout_sec) + 1)
    _set_rlimit(resource.RLIMIT_CPU, cpu_sec)
    _set_rlimit(resource.RLIMIT_FSIZE, RLIMIT_FSIZE_BYTES)
    _set_rlimit(resource.RLIMIT_NOFILE, RLIMIT_NOFILE_COUNT)
    if sys.platform == "linux":
        _set_rlimit(resource.RLIMIT_AS, RLIMIT_AS_BYTES)
        _set_rlimit(resource.RLIMIT_NPROC, RLIMIT_NPROC_COUNT)


def _failure(exc: BaseException) -> ErrorDetail:
    frames = [
        frame.lineno
        for frame in traceback.extract_tb(exc.__traceback__)
        if frame.filename == FILE
    ]
    if isinstance(exc, SyntaxError) and exc.filename == FILE:
        line = exc.lineno
    elif frames:
        line = frames[-1]
    else:
        line = None
    message = traceback.format_exception_only(type(exc), exc)[-1].strip()
    return ErrorDetail(message=message, line=line)


def _call_namespace() -> dict[str, Any]:
    ns: dict[str, Any] = {"__name__": "__main__"}
    exec(PRELUDE, ns)
    return ns


def _execute_code(code: str, spec: dict[str, Any], raw_input: str) -> ExecOutcome:
    stdio = spec["mode"] == "stdio"
    raw_out = _BoundedRawOutput(MAX_OUTPUT_BYTES)
    text_out = io.TextIOWrapper(
        raw_out,
        encoding="utf-8",
        errors="replace",
        write_through=True,
    )
    value: Any = None
    error: ErrorDetail | None = None
    output_exceeded = False
    saved_stdin = sys.stdin
    sys.stdin = io.TextIOWrapper(
        io.BytesIO((raw_input if stdio else "").encode("utf-8")),
        encoding="utf-8",
    )
    start = time.perf_counter()
    try:
        ns: dict[str, Any] = {"__name__": "__main__"} if stdio else _call_namespace()
        with redirect_stdout(text_out):
            compiled = compile(code, FILE, "exec")
            exec(compiled, ns)
            if not stdio:
                args = ast.literal_eval(raw_input)
                result = getattr(ns["Solution"](), spec["method"])(*args)
                check_mode = spec.get("check", "return")
                if check_mode == "prefix" and not (
                    type(result) is int and 0 <= result <= len(args[0])
                ):
                    raise ValueError(
                        f"метод должен вернуть длину от 0 до {len(args[0])}, а вернул {result!r}"
                    )
                if check_mode == "arg0":
                    value = args[0]
                elif check_mode == "prefix":
                    value = args[0][:result]
                else:
                    value = result
    except _OutputLimitError:
        output_exceeded = True
    except SystemExit as exc:
        clean_stdio_exit = stdio and (
            exc.code is None or (type(exc.code) is int and exc.code == 0)
        )
        if not clean_stdio_exit:
            error = _failure(exc)
    except BaseException as exc:
        error = _failure(exc)
    finally:
        sys.stdin = saved_stdin

    elapsed_ms = round((time.perf_counter() - start) * 1000)
    try:
        text_out.flush()
    except _OutputLimitError:
        output_exceeded = True

    printed_text = "" if output_exceeded else raw_out.getvalue().decode("utf-8", errors="replace")
    if not output_exceeded and _utf16_len(printed_text) > MAX_OUTPUT_UTF16_UNITS:
        output_exceeded = True
        printed_text = ""

    if stdio:
        output = "" if output_exceeded else printed_text
        stdout_out = ""
    else:
        if error is None and not output_exceeded:
            try:
                output = repr(value)
                if _utf16_len(output) > MAX_OUTPUT_UTF16_UNITS:
                    output_exceeded = True
                    output = ""
            except BaseException as exc:
                output = ""
                error = _failure(exc)
        else:
            output = ""
        stdout_out = "" if output_exceeded else printed_text

    if output_exceeded:
        error = ErrorDetail(
            message=f"Превышен лимит вывода ({MAX_OUTPUT_UTF16_UNITS} символов)",
            line=None,
        )

    return ExecOutcome(
        output=output,
        stdout=stdout_out,
        error=error,
        ms=elapsed_ms,
        output_exceeded=output_exceeded,
    )


def _load_reference_hooks(reference_code: str, spec_mode: str | None) -> dict[str, Any]:
    ns: dict[str, Any] = {"__name__": "reference_hooks"}
    if spec_mode == "call":
        exec(PRELUDE, ns)
    with redirect_stdout(io.StringIO()):
        compiled = compile(reference_code, FILE, "exec")
        exec(compiled, ns)
    return ns


def _run_mode(payload: dict[str, Any], timeout_sec: float) -> dict[str, Any]:
    apply_rlimits(timeout_sec)
    outcome = _execute_code(payload["code"], payload["spec"], payload["input"])
    return {
        "output": outcome.output,
        "stdout": outcome.stdout,
        "error": outcome.error.to_dict() if outcome.error is not None else None,
        "ms": outcome.ms,
    }


def _reference_eval_mode(payload: dict[str, Any], timeout_sec: float) -> dict[str, Any]:
    from constraints import ConstraintError, InputError

    apply_rlimits(timeout_sec)
    reference_code: str = payload["referenceCode"]
    spec: dict[str, Any] = payload["spec"]
    raw_input: str = payload["input"]
    do_validate: bool = bool(payload.get("validate", False))

    if do_validate:
        try:
            hooks = _load_reference_hooks(reference_code, spec.get("mode"))
        except BaseException as exc:
            return {
                "expected": None,
                "validationError": "error",
                "error": _failure(exc).to_dict(),
            }
        validate_fn = hooks.get("validate")
        if not callable(validate_fn):
            return {
                "expected": None,
                "validationError": "error",
                "error": ErrorDetail(
                    message="reference missing validate(raw_input)",
                    line=None,
                ).to_dict(),
            }
        try:
            with redirect_stdout(io.StringIO()):
                validate_fn(raw_input)
        except InputError as exc:
            return {
                "expected": None,
                "validationError": "input",
                "error": ErrorDetail(message=str(exc), line=None).to_dict(),
            }
        except ConstraintError as exc:
            return {
                "expected": None,
                "validationError": "constraints",
                "error": ErrorDetail(message=str(exc), line=None).to_dict(),
            }
        except BaseException as exc:
            return {
                "expected": None,
                "validationError": "error",
                "error": _failure(exc).to_dict(),
            }

    outcome = _execute_code(reference_code, spec, raw_input)
    if outcome.output_exceeded:
        return {
            "expected": None,
            "validationError": "size",
            "error": outcome.error.to_dict() if outcome.error is not None else None,
        }
    if outcome.error is not None:
        return {
            "expected": None,
            "validationError": None,
            "error": outcome.error.to_dict(),
        }
    return {
        "expected": outcome.output,
        "validationError": None,
        "error": None,
    }


def _reference_generate_mode(payload: dict[str, Any], timeout_sec: float) -> dict[str, Any]:
    apply_rlimits(timeout_sec)
    reference_code: str = payload["referenceCode"]
    seed: int = payload["seed"]
    spec_mode: str | None = payload.get("specMode")
    try:
        hooks = _load_reference_hooks(reference_code, spec_mode)
    except BaseException as exc:
        return {"inputs": None, "error": _failure(exc).to_dict()}

    gen_fn = hooks.get("generate_hidden")
    if not callable(gen_fn):
        return {
            "inputs": None,
            "error": ErrorDetail(
                message="reference missing generate_hidden(seed)",
                line=None,
            ).to_dict(),
        }

    try:
        with redirect_stdout(io.StringIO()):
            generated = gen_fn(seed)
    except BaseException as exc:
        return {"inputs": None, "error": _failure(exc).to_dict()}

    if not isinstance(generated, list) or not all(isinstance(item, str) for item in generated):
        return {
            "inputs": None,
            "error": ErrorDetail(
                message="generate_hidden(seed) must return a list of strings",
                line=None,
            ).to_dict(),
        }
    return {"inputs": generated, "error": None}


def _parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Isolated Python runner harness.")
    parser.add_argument("--mode", choices=("run", "reference"), required=True)
    parser.add_argument("--action", choices=("eval", "generate"), default="eval")
    parser.add_argument("--timeout", type=float, default=2.0)
    parser.add_argument("--lib-dir", default=None)
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = _parse_args(sys.argv[1:] if argv is None else argv)
    raw_payload = sys.stdin.buffer.read()
    payload = json.loads(raw_payload.decode("utf-8"))

    # Reserve a dedicated descriptor for the JSON envelope so user writes to fd 1 stay isolated.
    result_fd = os.dup(1)
    devnull_fd = os.open(os.devnull, os.O_WRONLY)
    os.dup2(devnull_fd, 1)
    os.close(devnull_fd)

    try:
        if args.mode == "run":
            response = _run_mode(payload, args.timeout)
        else:
            if args.lib_dir:
                sys.path.append(args.lib_dir)
            if args.action == "generate":
                response = _reference_generate_mode(payload, args.timeout)
            else:
                response = _reference_eval_mode(payload, args.timeout)
        encoded = json.dumps(response, ensure_ascii=False).encode("utf-8")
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
