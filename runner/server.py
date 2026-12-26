"""Stateless HTTP service for sandboxed Python execution, checking, linting, formatting, and completion."""

from __future__ import annotations

import argparse
import errno
import json
import logging
import math
import os
import pathlib
import selectors
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time
from contextlib import suppress
from dataclasses import dataclass
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Generic, TypeVar

LOGGER = logging.getLogger("redlamp.runner")

FILE = "<решение>"
PRELUDE = (
    "from typing import *\n"
    "import collections, heapq, math, itertools, functools, bisect, string\n"
)

MAX_BODY_BYTES = 2 * 1024 * 1024
MAX_OUTPUT_UTF16_UNITS = 1_000_000
MAX_IPC_STDOUT_BYTES = 16 * 1024 * 1024
MAX_TOOL_STDOUT_BYTES = 4 * 1024 * 1024
MAX_STDERR_BYTES = 64 * 1024
MAX_INPUT_ITEMS = 100
OUTPUT_LIMIT_ERROR = f"Превышен лимит вывода ({MAX_OUTPUT_UTF16_UNITS} символов)"
VALID_VALIDATION_ERRORS = frozenset({"constraints", "input", "size", "error"})
DEFAULT_RUN_TIMEOUT_SEC = 2.0
DEFAULT_REF_TIMEOUT_SEC = 5.0
DEFAULT_GEN_TIMEOUT_SEC = 15.0
DEFAULT_CHECK_TIMEOUT_SEC = 5.0
DEFAULT_TOOL_TIMEOUT_SEC = 5.0
MAX_TIMEOUT_SEC = 30.0
MAX_SEED = 0xFFFFFFFF
NOBODY_UID = 65534
NOBODY_GID = 65534

POST_PATHS = frozenset({"/run", "/reference", "/check", "/lint", "/format", "/complete"})

T = TypeVar("T")


def _compute_call_builtins() -> tuple[str, ...]:
    ns: dict[str, Any] = {"__name__": "__main__"}
    exec(PRELUDE, ns)
    return tuple(sorted(name for name in ns if not name.startswith("_")))


CALL_BUILTINS = _compute_call_builtins()
CALL_BUILTINS_CONFIG = "builtins = " + json.dumps(list(CALL_BUILTINS))


@dataclass(frozen=True, slots=True)
class RunnerConfig:
    host: str
    port: int
    python_bin: str
    ruff_bin: str | None
    app_dir: pathlib.Path
    lib_dir: pathlib.Path | None
    deps_dir: pathlib.Path | None
    drop_privs: bool


@dataclass(frozen=True, slots=True)
class ParseOk(Generic[T]):
    value: T


@dataclass(frozen=True, slots=True)
class ValidationError:
    message: str
    status: int = HTTPStatus.BAD_REQUEST


@dataclass(frozen=True, slots=True)
class SubprocessCompleted:
    returncode: int
    stdout: bytes
    stderr: bytes
    elapsed_ms: int


@dataclass(frozen=True, slots=True)
class SubprocessTimedOut:
    elapsed_ms: int


@dataclass(frozen=True, slots=True)
class SubprocessOutputExceeded:
    elapsed_ms: int


type SubprocessOutcome = SubprocessCompleted | SubprocessTimedOut | SubprocessOutputExceeded


@dataclass(frozen=True, slots=True)
class RunRequest:
    code: str
    spec: dict[str, Any]
    inputs: tuple[str, ...]
    timeout_sec: float
    stop_on_error: bool


@dataclass(frozen=True, slots=True)
class ReferenceInputsRequest:
    reference_code: str
    spec: dict[str, Any]
    inputs: tuple[str, ...]
    validate: bool
    timeout_sec: float


@dataclass(frozen=True, slots=True)
class ReferenceGenerateRequest:
    reference_code: str
    spec: dict[str, Any]
    seed: int
    timeout_sec: float


type ReferenceRequest = ReferenceInputsRequest | ReferenceGenerateRequest


@dataclass(frozen=True, slots=True)
class CheckItem:
    raw_input: str
    expected: str
    output: str


@dataclass(frozen=True, slots=True)
class CheckRequest:
    spec: dict[str, Any]
    items: tuple[CheckItem, ...]
    checker_code: str | None


@dataclass(frozen=True, slots=True)
class LintRequest:
    code: str
    mode: str


@dataclass(frozen=True, slots=True)
class FormatRequest:
    code: str


@dataclass(frozen=True, slots=True)
class CompleteRequest:
    code: str
    line: int
    column: int
    mode: str


@dataclass(frozen=True, slots=True)
class HttpJsonResponse:
    status: int
    payload: dict[str, Any]


def _is_strict_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _is_strict_number(value: Any) -> bool:
    return (isinstance(value, (int, float)) and not isinstance(value, bool)) and math.isfinite(
        float(value)
    )


def _format_seconds(timeout_sec: float) -> str:
    if float(timeout_sec).is_integer():
        return str(int(timeout_sec))
    return f"{timeout_sec:g}"


def _timeout_error(timeout_sec: float) -> dict[str, Any]:
    return {
        "message": f"Превышено время ({_format_seconds(timeout_sec)} с)",
        "line": None,
    }


def _utf16_len(text: str) -> int:
    return len(text.encode("utf-16-le")) // 2


def _validate_child_error(raw: Any) -> ParseOk[dict[str, Any] | None] | ValidationError:
    if raw is None:
        return ParseOk(None)
    if not isinstance(raw, dict):
        return ValidationError("error must be an object or null")
    message = raw.get("message")
    line = raw.get("line")
    if not isinstance(message, str):
        return ValidationError("error.message must be a string")
    if line is not None and not _is_strict_int(line):
        return ValidationError("error.line must be an integer or null")
    if _utf16_len(message) > MAX_OUTPUT_UTF16_UNITS:
        return ValidationError("error.message exceeds size limit")
    return ParseOk({"message": message, "line": line})


def _parse_timeout(raw: Any, default: float) -> ParseOk[float] | ValidationError:
    if raw is None:
        return ParseOk(default)
    if not _is_strict_number(raw):
        return ValidationError("timeoutSec must be a finite number")
    value = float(raw)
    if value <= 0 or value > MAX_TIMEOUT_SEC:
        return ValidationError(f"timeoutSec must be between 0 and {MAX_TIMEOUT_SEC}")
    return ParseOk(value)


def _validate_spec(raw: Any) -> ParseOk[dict[str, Any]] | ValidationError:
    if not isinstance(raw, dict):
        return ValidationError("spec must be an object")
    mode = raw.get("mode")
    if mode == "call":
        method = raw.get("method")
        if not isinstance(method, str) or not method:
            return ValidationError("call spec requires a non-empty method string")
        check_mode = raw.get("check")
        if check_mode is not None and check_mode not in ("return", "arg0", "prefix"):
            return ValidationError("spec.check must be 'return', 'arg0', or 'prefix'")
        order = raw.get("order")
        if order is not None and order not in ("exact", "any", "any-nested"):
            return ValidationError("spec.order must be 'exact', 'any', or 'any-nested'")
        checker = raw.get("checker")
        if checker is not None and not isinstance(checker, str):
            return ValidationError("spec.checker must be a string")
        cleaned: dict[str, Any] = {"mode": "call", "method": method}
        if check_mode is not None:
            cleaned["check"] = check_mode
        if order is not None:
            cleaned["order"] = order
        if checker is not None:
            cleaned["checker"] = checker
        return ParseOk(cleaned)
    if mode == "stdio":
        ignore_case = raw.get("ignoreCase")
        if ignore_case is not None and not isinstance(ignore_case, bool):
            return ValidationError("spec.ignoreCase must be a boolean")
        checker = raw.get("checker")
        if checker is not None and not isinstance(checker, str):
            return ValidationError("spec.checker must be a string")
        cleaned = {"mode": "stdio"}
        if ignore_case is not None:
            cleaned["ignoreCase"] = ignore_case
        if checker is not None:
            cleaned["checker"] = checker
        return ParseOk(cleaned)
    return ValidationError("spec.mode must be 'call' or 'stdio'")


def _parse_run_request(body: dict[str, Any]) -> ParseOk[RunRequest] | ValidationError:
    code = body.get("code")
    if not isinstance(code, str):
        return ValidationError("code must be a string")
    spec_res = _validate_spec(body.get("spec"))
    if isinstance(spec_res, ValidationError):
        return spec_res
    raw_inputs = body.get("inputs")
    if not isinstance(raw_inputs, list) or not all(isinstance(x, str) for x in raw_inputs):
        return ValidationError("inputs must be a list of strings")
    if len(raw_inputs) > MAX_INPUT_ITEMS:
        return ValidationError(f"inputs exceeds limit of {MAX_INPUT_ITEMS}")
    timeout_res = _parse_timeout(body.get("timeoutSec"), DEFAULT_RUN_TIMEOUT_SEC)
    if isinstance(timeout_res, ValidationError):
        return timeout_res
    stop_on_error = body.get("stopOnError", False)
    if not isinstance(stop_on_error, bool):
        return ValidationError("stopOnError must be a boolean")
    return ParseOk(
        RunRequest(
            code=code,
            spec=spec_res.value,
            inputs=tuple(raw_inputs),
            timeout_sec=timeout_res.value,
            stop_on_error=stop_on_error,
        )
    )


def _parse_reference_request(body: dict[str, Any]) -> ParseOk[ReferenceRequest] | ValidationError:
    ref_code = body.get("referenceCode")
    if not isinstance(ref_code, str):
        return ValidationError("referenceCode must be a string")
    spec_res = _validate_spec(body.get("spec"))
    if isinstance(spec_res, ValidationError):
        return spec_res
    timeout_res = _parse_timeout(body.get("timeoutSec"), DEFAULT_REF_TIMEOUT_SEC)
    if isinstance(timeout_res, ValidationError):
        return timeout_res

    has_inputs = "inputs" in body and body["inputs"] is not None
    has_seed = "generateSeed" in body and body["generateSeed"] is not None
    if has_inputs == has_seed:
        return ValidationError("provide exactly one of inputs or generateSeed")

    if has_seed:
        seed = body["generateSeed"]
        if not _is_strict_int(seed) or not (0 <= seed <= MAX_SEED):
            return ValidationError(f"generateSeed must be an integer in 0..{MAX_SEED}")
        return ParseOk(
            ReferenceGenerateRequest(
                reference_code=ref_code,
                spec=spec_res.value,
                seed=seed,
                timeout_sec=timeout_res.value,
            )
        )

    raw_inputs = body["inputs"]
    if not isinstance(raw_inputs, list) or not all(isinstance(x, str) for x in raw_inputs):
        return ValidationError("inputs must be a list of strings")
    if len(raw_inputs) > MAX_INPUT_ITEMS:
        return ValidationError(f"inputs exceeds limit of {MAX_INPUT_ITEMS}")
    validate = body.get("validate", False)
    if not isinstance(validate, bool):
        return ValidationError("validate must be a boolean")
    return ParseOk(
        ReferenceInputsRequest(
            reference_code=ref_code,
            spec=spec_res.value,
            inputs=tuple(raw_inputs),
            validate=validate,
            timeout_sec=timeout_res.value,
        )
    )


def _parse_check_request(body: dict[str, Any]) -> ParseOk[CheckRequest] | ValidationError:
    spec_res = _validate_spec(body.get("spec"))
    if isinstance(spec_res, ValidationError):
        return spec_res
    raw_items = body.get("items")
    if not isinstance(raw_items, list):
        return ValidationError("items must be a list")
    if len(raw_items) > MAX_INPUT_ITEMS:
        return ValidationError(f"items exceeds limit of {MAX_INPUT_ITEMS}")
    items: list[CheckItem] = []
    for idx, entry in enumerate(raw_items):
        if not isinstance(entry, dict):
            return ValidationError(f"items[{idx}] must be an object")
        raw_in = entry.get("input")
        expected = entry.get("expected")
        output = entry.get("output")
        if not (isinstance(raw_in, str) and isinstance(expected, str) and isinstance(output, str)):
            return ValidationError(f"items[{idx}] requires string input, expected, and output")
        items.append(CheckItem(raw_input=raw_in, expected=expected, output=output))
    checker_code = body.get("checkerCode")
    if checker_code is not None and not isinstance(checker_code, str):
        return ValidationError("checkerCode must be a string")
    return ParseOk(CheckRequest(spec=spec_res.value, items=tuple(items), checker_code=checker_code))


def _parse_lint_request(body: dict[str, Any]) -> ParseOk[LintRequest] | ValidationError:
    code = body.get("code")
    if not isinstance(code, str):
        return ValidationError("code must be a string")
    mode = body.get("mode")
    if mode not in ("call", "stdio"):
        return ValidationError("mode must be 'call' or 'stdio'")
    return ParseOk(LintRequest(code=code, mode=mode))


def _parse_format_request(body: dict[str, Any]) -> ParseOk[FormatRequest] | ValidationError:
    code = body.get("code")
    if not isinstance(code, str):
        return ValidationError("code must be a string")
    return ParseOk(FormatRequest(code=code))


def _parse_complete_request(body: dict[str, Any]) -> ParseOk[CompleteRequest] | ValidationError:
    code = body.get("code")
    if not isinstance(code, str):
        return ValidationError("code must be a string")
    line = body.get("line")
    column = body.get("column")
    if not _is_strict_int(line) or line < 1:
        return ValidationError("line must be an integer >= 1")
    if not _is_strict_int(column) or column < 0:
        return ValidationError("column must be an integer >= 0")
    mode = body.get("mode", "call")
    if mode not in ("call", "stdio"):
        return ValidationError("mode must be 'call' or 'stdio'")
    return ParseOk(CompleteRequest(code=code, line=line, column=column, mode=mode))


def _syntax_diagnostics(code: str) -> list[dict[str, Any]]:
    try:
        compile(code, FILE, "exec")
    except SyntaxError as exc:
        return [
            {
                "line": exc.lineno or 1,
                "column": exc.offset or 1,
                "code": None,
                "message": exc.msg,
            }
        ]
    except (ValueError, RecursionError, MemoryError) as exc:
        return [{"line": 1, "column": 1, "code": None, "message": str(exc)}]
    return []


def _rmtree_fix_perms(func: Any, path_str: str, exc: BaseException) -> None:
    if isinstance(exc, PermissionError):
        target = pathlib.Path(path_str)
        with suppress(OSError):
            os.chmod(target.parent, 0o700)
        with suppress(OSError):
            os.chmod(target, 0o700 if target.is_dir() else 0o600)
        func(path_str)
        return
    raise exc


def _kill_process_group(pid: int) -> None:
    with suppress(ProcessLookupError, PermissionError):
        os.killpg(pid, signal.SIGKILL)


def _wait_for_exit_nowait(pid: int, deadline: float) -> bool:
    while True:
        try:
            info = os.waitid(os.P_PID, pid, os.WEXITED | os.WNOWAIT | os.WNOHANG)
        except ChildProcessError:
            return True
        if info is not None:
            return True
        if time.monotonic() >= deadline:
            return False
        time.sleep(0.002)


class RunnerService:
    """Executes sandboxed Python, Ruff, and Jedi subprocesses for runner HTTP endpoints."""

    def __init__(self, config: RunnerConfig) -> None:
        self._config = config

    def _make_temp_dir(self) -> pathlib.Path:
        tmpdir = pathlib.Path(tempfile.mkdtemp(prefix="runner-"))
        os.chmod(tmpdir, 0o700)
        if self._config.drop_privs:
            os.chown(tmpdir, NOBODY_UID, NOBODY_GID)
        return tmpdir

    def _run_sandboxed(
        self,
        cmd: list[str],
        stdin_bytes: bytes,
        timeout_sec: float,
        max_stdout_bytes: int,
        extra_env: dict[str, str] | None = None,
    ) -> SubprocessOutcome:
        tmpdir = self._make_temp_dir()
        env: dict[str, str] = {
            "PATH": "/usr/local/bin:/usr/bin:/bin",
            "LANG": "C.UTF-8",
            "LC_ALL": "C.UTF-8",
            "TMPDIR": str(tmpdir),
            "HOME": str(tmpdir),
        }
        if extra_env:
            env.update(extra_env)

        popen_kwargs: dict[str, Any] = {
            "stdin": subprocess.PIPE,
            "stdout": subprocess.PIPE,
            "stderr": subprocess.PIPE,
            "cwd": str(tmpdir),
            "env": env,
            "close_fds": True,
            "start_new_session": True,
        }
        if self._config.drop_privs:
            popen_kwargs["user"] = NOBODY_UID
            popen_kwargs["group"] = NOBODY_GID
            popen_kwargs["extra_groups"] = []

        start = time.monotonic()
        deadline = start + timeout_sec
        proc: subprocess.Popen[bytes] | None = None
        try:
            proc = subprocess.Popen(cmd, **popen_kwargs)
            assert proc.stdin is not None
            assert proc.stdout is not None
            assert proc.stderr is not None

            stdin_fd = proc.stdin.fileno()
            stdout_fd = proc.stdout.fileno()
            stderr_fd = proc.stderr.fileno()
            os.set_blocking(stdin_fd, False)
            os.set_blocking(stdout_fd, False)
            os.set_blocking(stderr_fd, False)

            selector = selectors.DefaultSelector()
            stdin_view = memoryview(stdin_bytes)
            stdin_pos = 0
            stdin_open = True
            stdout_open = True
            stderr_open = True
            stdout_chunks: list[bytes] = []
            stderr_chunks: list[bytes] = []
            stdout_len = 0
            stderr_len = 0

            if stdin_bytes:
                selector.register(stdin_fd, selectors.EVENT_WRITE, "stdin")
            else:
                proc.stdin.close()
                stdin_open = False
            selector.register(stdout_fd, selectors.EVENT_READ, "stdout")
            selector.register(stderr_fd, selectors.EVENT_READ, "stderr")

            parent_reaped_pg = False
            try:
                while stdout_open or stderr_open:
                    remaining = deadline - time.monotonic()
                    if remaining <= 0:
                        _kill_process_group(proc.pid)
                        proc.wait()
                        return SubprocessTimedOut(elapsed_ms=round(timeout_sec * 1000))

                    events = selector.select(timeout=min(remaining, 0.02))
                    for key, _mask in events:
                        tag = key.data
                        if tag == "stdin":
                            try:
                                written = os.write(stdin_fd, stdin_view[stdin_pos:])
                            except BlockingIOError:
                                continue
                            except OSError as exc:
                                if exc.errno in (errno.EPIPE, errno.ECONNRESET, errno.EBADF):
                                    selector.unregister(stdin_fd)
                                    proc.stdin.close()
                                    stdin_open = False
                                    continue
                                raise
                            stdin_pos += written
                            if stdin_pos >= len(stdin_view):
                                selector.unregister(stdin_fd)
                                proc.stdin.close()
                                stdin_open = False
                        elif tag == "stdout":
                            try:
                                chunk = os.read(stdout_fd, 65536)
                            except BlockingIOError:
                                continue
                            if not chunk:
                                selector.unregister(stdout_fd)
                                proc.stdout.close()
                                stdout_open = False
                                continue
                            stdout_len += len(chunk)
                            if stdout_len > max_stdout_bytes:
                                _kill_process_group(proc.pid)
                                proc.wait()
                                return SubprocessOutputExceeded(
                                    elapsed_ms=round((time.monotonic() - start) * 1000)
                                )
                            stdout_chunks.append(chunk)
                        elif tag == "stderr":
                            try:
                                chunk = os.read(stderr_fd, 16384)
                            except BlockingIOError:
                                continue
                            if not chunk:
                                selector.unregister(stderr_fd)
                                proc.stderr.close()
                                stderr_open = False
                                continue
                            if stderr_len < MAX_STDERR_BYTES:
                                keep = chunk[: MAX_STDERR_BYTES - stderr_len]
                                stderr_chunks.append(keep)
                                stderr_len += len(keep)

                    # If the direct child exited while forked descendants still hold pipes open,
                    # terminate the process group immediately while keeping the zombie un-reaped.
                    if not parent_reaped_pg and (stdout_open or stderr_open):
                        try:
                            info = os.waitid(
                                os.P_PID,
                                proc.pid,
                                os.WEXITED | os.WNOWAIT | os.WNOHANG,
                            )
                        except ChildProcessError:
                            info = None
                        if info is not None:
                            _kill_process_group(proc.pid)
                            parent_reaped_pg = True
            finally:
                selector.close()
                if stdin_open:
                    with suppress(OSError):
                        proc.stdin.close()
                if stdout_open:
                    with suppress(OSError):
                        proc.stdout.close()
                if stderr_open:
                    with suppress(OSError):
                        proc.stderr.close()

            exited_in_time = _wait_for_exit_nowait(proc.pid, deadline)
            _kill_process_group(proc.pid)
            returncode = proc.wait()
            elapsed_ms = round((time.monotonic() - start) * 1000)
            if not exited_in_time:
                return SubprocessTimedOut(elapsed_ms=round(timeout_sec * 1000))
            return SubprocessCompleted(
                returncode=returncode,
                stdout=b"".join(stdout_chunks),
                stderr=b"".join(stderr_chunks),
                elapsed_ms=elapsed_ms,
            )
        finally:
            if proc is not None and proc.poll() is None:
                _kill_process_group(proc.pid)
                proc.wait()
            shutil.rmtree(tmpdir, onexc=_rmtree_fix_perms)

    def handle_run(self, req: RunRequest) -> HttpJsonResponse:
        harness_path = str(self._config.app_dir / "harness.py")
        results: list[dict[str, Any]] = []
        for raw_input in req.inputs:
            cmd = [
                self._config.python_bin,
                "-I",
                "-B",
                "-X",
                "utf8",
                harness_path,
                "--mode",
                "run",
                "--timeout",
                str(req.timeout_sec),
            ]
            stdin_bytes = json.dumps(
                {"code": req.code, "spec": req.spec, "input": raw_input},
                ensure_ascii=False,
            ).encode("utf-8")
            outcome = self._run_sandboxed(
                cmd,
                stdin_bytes=stdin_bytes,
                timeout_sec=req.timeout_sec,
                max_stdout_bytes=MAX_IPC_STDOUT_BYTES,
            )
            if isinstance(outcome, SubprocessTimedOut):
                entry: dict[str, Any] = {
                    "output": "",
                    "stdout": "",
                    "error": _timeout_error(req.timeout_sec),
                    "ms": outcome.elapsed_ms,
                    "timedOut": True,
                }
            elif isinstance(outcome, SubprocessOutputExceeded):
                entry = {
                    "output": "",
                    "stdout": "",
                    "error": {
                        "message": OUTPUT_LIMIT_ERROR,
                        "line": None,
                    },
                    "ms": outcome.elapsed_ms,
                }
            else:
                entry = self._decode_run_outcome(outcome, req.timeout_sec)

            results.append(entry)
            if req.stop_on_error and (entry["error"] is not None or entry.get("timedOut")):
                break
        return HttpJsonResponse(status=HTTPStatus.OK, payload={"results": results})

    def _decode_run_outcome(
        self,
        outcome: SubprocessCompleted,
        timeout_sec: float,
    ) -> dict[str, Any]:
        if outcome.returncode == 0 and outcome.stdout:
            try:
                parsed = json.loads(outcome.stdout.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                parsed = None
            if isinstance(parsed, dict):
                output = parsed.get("output")
                stdout = parsed.get("stdout")
                err_res = _validate_child_error(parsed.get("error"))
                if (
                    isinstance(output, str)
                    and isinstance(stdout, str)
                    and isinstance(err_res, ParseOk)
                ):
                    if (
                        _utf16_len(output) > MAX_OUTPUT_UTF16_UNITS
                        or _utf16_len(stdout) > MAX_OUTPUT_UTF16_UNITS
                    ):
                        return {
                            "output": "",
                            "stdout": "",
                            "error": {"message": OUTPUT_LIMIT_ERROR, "line": None},
                            "ms": outcome.elapsed_ms,
                        }
                    raw_ms = parsed.get("ms")
                    ms = (
                        raw_ms
                        if _is_strict_int(raw_ms) and 0 <= raw_ms <= outcome.elapsed_ms + 50
                        else outcome.elapsed_ms
                    )
                    return {
                        "output": output,
                        "stdout": stdout,
                        "error": err_res.value,
                        "ms": ms,
                    }
            return {
                "output": "",
                "stdout": "",
                "error": {"message": "Некорректный ответ процесса", "line": None},
                "ms": outcome.elapsed_ms,
            }
        if outcome.returncode == -signal.SIGXCPU:
            return {
                "output": "",
                "stdout": "",
                "error": _timeout_error(timeout_sec),
                "ms": round(timeout_sec * 1000),
                "timedOut": True,
            }
        err_msg = self._process_crash_message(outcome)
        return {
            "output": "",
            "stdout": "",
            "error": {"message": err_msg, "line": None},
            "ms": outcome.elapsed_ms,
        }

    def _process_crash_message(self, outcome: SubprocessCompleted) -> str:
        stderr_text = outcome.stderr.decode("utf-8", errors="replace").strip()
        if stderr_text:
            last_line = stderr_text.splitlines()[-1].strip()
            if last_line:
                return last_line
        if outcome.returncode < 0:
            return f"Процесс завершён сигналом {-outcome.returncode}"
        return f"Процесс завершён с кодом {outcome.returncode}"

    def _eval_reference_input(
        self,
        reference_code: str,
        spec: dict[str, Any],
        raw_input: str,
        validate: bool,
        timeout_sec: float,
    ) -> dict[str, Any]:
        harness_path = str(self._config.app_dir / "harness.py")
        cmd = [
            self._config.python_bin,
            "-I",
            "-B",
            "-X",
            "utf8",
            harness_path,
            "--mode",
            "reference",
            "--action",
            "eval",
            "--timeout",
            str(timeout_sec),
        ]
        if self._config.lib_dir is not None:
            cmd.extend(["--lib-dir", str(self._config.lib_dir)])
        stdin_bytes = json.dumps(
            {
                "referenceCode": reference_code,
                "spec": spec,
                "input": raw_input,
                "validate": validate,
            },
            ensure_ascii=False,
        ).encode("utf-8")
        outcome = self._run_sandboxed(
            cmd,
            stdin_bytes=stdin_bytes,
            timeout_sec=timeout_sec,
            max_stdout_bytes=MAX_IPC_STDOUT_BYTES,
        )
        if isinstance(outcome, SubprocessTimedOut):
            return {
                "expected": None,
                "validationError": None,
                "error": _timeout_error(timeout_sec),
                "timedOut": True,
            }
        if isinstance(outcome, SubprocessOutputExceeded):
            return {
                "expected": None,
                "validationError": "size",
                "error": {
                    "message": OUTPUT_LIMIT_ERROR,
                    "line": None,
                },
            }
        if outcome.returncode == 0 and outcome.stdout:
            try:
                parsed = json.loads(outcome.stdout.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                parsed = None
            if isinstance(parsed, dict):
                expected = parsed.get("expected")
                val_err = parsed.get("validationError")
                err_res = _validate_child_error(parsed.get("error"))
                valid_expected = expected is None or isinstance(expected, str)
                valid_val_err = val_err is None or (
                    isinstance(val_err, str) and val_err in VALID_VALIDATION_ERRORS
                )
                if valid_expected and valid_val_err and isinstance(err_res, ParseOk):
                    if isinstance(expected, str) and _utf16_len(expected) > MAX_OUTPUT_UTF16_UNITS:
                        return {
                            "expected": None,
                            "validationError": "size",
                            "error": {"message": OUTPUT_LIMIT_ERROR, "line": None},
                        }
                    return {
                        "expected": expected,
                        "validationError": val_err,
                        "error": err_res.value,
                    }
            return {
                "expected": None,
                "validationError": None,
                "error": {"message": "Некорректный ответ процесса", "line": None},
            }
        return {
            "expected": None,
            "validationError": None,
            "error": {"message": self._process_crash_message(outcome), "line": None},
        }

    def handle_reference(self, req: ReferenceRequest) -> HttpJsonResponse:
        if isinstance(req, ReferenceInputsRequest):
            results = [
                self._eval_reference_input(
                    req.reference_code,
                    req.spec,
                    raw_input,
                    req.validate,
                    req.timeout_sec,
                )
                for raw_input in req.inputs
            ]
            return HttpJsonResponse(status=HTTPStatus.OK, payload={"results": results})

        harness_path = str(self._config.app_dir / "harness.py")
        gen_timeout = max(req.timeout_sec, DEFAULT_GEN_TIMEOUT_SEC)
        cmd = [
            self._config.python_bin,
            "-I",
            "-B",
            "-X",
            "utf8",
            harness_path,
            "--mode",
            "reference",
            "--action",
            "generate",
            "--timeout",
            str(gen_timeout),
        ]
        if self._config.lib_dir is not None:
            cmd.extend(["--lib-dir", str(self._config.lib_dir)])
        stdin_bytes = json.dumps(
            {
                "referenceCode": req.reference_code,
                "seed": req.seed,
                "specMode": req.spec["mode"],
            },
            ensure_ascii=False,
        ).encode("utf-8")
        gen_outcome = self._run_sandboxed(
            cmd,
            stdin_bytes=stdin_bytes,
            timeout_sec=gen_timeout,
            max_stdout_bytes=MAX_IPC_STDOUT_BYTES,
        )
        if isinstance(gen_outcome, SubprocessTimedOut):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "generate_hidden timed out"},
            )
        if isinstance(gen_outcome, SubprocessOutputExceeded):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "generate_hidden output exceeded size limit"},
            )
        if gen_outcome.returncode != 0 or not gen_outcome.stdout:
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": self._process_crash_message(gen_outcome)},
            )
        try:
            gen_data = json.loads(gen_outcome.stdout.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "invalid generate_hidden response"},
            )
        if gen_data.get("error") is not None or not isinstance(gen_data.get("inputs"), list):
            err_obj = gen_data.get("error")
            msg = err_obj["message"] if isinstance(err_obj, dict) and isinstance(err_obj.get("message"), str) else "generate_hidden failed"
            return HttpJsonResponse(
                status=HTTPStatus.UNPROCESSABLE_ENTITY,
                payload={"error": msg},
            )

        generated_inputs = gen_data["inputs"]
        if len(generated_inputs) > MAX_INPUT_ITEMS:
            return HttpJsonResponse(
                status=HTTPStatus.UNPROCESSABLE_ENTITY,
                payload={"error": f"generate_hidden returned {len(generated_inputs)} inputs, limit is {MAX_INPUT_ITEMS}"},
            )
        if not all(isinstance(item, str) for item in generated_inputs):
            return HttpJsonResponse(
                status=HTTPStatus.UNPROCESSABLE_ENTITY,
                payload={"error": "generate_hidden(seed) must return a list of strings"},
            )
        cases: list[dict[str, str]] = []
        for idx, raw_input in enumerate(generated_inputs):
            eval_res = self._eval_reference_input(
                req.reference_code,
                req.spec,
                raw_input,
                validate=False,
                timeout_sec=req.timeout_sec,
            )
            if eval_res.get("error") is not None or eval_res.get("expected") is None:
                err_obj = eval_res.get("error")
                detail = err_obj["message"] if isinstance(err_obj, dict) else "reference evaluation failed"
                return HttpJsonResponse(
                    status=HTTPStatus.UNPROCESSABLE_ENTITY,
                    payload={"error": f"case {idx + 1}: {detail}"},
                )
            cases.append({"input": raw_input, "expected": eval_res["expected"]})
        return HttpJsonResponse(status=HTTPStatus.OK, payload={"cases": cases})

    def handle_check(self, req: CheckRequest) -> HttpJsonResponse:
        compare_path = str(self._config.app_dir / "compare.py")
        cmd = [
            self._config.python_bin,
            "-I",
            "-B",
            "-X",
            "utf8",
            compare_path,
            "--timeout",
            str(DEFAULT_CHECK_TIMEOUT_SEC),
        ]
        if self._config.lib_dir is not None:
            cmd.extend(["--lib-dir", str(self._config.lib_dir)])
        stdin_bytes = json.dumps(
            {
                "spec": req.spec,
                "items": [
                    {
                        "input": item.raw_input,
                        "expected": item.expected,
                        "output": item.output,
                    }
                    for item in req.items
                ],
                "checkerCode": req.checker_code,
            },
            ensure_ascii=False,
        ).encode("utf-8")
        outcome = self._run_sandboxed(
            cmd,
            stdin_bytes=stdin_bytes,
            timeout_sec=DEFAULT_CHECK_TIMEOUT_SEC,
            max_stdout_bytes=MAX_TOOL_STDOUT_BYTES,
        )
        if isinstance(outcome, SubprocessTimedOut):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "check timed out"},
            )
        if isinstance(outcome, SubprocessOutputExceeded):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "check output exceeded size limit"},
            )
        if outcome.returncode != 0 or not outcome.stdout:
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": self._process_crash_message(outcome)},
            )
        try:
            data = json.loads(outcome.stdout.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "invalid check response"},
            )
        raw_results = data.get("results") if isinstance(data, dict) else None
        if not isinstance(raw_results, list) or len(raw_results) != len(req.items):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "invalid check response"},
            )
        validated_results: list[dict[str, Any]] = []
        for entry in raw_results:
            if not isinstance(entry, dict) or not isinstance(entry.get("ok"), bool):
                return HttpJsonResponse(
                    status=HTTPStatus.INTERNAL_SERVER_ERROR,
                    payload={"error": "invalid check response"},
                )
            item_err = entry.get("error")
            if item_err is not None and not isinstance(item_err, str):
                return HttpJsonResponse(
                    status=HTTPStatus.INTERNAL_SERVER_ERROR,
                    payload={"error": "invalid check response"},
                )
            if item_err is not None:
                validated_results.append({"ok": entry["ok"], "error": item_err})
            else:
                validated_results.append({"ok": entry["ok"]})
        return HttpJsonResponse(status=HTTPStatus.OK, payload={"results": validated_results})

    def handle_lint(self, req: LintRequest) -> HttpJsonResponse:
        if self._config.ruff_bin is None:
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "ruff binary is not available"},
            )
        cmd = [
            self._config.ruff_bin,
            "check",
            "--stdin-filename",
            "solution.py",
            "--no-cache",
            "--isolated",
            "--select",
            "E9,F",
            "--output-format",
            "json",
        ]
        if req.mode == "call":
            cmd.extend(["--config", CALL_BUILTINS_CONFIG])
        cmd.append("-")

        outcome = self._run_sandboxed(
            cmd,
            stdin_bytes=req.code.encode("utf-8"),
            timeout_sec=DEFAULT_TOOL_TIMEOUT_SEC,
            max_stdout_bytes=MAX_TOOL_STDOUT_BYTES,
            extra_env={"RAYON_NUM_THREADS": "1"},
        )
        if isinstance(outcome, SubprocessTimedOut):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "lint timed out"},
            )
        if isinstance(outcome, SubprocessOutputExceeded):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "lint output exceeded size limit"},
            )
        if outcome.returncode not in (0, 1):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": self._process_crash_message(outcome)},
            )

        try:
            raw_items = json.loads(outcome.stdout.decode("utf-8")) if outcome.stdout else []
        except (UnicodeDecodeError, json.JSONDecodeError):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "invalid ruff JSON output"},
            )

        found: list[dict[str, Any]] = []
        for item in raw_items:
            if not isinstance(item, dict):
                continue
            code = item.get("code")
            if code == "invalid-syntax":
                continue
            loc = item.get("location") or {}
            found.append(
                {
                    "line": int(loc.get("row", 1)),
                    "column": int(loc.get("column", 1)),
                    "code": code,
                    "message": str(item.get("message", "")),
                }
            )
        found.extend(_syntax_diagnostics(req.code))
        found.sort(key=lambda diag: (diag["line"], diag["column"]))
        return HttpJsonResponse(status=HTTPStatus.OK, payload={"diagnostics": found})

    def handle_format(self, req: FormatRequest) -> HttpJsonResponse:
        if self._config.ruff_bin is None:
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "ruff binary is not available"},
            )
        cmd = [
            self._config.ruff_bin,
            "format",
            "--stdin-filename",
            "solution.py",
            "--no-cache",
            "--isolated",
            "-",
        ]
        outcome = self._run_sandboxed(
            cmd,
            stdin_bytes=req.code.encode("utf-8"),
            timeout_sec=DEFAULT_TOOL_TIMEOUT_SEC,
            max_stdout_bytes=MAX_TOOL_STDOUT_BYTES,
            extra_env={"RAYON_NUM_THREADS": "1"},
        )
        if isinstance(outcome, SubprocessTimedOut):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "format timed out"},
            )
        if isinstance(outcome, SubprocessOutputExceeded):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "format output exceeded size limit"},
            )
        if outcome.returncode == 0:
            formatted = outcome.stdout.decode("utf-8", errors="replace")
            return HttpJsonResponse(
                status=HTTPStatus.OK,
                payload={"code": formatted, "line": None},
            )
        syntax = _syntax_diagnostics(req.code)
        first_line = syntax[0]["line"] if syntax else None
        return HttpJsonResponse(
            status=HTTPStatus.OK,
            payload={"code": None, "line": first_line},
        )

    def handle_complete(self, req: CompleteRequest) -> HttpJsonResponse:
        complete_path = str(self._config.app_dir / "complete.py")
        cmd = [
            self._config.python_bin,
            "-I",
            "-B",
            "-X",
            "utf8",
            complete_path,
            "--timeout",
            str(DEFAULT_TOOL_TIMEOUT_SEC),
        ]
        if self._config.deps_dir is not None:
            cmd.extend(["--deps-dir", str(self._config.deps_dir)])
        stdin_bytes = json.dumps(
            {
                "code": req.code,
                "line": req.line,
                "column": req.column,
                "mode": req.mode,
            },
            ensure_ascii=False,
        ).encode("utf-8")
        outcome = self._run_sandboxed(
            cmd,
            stdin_bytes=stdin_bytes,
            timeout_sec=DEFAULT_TOOL_TIMEOUT_SEC,
            max_stdout_bytes=MAX_TOOL_STDOUT_BYTES,
        )
        if isinstance(outcome, SubprocessTimedOut):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "complete timed out"},
            )
        if isinstance(outcome, SubprocessOutputExceeded):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "complete output exceeded size limit"},
            )
        if outcome.returncode != 0 or not outcome.stdout:
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": self._process_crash_message(outcome)},
            )
        try:
            data = json.loads(outcome.stdout.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "invalid complete response"},
            )
        raw_names = data.get("names") if isinstance(data, dict) else None
        if not isinstance(raw_names, list) or not all(isinstance(name, str) for name in raw_names):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "invalid complete response"},
            )
        return HttpJsonResponse(status=HTTPStatus.OK, payload={"names": raw_names})


class RunnerHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

    def __init__(self, server_address: tuple[str, int], service: RunnerService) -> None:
        self.runner_service = service
        super().__init__(server_address, RunnerRequestHandler)


class RunnerRequestHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: Any) -> None:
        LOGGER.debug(format, *args)

    def _service(self) -> RunnerService:
        server = self.server
        assert isinstance(server, RunnerHTTPServer)
        return server.runner_service

    def _route_path(self) -> str:
        return self.path.split("?", 1)[0]

    def _send_bytes(self, status: int, content_type: str, body: bytes) -> None:
        self.close_connection = True
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(body)

    def _send_json(self, status: int, payload: dict[str, Any]) -> None:
        encoded = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self._send_bytes(status, "application/json; charset=utf-8", encoded)

    def _read_json_body(self) -> ParseOk[dict[str, Any]] | ValidationError:
        raw_len = self.headers.get("Content-Length")
        if raw_len is None:
            return ValidationError("Content-Length header is required")
        stripped_len = raw_len.strip()
        if not stripped_len or not all("0" <= ch <= "9" for ch in stripped_len):
            return ValidationError("invalid Content-Length header")
        content_len = int(stripped_len)
        if content_len > MAX_BODY_BYTES:
            return ValidationError(
                f"request body exceeds {MAX_BODY_BYTES} bytes",
                status=HTTPStatus.REQUEST_ENTITY_TOO_LARGE,
            )
        raw_body = self.rfile.read(content_len)
        if len(raw_body) != content_len:
            return ValidationError("incomplete request body")
        try:
            decoded = json.loads(raw_body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            return ValidationError("invalid JSON body")
        if not isinstance(decoded, dict):
            return ValidationError("JSON body must be an object")
        return ParseOk(decoded)

    def do_GET(self) -> None:
        route = self._route_path()
        if route == "/live":
            self._send_bytes(HTTPStatus.OK, "text/plain; charset=utf-8", b"ok")
            return
        if route in POST_PATHS:
            self._send_json(HTTPStatus.METHOD_NOT_ALLOWED, {"error": "method not allowed"})
            return
        self._send_json(HTTPStatus.NOT_FOUND, {"error": "not found"})

    def do_POST(self) -> None:
        route = self._route_path()
        if route == "/live":
            self._send_json(HTTPStatus.METHOD_NOT_ALLOWED, {"error": "method not allowed"})
            return
        if route not in POST_PATHS:
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "not found"})
            return

        body_res = self._read_json_body()
        if isinstance(body_res, ValidationError):
            self._send_json(body_res.status, {"error": body_res.message})
            return
        body = body_res.value
        service = self._service()

        if route == "/run":
            parsed = _parse_run_request(body)
            if isinstance(parsed, ValidationError):
                self._send_json(parsed.status, {"error": parsed.message})
                return
            resp = service.handle_run(parsed.value)
        elif route == "/reference":
            parsed_ref = _parse_reference_request(body)
            if isinstance(parsed_ref, ValidationError):
                self._send_json(parsed_ref.status, {"error": parsed_ref.message})
                return
            resp = service.handle_reference(parsed_ref.value)
        elif route == "/check":
            parsed_check = _parse_check_request(body)
            if isinstance(parsed_check, ValidationError):
                self._send_json(parsed_check.status, {"error": parsed_check.message})
                return
            resp = service.handle_check(parsed_check.value)
        elif route == "/lint":
            parsed_lint = _parse_lint_request(body)
            if isinstance(parsed_lint, ValidationError):
                self._send_json(parsed_lint.status, {"error": parsed_lint.message})
                return
            resp = service.handle_lint(parsed_lint.value)
        elif route == "/format":
            parsed_fmt = _parse_format_request(body)
            if isinstance(parsed_fmt, ValidationError):
                self._send_json(parsed_fmt.status, {"error": parsed_fmt.message})
                return
            resp = service.handle_format(parsed_fmt.value)
        else:
            parsed_complete = _parse_complete_request(body)
            if isinstance(parsed_complete, ValidationError):
                self._send_json(parsed_complete.status, {"error": parsed_complete.message})
                return
            resp = service.handle_complete(parsed_complete.value)

        self._send_json(resp.status, resp.payload)

    def do_PUT(self) -> None:
        self._send_json(HTTPStatus.METHOD_NOT_ALLOWED, {"error": "method not allowed"})

    def do_DELETE(self) -> None:
        self._send_json(HTTPStatus.METHOD_NOT_ALLOWED, {"error": "method not allowed"})

    def do_PATCH(self) -> None:
        self._send_json(HTTPStatus.METHOD_NOT_ALLOWED, {"error": "method not allowed"})


def _parse_listen_address(value: str) -> tuple[str, int]:
    if value.startswith("["):
        close_idx = value.find("]")
        if close_idx < 0 or close_idx + 1 >= len(value) or value[close_idx + 1] != ":":
            raise ValueError(f"invalid --listen address: {value}")
        host = value[1:close_idx]
        port_str = value[close_idx + 2 :]
    else:
        if ":" not in value:
            raise ValueError(f"invalid --listen address: {value}")
        host, port_str = value.rsplit(":", 1)
    if not port_str or not all("0" <= ch <= "9" for ch in port_str):
        raise ValueError(f"invalid port in --listen: {value}")
    port = int(port_str)
    if not (0 <= port <= 65535):
        raise ValueError(f"port out of range in --listen: {value}")
    return (host or "0.0.0.0", port)


def _resolve_ruff_bin() -> str | None:
    explicit = os.environ.get("RUNNER_RUFF_BIN")
    if explicit and os.path.isfile(explicit):
        return explicit
    for candidate in ("/usr/local/bin/ruff", "/usr/bin/ruff", "/opt/homebrew/bin/ruff"):
        if os.path.isfile(candidate):
            return candidate
    return shutil.which("ruff")


def _resolve_lib_dir(app_dir: pathlib.Path) -> pathlib.Path | None:
    explicit = os.environ.get("RUNNER_LIB_DIR")
    if explicit:
        path = pathlib.Path(explicit)
        if (path / "constraints.py").is_file():
            return path
    for candidate in (app_dir, app_dir.parent / "content" / "_lib"):
        if (candidate / "constraints.py").is_file():
            return candidate
    return None


def _resolve_deps_dir() -> pathlib.Path | None:
    explicit = os.environ.get("RUNNER_DEPS_DIR")
    if explicit:
        path = pathlib.Path(explicit)
        if path.is_dir():
            return path
    default_deps = pathlib.Path("/opt/runner-deps")
    if default_deps.is_dir():
        return default_deps
    return None


def build_config(argv: list[str] | None = None) -> RunnerConfig:
    default_port = os.environ.get("PORT", "8080")
    parser = argparse.ArgumentParser(description="redlamp-runner HTTP server.")
    parser.add_argument("--listen", default=f"0.0.0.0:{default_port}")
    args = parser.parse_args(sys.argv[1:] if argv is None else argv)
    host, port = _parse_listen_address(args.listen)
    app_dir = pathlib.Path(__file__).resolve().parent
    return RunnerConfig(
        host=host,
        port=port,
        python_bin=sys.executable,
        ruff_bin=_resolve_ruff_bin(),
        app_dir=app_dir,
        lib_dir=_resolve_lib_dir(app_dir),
        deps_dir=_resolve_deps_dir(),
        drop_privs=os.geteuid() == 0,
    )


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    config = build_config(argv)
    service = RunnerService(config)
    server = RunnerHTTPServer((config.host, config.port), service)
    stopping = threading.Event()

    def _request_shutdown(_signum: int, _frame: Any) -> None:
        if stopping.is_set():
            return
        stopping.set()
        threading.Thread(target=server.shutdown, daemon=True).start()

    signal.signal(signal.SIGTERM, _request_shutdown)
    signal.signal(signal.SIGINT, _request_shutdown)

    LOGGER.info("listening on %s:%d (drop_privs=%s)", config.host, config.port, config.drop_privs)
    try:
        server.serve_forever(poll_interval=0.2)
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
