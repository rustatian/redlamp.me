"""Isolated execution harness for student code, reference solutions, and syntax checks."""

from __future__ import annotations

import argparse
import ast
import contextlib
import importlib.util
import io
import pathlib
import signal
import sys
import time
import traceback
import types
from collections.abc import Iterator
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
FILE: str = _COMMON.FILE
PRELUDE: str = _COMMON.PRELUDE
MAX_OUTPUT_UTF16_UNITS: int = _COMMON.MAX_OUTPUT_UTF16_UNITS
MAX_OUTPUT_BYTES: int = _COMMON.MAX_OUTPUT_BYTES
OUTPUT_LIMIT_ERROR: str = _COMMON.OUTPUT_LIMIT_ERROR


class _OutputLimitError(Exception):
    """Raised when captured output exceeds the maximum allowed size."""


class _CaseTimeoutError(BaseException):
    """Raised when one batched reference operation exceeds its time limit."""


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
class ExecOk:
    output: str
    stdout: str
    ms: int


@dataclass(frozen=True, slots=True)
class ExecError:
    output: str
    stdout: str
    error: ErrorDetail
    ms: int


@dataclass(frozen=True, slots=True)
class ExecOutputExceeded:
    error: ErrorDetail
    ms: int


type ExecOutcome = ExecOk | ExecError | ExecOutputExceeded


def _case_alarm_handler(_signum: int, _frame: Any) -> None:
    raise _CaseTimeoutError("execution exceeded time limit")


@contextlib.contextmanager
def _time_limit(seconds: float) -> Iterator[None]:
    if not hasattr(signal, "setitimer"):
        yield
        return
    prev_handler = signal.signal(signal.SIGALRM, _case_alarm_handler)
    signal.setitimer(signal.ITIMER_REAL, max(seconds, 0.001))
    try:
        yield
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0.0)
        signal.signal(signal.SIGALRM, prev_handler)


def _format_timeout_msg(timeout_sec: float) -> str:
    sec_text = str(int(timeout_sec)) if float(timeout_sec).is_integer() else f"{timeout_sec:g}"
    return f"Превышено время ({sec_text} с)"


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


def _execute_code(
    code: str,
    spec: dict[str, Any],
    raw_input: str,
    *,
    compiled: types.CodeType | None = None,
    call_ns: dict[str, Any] | None = None,
) -> ExecOutcome:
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
        if stdio:
            ns: dict[str, Any] = {"__name__": "__main__"}
        elif call_ns is not None:
            ns = call_ns
        else:
            ns = _call_namespace()
        with redirect_stdout(text_out):
            if stdio or call_ns is None:
                code_obj = compile(code, FILE, "exec") if compiled is None else compiled
                exec(code_obj, ns)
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
    except _CaseTimeoutError:
        raise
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

    if output_exceeded:
        return ExecOutputExceeded(
            error=ErrorDetail(message=OUTPUT_LIMIT_ERROR, line=None),
            ms=elapsed_ms,
        )

    printed_text = raw_out.getvalue().decode("utf-8", errors="replace")
    if _COMMON.utf16_len(printed_text) > MAX_OUTPUT_UTF16_UNITS:
        return ExecOutputExceeded(
            error=ErrorDetail(message=OUTPUT_LIMIT_ERROR, line=None),
            ms=elapsed_ms,
        )

    if stdio:
        if error is not None:
            return ExecError(output=printed_text, stdout="", error=error, ms=elapsed_ms)
        return ExecOk(output=printed_text, stdout="", ms=elapsed_ms)

    if error is not None:
        return ExecError(output="", stdout=printed_text, error=error, ms=elapsed_ms)

    try:
        output = repr(value)
    except BaseException as exc:
        return ExecError(output="", stdout=printed_text, error=_failure(exc), ms=elapsed_ms)

    if _COMMON.utf16_len(output) > MAX_OUTPUT_UTF16_UNITS:
        return ExecOutputExceeded(
            error=ErrorDetail(message=OUTPUT_LIMIT_ERROR, line=None),
            ms=elapsed_ms,
        )
    return ExecOk(output=output, stdout=printed_text, ms=elapsed_ms)


def _load_reference_hooks(compiled: types.CodeType, spec_mode: str | None) -> dict[str, Any]:
    ns: dict[str, Any] = {"__name__": "reference_hooks"}
    if spec_mode == "call":
        exec(PRELUDE, ns)
    with redirect_stdout(io.StringIO()):
        exec(compiled, ns)
    return ns


def _run_mode(payload: dict[str, Any], timeout_sec: float) -> dict[str, Any]:
    _COMMON.apply_rlimits(timeout_sec)
    _COMMON.install_seccomp_sandbox()
    outcome = _execute_code(payload["code"], payload["spec"], payload["input"])
    if isinstance(outcome, ExecOk):
        return {
            "output": outcome.output,
            "stdout": outcome.stdout,
            "error": None,
            "ms": outcome.ms,
        }
    if isinstance(outcome, ExecOutputExceeded):
        return {
            "output": "",
            "stdout": "",
            "error": outcome.error.to_dict(),
            "ms": outcome.ms,
        }
    return {
        "output": outcome.output,
        "stdout": outcome.stdout,
        "error": outcome.error.to_dict(),
        "ms": outcome.ms,
    }


def _syntax_mode(payload: dict[str, Any], timeout_sec: float) -> dict[str, Any]:
    _COMMON.apply_rlimits(timeout_sec)
    _COMMON.install_seccomp_sandbox()
    code: str = payload["code"]
    try:
        compile(code, FILE, "exec")
    except SyntaxError as exc:
        return {
            "diagnostics": [
                {
                    "line": exc.lineno or 1,
                    "column": exc.offset or 1,
                    "code": None,
                    "message": exc.msg,
                }
            ]
        }
    except (ValueError, RecursionError, MemoryError) as exc:
        return {
            "diagnostics": [
                {"line": 1, "column": 1, "code": None, "message": str(exc)}
            ]
        }
    return {"diagnostics": []}


def _reference_eval_mode(payload: dict[str, Any], timeout_sec: float) -> dict[str, Any]:
    from constraints import ConstraintError, InputError

    _COMMON.apply_rlimits(timeout_sec)
    _COMMON.install_seccomp_sandbox()
    reference_code: str = payload["referenceCode"]
    spec: dict[str, Any] = payload["spec"]
    raw_input: str = payload["input"]
    do_validate: bool = bool(payload.get("validate", False))

    compiled: types.CodeType | None = None
    call_ns: dict[str, Any] | None = None

    if do_validate:
        try:
            compiled = compile(reference_code, FILE, "exec")
            hooks = _load_reference_hooks(compiled, spec.get("mode"))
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
        if spec.get("mode") == "call":
            call_ns = hooks

    outcome = _execute_code(
        reference_code,
        spec,
        raw_input,
        compiled=compiled,
        call_ns=call_ns,
    )
    if isinstance(outcome, ExecOutputExceeded):
        return {
            "expected": None,
            "validationError": "size",
            "error": outcome.error.to_dict(),
        }
    if isinstance(outcome, ExecError):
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
    _COMMON.apply_rlimits(timeout_sec)
    _COMMON.install_seccomp_sandbox()
    reference_code: str = payload["referenceCode"]
    spec: dict[str, Any] = payload["spec"]
    seed: int = payload["seed"]
    max_inputs: int = int(payload["maxInputs"])
    case_timeout_sec: float = float(payload["caseTimeoutSec"])
    gen_timeout_sec: float = float(payload["genTimeoutSec"])
    deadline = time.monotonic() + timeout_sec

    try:
        compiled = compile(reference_code, FILE, "exec")
        hooks = _load_reference_hooks(compiled, spec.get("mode"))
    except BaseException as exc:
        return {"cases": None, "error": _failure(exc).to_dict()}

    gen_fn = hooks.get("generate_hidden")
    if not callable(gen_fn):
        return {
            "cases": None,
            "error": ErrorDetail(
                message="reference missing generate_hidden(seed)",
                line=None,
            ).to_dict(),
        }

    gen_limit = min(gen_timeout_sec, max(deadline - time.monotonic(), 0.001))
    try:
        with _time_limit(gen_limit), redirect_stdout(io.StringIO()):
            generated = gen_fn(seed)
    except _CaseTimeoutError:
        return {"cases": None, "error": None, "timedOut": True}
    except BaseException as exc:
        return {"cases": None, "error": _failure(exc).to_dict()}

    if not isinstance(generated, list) or not all(isinstance(item, str) for item in generated):
        return {
            "cases": None,
            "error": ErrorDetail(
                message="generate_hidden(seed) must return a list of strings",
                line=None,
            ).to_dict(),
        }
    if len(generated) > max_inputs:
        return {
            "cases": None,
            "error": ErrorDetail(
                message=f"generate_hidden returned {len(generated)} inputs, limit is {max_inputs}",
                line=None,
            ).to_dict(),
        }

    call_ns = hooks if spec.get("mode") == "call" else None
    cases: list[dict[str, str]] = []
    for idx, raw_input in enumerate(generated):
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            return {"cases": None, "error": None, "budgetExceeded": True}
        budget_clamped = remaining < case_timeout_sec
        limit = remaining if budget_clamped else case_timeout_sec
        try:
            with _time_limit(limit):
                outcome = _execute_code(
                    reference_code,
                    spec,
                    raw_input,
                    compiled=compiled,
                    call_ns=call_ns,
                )
        except _CaseTimeoutError:
            if budget_clamped or deadline - time.monotonic() <= 0:
                return {"cases": None, "error": None, "budgetExceeded": True}
            return {
                "cases": None,
                "error": ErrorDetail(
                    message=f"case {idx + 1}: {_format_timeout_msg(limit)}",
                    line=None,
                ).to_dict(),
            }
        if isinstance(outcome, ExecOutputExceeded):
            return {
                "cases": None,
                "error": ErrorDetail(
                    message=f"case {idx + 1}: {outcome.error.message}",
                    line=None,
                ).to_dict(),
            }
        if isinstance(outcome, ExecError):
            return {
                "cases": None,
                "error": ErrorDetail(
                    message=f"case {idx + 1}: {outcome.error.message}",
                    line=None,
                ).to_dict(),
            }
        cases.append({"input": raw_input, "expected": outcome.output})
    return {"cases": cases, "error": None}


def _parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Isolated Python runner harness.")
    parser.add_argument("--mode", choices=("run", "reference", "syntax"), required=True)
    parser.add_argument("--action", choices=("eval", "generate"), default="eval")
    parser.add_argument("--timeout", type=float, default=2.0)
    parser.add_argument("--lib-dir", default=None)
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = _parse_args(sys.argv[1:] if argv is None else argv)

    def _dispatch(payload: dict[str, Any]) -> dict[str, Any]:
        if args.mode == "run":
            return _run_mode(payload, args.timeout)
        if args.mode == "syntax":
            return _syntax_mode(payload, args.timeout)
        if args.lib_dir:
            sys.path.append(args.lib_dir)
        if args.action == "generate":
            return _reference_generate_mode(payload, args.timeout)
        return _reference_eval_mode(payload, args.timeout)

    return int(_COMMON.run_isolated_json(_dispatch))


if __name__ == "__main__":
    raise SystemExit(main())
