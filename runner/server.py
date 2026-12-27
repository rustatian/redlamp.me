"""Stateless HTTP service for sandboxed Python execution, checking, linting, formatting, and completion."""

from __future__ import annotations

import argparse
import errno
import importlib.util
import json
import logging
import math
import os
import pathlib
import selectors
import shutil
import signal
import stat
import subprocess
import sys
import tempfile
import threading
import time
from collections.abc import Callable
from contextlib import nullcontext, suppress
from dataclasses import dataclass
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

LOGGER = logging.getLogger("redlamp.runner")


def _load_common() -> Any:
    common_path = pathlib.Path(__file__).resolve().parent / "_common.py"
    spec = importlib.util.spec_from_file_location("_runner_common_private", common_path)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


_COMMON = _load_common()
PRELUDE: str = _COMMON.PRELUDE
MAX_OUTPUT_UTF16_UNITS: int = _COMMON.MAX_OUTPUT_UTF16_UNITS
OUTPUT_LIMIT_ERROR: str = _COMMON.OUTPUT_LIMIT_ERROR
utf16_len = _COMMON.utf16_len

MAX_BODY_BYTES = 2 * 1024 * 1024
MAX_CONTENT_LENGTH_DIGITS = 10
MAX_IPC_STDOUT_BYTES = 16 * 1024 * 1024
MAX_TOOL_STDOUT_BYTES = 4 * 1024 * 1024
MAX_STDERR_BYTES = 64 * 1024
MAX_INPUT_ITEMS = 100
MAX_CONCURRENT_REQUESTS = 16
MAX_REQUEST_BUDGET_SEC = 90.0
SOCKET_TIMEOUT_SEC = 10.0

DEFAULT_RUN_TIMEOUT_SEC = 2.0
DEFAULT_REF_TIMEOUT_SEC = 5.0
DEFAULT_GEN_TIMEOUT_SEC = 15.0
DEFAULT_CHECK_TIMEOUT_SEC = 5.0
DEFAULT_TOOL_TIMEOUT_SEC = 5.0
MAX_TIMEOUT_SEC = 30.0
MAX_SEED = 0xFFFFFFFF

NOBODY_UID = 65534
NOBODY_GID = 65534
NOBODY_SWEEP_TIMEOUT_SEC = 0.5
RUNNER_TMP_ROOT = pathlib.Path("/run/runner")
SHARED_TMP_DIRS = ("/tmp", "/var/tmp", "/dev/shm")
VALID_VALIDATION_ERRORS = frozenset({"constraints", "input", "size", "error"})


def _compute_call_builtins() -> tuple[str, ...]:
    ns: dict[str, Any] = {"__name__": "__main__"}
    exec(PRELUDE, ns)
    return tuple(sorted(name for name in ns if not name.startswith("_")))


CALL_BUILTINS_CONFIG = "builtins = " + json.dumps(list(_compute_call_builtins()))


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
    python_ld_library_path: str | None = None
    tmp_root: pathlib.Path | None = None


@dataclass(frozen=True, slots=True)
class ParseOk[T]:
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


@dataclass(frozen=True, slots=True)
class SubprocessShuttingDown:
    pass


type SubprocessOutcome = (
    SubprocessCompleted | SubprocessTimedOut | SubprocessOutputExceeded | SubprocessShuttingDown
)


@dataclass(frozen=True, slots=True)
class WorkerJsonOk:
    data: dict[str, Any]
    elapsed_ms: int


@dataclass(frozen=True, slots=True)
class WorkerInvalidJson:
    elapsed_ms: int


@dataclass(frozen=True, slots=True)
class WorkerCrashed:
    message: str
    elapsed_ms: int


type WorkerFinishedOutcome = (
    WorkerJsonOk
    | SubprocessTimedOut
    | SubprocessOutputExceeded
    | WorkerInvalidJson
    | WorkerCrashed
)

type WorkerJsonOutcome = WorkerFinishedOutcome | SubprocessShuttingDown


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
    if utf16_len(message) > MAX_OUTPUT_UTF16_UNITS:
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


def _parse_inputs(raw: Any) -> ParseOk[tuple[str, ...]] | ValidationError:
    if not isinstance(raw, list) or not all(isinstance(x, str) for x in raw):
        return ValidationError("inputs must be a list of strings")
    if len(raw) > MAX_INPUT_ITEMS:
        return ValidationError(f"inputs exceeds limit of {MAX_INPUT_ITEMS}")
    return ParseOk(tuple(raw))


def _validate_spec(raw: Any) -> ParseOk[dict[str, Any]] | ValidationError:
    if not isinstance(raw, dict):
        return ValidationError("spec must be an object")
    checker = raw.get("checker")
    if checker is not None and not isinstance(checker, str):
        return ValidationError("spec.checker must be a string")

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
        cleaned: dict[str, Any] = {"mode": "call", "method": method}
        if check_mode is not None:
            cleaned["check"] = check_mode
        if order is not None:
            cleaned["order"] = order
    elif mode == "stdio":
        ignore_case = raw.get("ignoreCase")
        if ignore_case is not None and not isinstance(ignore_case, bool):
            return ValidationError("spec.ignoreCase must be a boolean")
        cleaned = {"mode": "stdio"}
        if ignore_case is not None:
            cleaned["ignoreCase"] = ignore_case
    else:
        return ValidationError("spec.mode must be 'call' or 'stdio'")

    if checker is not None:
        cleaned["checker"] = checker
    return ParseOk(cleaned)


def _parse_run_request(body: dict[str, Any]) -> ParseOk[RunRequest] | ValidationError:
    code = body.get("code")
    if not isinstance(code, str):
        return ValidationError("code must be a string")
    spec_res = _validate_spec(body.get("spec"))
    if isinstance(spec_res, ValidationError):
        return spec_res
    inputs_res = _parse_inputs(body.get("inputs"))
    if isinstance(inputs_res, ValidationError):
        return inputs_res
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
            inputs=inputs_res.value,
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

    inputs_res = _parse_inputs(body["inputs"])
    if isinstance(inputs_res, ValidationError):
        return inputs_res
    validate = body.get("validate", False)
    if not isinstance(validate, bool):
        return ValidationError("validate must be a boolean")
    return ParseOk(
        ReferenceInputsRequest(
            reference_code=ref_code,
            spec=spec_res.value,
            inputs=inputs_res.value,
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
    if spec_res.value.get("checker") and (checker_code is None or not checker_code.strip()):
        return ValidationError("checkerCode is required when spec.checker is set")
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


def _cleanup_temp_dir(tmpdir: pathlib.Path) -> None:
    """Restore permissions strictly inside tmpdir without following symlinks, then delete it."""
    if tmpdir.is_symlink() or not tmpdir.exists():
        return
    with suppress(OSError):
        os.chmod(tmpdir, 0o700)
    for root, dirs, _files in os.walk(tmpdir, topdown=True, followlinks=False):
        root_path = pathlib.Path(root)
        if not root_path.is_symlink():
            with suppress(OSError):
                os.chmod(root_path, 0o700)
        for dirname in dirs:
            subpath = root_path / dirname
            if not subpath.is_symlink():
                with suppress(OSError):
                    os.chmod(subpath, 0o700)
    with suppress(OSError):
        shutil.rmtree(tmpdir)


def _kill_process_group(pid: int) -> None:
    with suppress(ProcessLookupError, PermissionError):
        os.killpg(pid, signal.SIGKILL)


def _shutdown_response() -> HttpJsonResponse:
    return HttpJsonResponse(
        status=HTTPStatus.SERVICE_UNAVAILABLE,
        payload={"error": "server shutting down"},
    )


def _harden_shared_tmp_dirs(paths: tuple[str, ...] = SHARED_TMP_DIRS) -> None:
    """Restrict shared writable directories so UID 65534 cannot persist files outside its work dir."""
    for raw_path in paths:
        target = pathlib.Path(raw_path)
        try:
            st = target.lstat()
        except FileNotFoundError:
            continue
        except OSError as exc:
            raise RuntimeError(f"cannot stat shared directory {raw_path}: {exc}") from exc
        if not stat.S_ISDIR(st.st_mode):
            continue
        try:
            os.chmod(target, 0o755)
        except OSError as exc:
            if exc.errno in (errno.ENOENT, errno.EROFS):
                continue
            raise RuntimeError(f"cannot harden shared directory {raw_path}: {exc}") from exc
        try:
            after = target.lstat()
        except FileNotFoundError:
            continue
        except OSError as exc:
            raise RuntimeError(f"cannot verify shared directory {raw_path}: {exc}") from exc
        if not stat.S_ISDIR(after.st_mode):
            continue
        world_writable = bool(after.st_mode & 0o002)
        owner_nobody_writable = after.st_uid == NOBODY_UID and bool(after.st_mode & 0o200)
        group_nobody_writable = after.st_gid == NOBODY_GID and bool(after.st_mode & 0o020)
        if world_writable or owner_nobody_writable or group_nobody_writable:
            raise RuntimeError(
                f"shared directory {raw_path} remains writable by nobody "
                f"(mode={oct(after.st_mode & 0o7777)}, uid={after.st_uid}, gid={after.st_gid})"
            )


def _sweep_nobody_processes(timeout_sec: float = NOBODY_SWEEP_TIMEOUT_SEC) -> None:
    """Terminate lingering UID 65534 processes and wait briefly for exit and init reaping."""
    if sys.platform != "linux":
        return
    proc_root = pathlib.Path("/proc")
    if not proc_root.is_dir():
        return
    nobody_str = str(NOBODY_UID)
    deadline = time.monotonic() + timeout_sec
    while True:
        remaining = False
        for entry in proc_root.iterdir():
            name = entry.name
            if not name.isdigit():
                continue
            try:
                text = (entry / "status").read_text(encoding="utf-8", errors="ignore")
            except OSError:
                continue
            matches_uid = False
            is_zombie = False
            for line in text.splitlines():
                if line.startswith("State:"):
                    parts = line.split()
                    if len(parts) >= 2 and parts[1] == "Z":
                        is_zombie = True
                elif line.startswith("Uid:"):
                    parts = line.split()
                    if any(uid == nobody_str for uid in parts[1:5]):
                        matches_uid = True
            if matches_uid:
                remaining = True
                if not is_zombie:
                    with suppress(ProcessLookupError, PermissionError):
                        os.kill(int(name), signal.SIGKILL)
        if not remaining or time.monotonic() >= deadline:
            return
        time.sleep(0.005)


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
        self._sandbox_lock = threading.Lock()
        self._active_lock = threading.Lock()
        self._active_pids: set[int] = set()
        self._active_tmpdirs: set[pathlib.Path] = set()
        self._shutdown_event = threading.Event()
        self._request_slots = threading.BoundedSemaphore(MAX_CONCURRENT_REQUESTS)

    def try_acquire_slot(self) -> bool:
        return self._request_slots.acquire(blocking=False)

    def release_slot(self) -> None:
        self._request_slots.release()

    def begin_shutdown(self) -> None:
        """Stop in-flight subprocesses so handler threads exit cleanly on SIGTERM."""
        with self._active_lock:
            self._shutdown_event.set()
            pids = list(self._active_pids)
        for pid in pids:
            _kill_process_group(pid)
        if self._config.drop_privs:
            _sweep_nobody_processes()

    def finalize_shutdown(self) -> None:
        """Remove any leftover temporary directories after worker threads stop."""
        with self._active_lock:
            tmpdirs = list(self._active_tmpdirs)
            self._active_tmpdirs.clear()
        for tmpdir in tmpdirs:
            _cleanup_temp_dir(tmpdir)

    def _make_temp_dir(self) -> pathlib.Path:
        parent = str(self._config.tmp_root) if self._config.tmp_root is not None else None
        tmpdir = pathlib.Path(tempfile.mkdtemp(prefix="runner-", dir=parent))
        os.chmod(tmpdir, 0o700)
        if self._config.drop_privs:
            os.chown(tmpdir, NOBODY_UID, NOBODY_GID)
        with self._active_lock:
            self._active_tmpdirs.add(tmpdir)
        return tmpdir

    def _run_sandboxed(
        self,
        cmd: list[str],
        stdin_bytes: bytes,
        timeout_sec: float,
        max_stdout_bytes: int,
        extra_env: dict[str, str] | None = None,
    ) -> SubprocessOutcome:
        lock_ctx = self._sandbox_lock if self._config.drop_privs else nullcontext()
        with lock_ctx:
            return self._run_sandboxed_locked(
                cmd,
                stdin_bytes,
                timeout_sec,
                max_stdout_bytes,
                extra_env,
            )

    def _run_sandboxed_locked(
        self,
        cmd: list[str],
        stdin_bytes: bytes,
        timeout_sec: float,
        max_stdout_bytes: int,
        extra_env: dict[str, str] | None,
    ) -> SubprocessOutcome:
        if self._shutdown_event.is_set():
            return SubprocessShuttingDown()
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
        proc: subprocess.Popen[bytes] | None = None
        try:
            proc = subprocess.Popen(cmd, **popen_kwargs)
            shutting_down = False
            with self._active_lock:
                if self._shutdown_event.is_set():
                    shutting_down = True
                else:
                    self._active_pids.add(proc.pid)
            if shutting_down:
                _kill_process_group(proc.pid)
                proc.wait()
                return SubprocessShuttingDown()

            return self._communicate_bounded(
                proc,
                stdin_bytes,
                start,
                timeout_sec,
                max_stdout_bytes,
            )
        finally:
            if proc is not None:
                if proc.poll() is None:
                    _kill_process_group(proc.pid)
                    proc.wait()
                for pipe in (proc.stdin, proc.stdout, proc.stderr):
                    if pipe is not None:
                        with suppress(OSError):
                            pipe.close()
                with self._active_lock:
                    self._active_pids.discard(proc.pid)
            if self._config.drop_privs:
                _sweep_nobody_processes()
            _cleanup_temp_dir(tmpdir)
            with self._active_lock:
                self._active_tmpdirs.discard(tmpdir)

    def _communicate_bounded(
        self,
        proc: subprocess.Popen[bytes],
        stdin_bytes: bytes,
        start: float,
        timeout_sec: float,
        max_stdout_bytes: int,
    ) -> SubprocessOutcome:
        deadline = start + timeout_sec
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
                if self._shutdown_event.is_set():
                    _kill_process_group(proc.pid)
                    proc.wait()
                    return SubprocessShuttingDown()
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
        if self._shutdown_event.is_set():
            return SubprocessShuttingDown()
        elapsed_ms = round((time.monotonic() - start) * 1000)
        if not exited_in_time:
            return SubprocessTimedOut(elapsed_ms=round(timeout_sec * 1000))
        return SubprocessCompleted(
            returncode=returncode,
            stdout=b"".join(stdout_chunks),
            stderr=b"".join(stderr_chunks),
            elapsed_ms=elapsed_ms,
        )

    def _python_extra_env(self) -> dict[str, str] | None:
        if self._config.python_ld_library_path:
            return {"LD_LIBRARY_PATH": self._config.python_ld_library_path}
        return None

    def _run_python_worker(
        self,
        script_name: str,
        extra_args: list[str],
        payload: dict[str, Any],
        timeout_sec: float,
        max_stdout_bytes: int,
    ) -> SubprocessOutcome:
        script_path = str(self._config.app_dir / script_name)
        cmd = [
            self._config.python_bin,
            "-I",
            "-B",
            "-X",
            "utf8",
            script_path,
            *extra_args,
        ]
        stdin_bytes = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        return self._run_sandboxed(
            cmd,
            stdin_bytes=stdin_bytes,
            timeout_sec=timeout_sec,
            max_stdout_bytes=max_stdout_bytes,
            extra_env=self._python_extra_env(),
        )

    def _decode_worker_json(
        self,
        outcome: SubprocessOutcome,
        timeout_sec: float,
    ) -> WorkerJsonOutcome:
        if not isinstance(outcome, SubprocessCompleted):
            return outcome
        if outcome.returncode == 0 and outcome.stdout:
            try:
                decoded = json.loads(outcome.stdout.decode("utf-8"))
            except (UnicodeDecodeError, ValueError, RecursionError):
                return WorkerInvalidJson(elapsed_ms=outcome.elapsed_ms)
            if isinstance(decoded, dict):
                return WorkerJsonOk(data=decoded, elapsed_ms=outcome.elapsed_ms)
            return WorkerInvalidJson(elapsed_ms=outcome.elapsed_ms)
        if outcome.returncode == -signal.SIGXCPU:
            return SubprocessTimedOut(elapsed_ms=round(timeout_sec * 1000))
        return WorkerCrashed(
            message=self._process_crash_message(outcome),
            elapsed_ms=outcome.elapsed_ms,
        )

    def _run_python_worker_json(
        self,
        script_name: str,
        extra_args: list[str],
        payload: dict[str, Any],
        timeout_sec: float,
        max_stdout_bytes: int,
        op_name: str,
    ) -> ParseOk[dict[str, Any]] | HttpJsonResponse:
        outcome = self._run_python_worker(
            script_name,
            extra_args,
            payload,
            timeout_sec,
            max_stdout_bytes,
        )
        decoded = self._decode_worker_json(outcome, timeout_sec)
        if isinstance(decoded, WorkerJsonOk):
            return ParseOk(decoded.data)
        if isinstance(decoded, SubprocessShuttingDown):
            return _shutdown_response()
        if isinstance(decoded, SubprocessTimedOut):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": f"{op_name} timed out"},
            )
        if isinstance(decoded, SubprocessOutputExceeded):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": f"{op_name} output exceeded size limit"},
            )
        if isinstance(decoded, WorkerInvalidJson):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": f"invalid {op_name} response"},
            )
        return HttpJsonResponse(
            status=HTTPStatus.INTERNAL_SERVER_ERROR,
            payload={"error": decoded.message},
        )

    def _run_ruff(
        self,
        subcommand: str,
        extra_args: list[str],
        code: str,
        op_name: str,
    ) -> ParseOk[SubprocessCompleted] | HttpJsonResponse:
        if self._shutdown_event.is_set():
            return _shutdown_response()
        if self._config.ruff_bin is None:
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "ruff binary is not available"},
            )
        cmd = [
            self._config.ruff_bin,
            subcommand,
            "--stdin-filename",
            "solution.py",
            "--no-cache",
            "--isolated",
            *extra_args,
            "-",
        ]
        outcome = self._run_sandboxed(
            cmd,
            stdin_bytes=code.encode("utf-8"),
            timeout_sec=DEFAULT_TOOL_TIMEOUT_SEC,
            max_stdout_bytes=MAX_TOOL_STDOUT_BYTES,
            extra_env={"RAYON_NUM_THREADS": "1"},
        )
        if isinstance(outcome, SubprocessShuttingDown):
            return _shutdown_response()
        if isinstance(outcome, SubprocessTimedOut):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": f"{op_name} timed out"},
            )
        if isinstance(outcome, SubprocessOutputExceeded):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": f"{op_name} output exceeded size limit"},
            )
        return ParseOk(outcome)

    def _run_syntax_check(self, code: str) -> ParseOk[list[dict[str, Any]]] | HttpJsonResponse:
        res = self._run_python_worker_json(
            "harness.py",
            ["--mode", "syntax", "--timeout", str(DEFAULT_TOOL_TIMEOUT_SEC)],
            {"code": code},
            timeout_sec=DEFAULT_TOOL_TIMEOUT_SEC,
            max_stdout_bytes=MAX_TOOL_STDOUT_BYTES,
            op_name="syntax check",
        )
        if isinstance(res, HttpJsonResponse):
            return res
        raw_diags = res.value.get("diagnostics")
        if not isinstance(raw_diags, list):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "invalid syntax check response"},
            )
        cleaned: list[dict[str, Any]] = []
        for item in raw_diags:
            if not isinstance(item, dict):
                return HttpJsonResponse(
                    status=HTTPStatus.INTERNAL_SERVER_ERROR,
                    payload={"error": "invalid syntax check response"},
                )
            line = item.get("line")
            column = item.get("column")
            message = item.get("message")
            if not (_is_strict_int(line) and _is_strict_int(column) and isinstance(message, str)):
                return HttpJsonResponse(
                    status=HTTPStatus.INTERNAL_SERVER_ERROR,
                    payload={"error": "invalid syntax check response"},
                )
            cleaned.append(
                {"line": line, "column": column, "code": None, "message": message}
            )
        return ParseOk(cleaned)

    def _process_crash_message(self, outcome: SubprocessCompleted) -> str:
        stderr_text = outcome.stderr.decode("utf-8", errors="replace").strip()
        if stderr_text:
            last_line = stderr_text.splitlines()[-1].strip()
            if last_line:
                return last_line
        if outcome.returncode < 0:
            return f"Процесс завершён сигналом {-outcome.returncode}"
        return f"Процесс завершён с кодом {outcome.returncode}"

    def handle_run(self, req: RunRequest) -> HttpJsonResponse:
        request_deadline = time.monotonic() + MAX_REQUEST_BUDGET_SEC
        results: list[dict[str, Any]] = []
        for raw_input in req.inputs:
            if self._shutdown_event.is_set():
                return _shutdown_response()
            remaining = request_deadline - time.monotonic()
            if remaining <= 0:
                results.append(
                    {
                        "output": "",
                        "stdout": "",
                        "error": _timeout_error(MAX_REQUEST_BUDGET_SEC),
                        "ms": round(MAX_REQUEST_BUDGET_SEC * 1000),
                        "timedOut": True,
                    }
                )
                break
            case_timeout = min(req.timeout_sec, remaining)
            outcome = self._run_python_worker(
                "harness.py",
                ["--mode", "run", "--timeout", str(case_timeout)],
                {"code": req.code, "spec": req.spec, "input": raw_input},
                timeout_sec=case_timeout,
                max_stdout_bytes=MAX_IPC_STDOUT_BYTES,
            )
            decoded = self._decode_worker_json(outcome, case_timeout)
            if isinstance(decoded, SubprocessShuttingDown):
                return _shutdown_response()
            entry = self._build_run_entry(decoded, case_timeout)
            results.append(entry)
            if req.stop_on_error and (entry["error"] is not None or entry.get("timedOut")):
                break
        return HttpJsonResponse(status=HTTPStatus.OK, payload={"results": results})

    def _build_run_entry(
        self,
        decoded: WorkerFinishedOutcome,
        timeout_sec: float,
    ) -> dict[str, Any]:
        if isinstance(decoded, SubprocessTimedOut):
            return {
                "output": "",
                "stdout": "",
                "error": _timeout_error(timeout_sec),
                "ms": decoded.elapsed_ms,
                "timedOut": True,
            }
        if isinstance(decoded, SubprocessOutputExceeded):
            return {
                "output": "",
                "stdout": "",
                "error": {"message": OUTPUT_LIMIT_ERROR, "line": None},
                "ms": decoded.elapsed_ms,
            }
        if isinstance(decoded, WorkerCrashed):
            return {
                "output": "",
                "stdout": "",
                "error": {"message": decoded.message, "line": None},
                "ms": decoded.elapsed_ms,
            }
        if isinstance(decoded, WorkerJsonOk):
            parsed = decoded.data
            output = parsed.get("output")
            stdout = parsed.get("stdout")
            err_res = _validate_child_error(parsed.get("error"))
            if (
                isinstance(output, str)
                and isinstance(stdout, str)
                and isinstance(err_res, ParseOk)
            ):
                if (
                    utf16_len(output) > MAX_OUTPUT_UTF16_UNITS
                    or utf16_len(stdout) > MAX_OUTPUT_UTF16_UNITS
                ):
                    return {
                        "output": "",
                        "stdout": "",
                        "error": {"message": OUTPUT_LIMIT_ERROR, "line": None},
                        "ms": decoded.elapsed_ms,
                    }
                raw_ms = parsed.get("ms")
                ms = (
                    raw_ms
                    if _is_strict_int(raw_ms) and 0 <= raw_ms <= decoded.elapsed_ms + 50
                    else decoded.elapsed_ms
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
            "ms": decoded.elapsed_ms,
        }

    def _eval_reference_input(
        self,
        reference_code: str,
        spec: dict[str, Any],
        raw_input: str,
        validate: bool,
        timeout_sec: float,
    ) -> dict[str, Any] | HttpJsonResponse:
        extra_args = ["--mode", "reference", "--action", "eval", "--timeout", str(timeout_sec)]
        if self._config.lib_dir is not None:
            extra_args.extend(["--lib-dir", str(self._config.lib_dir)])
        outcome = self._run_python_worker(
            "harness.py",
            extra_args,
            {
                "referenceCode": reference_code,
                "spec": spec,
                "input": raw_input,
                "validate": validate,
            },
            timeout_sec=timeout_sec,
            max_stdout_bytes=MAX_IPC_STDOUT_BYTES,
        )
        decoded = self._decode_worker_json(outcome, timeout_sec)
        if isinstance(decoded, SubprocessShuttingDown):
            return _shutdown_response()
        if isinstance(decoded, SubprocessTimedOut):
            return {
                "expected": None,
                "validationError": None,
                "error": _timeout_error(timeout_sec),
                "timedOut": True,
            }
        if isinstance(decoded, SubprocessOutputExceeded):
            return {
                "expected": None,
                "validationError": "size",
                "error": {"message": OUTPUT_LIMIT_ERROR, "line": None},
            }
        if isinstance(decoded, WorkerCrashed):
            return {
                "expected": None,
                "validationError": None,
                "error": {"message": decoded.message, "line": None},
            }
        if isinstance(decoded, WorkerJsonOk):
            parsed = decoded.data
            expected = parsed.get("expected")
            val_err = parsed.get("validationError")
            err_res = _validate_child_error(parsed.get("error"))
            valid_expected = expected is None or isinstance(expected, str)
            valid_val_err = val_err is None or (
                isinstance(val_err, str) and val_err in VALID_VALIDATION_ERRORS
            )
            if valid_expected and valid_val_err and isinstance(err_res, ParseOk):
                if isinstance(expected, str) and utf16_len(expected) > MAX_OUTPUT_UTF16_UNITS:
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

    def handle_reference(self, req: ReferenceRequest) -> HttpJsonResponse:
        request_deadline = time.monotonic() + MAX_REQUEST_BUDGET_SEC
        if isinstance(req, ReferenceInputsRequest):
            results: list[dict[str, Any]] = []
            for raw_input in req.inputs:
                if self._shutdown_event.is_set():
                    return _shutdown_response()
                remaining = request_deadline - time.monotonic()
                if remaining <= 0:
                    results.append(
                        {
                            "expected": None,
                            "validationError": None,
                            "error": _timeout_error(MAX_REQUEST_BUDGET_SEC),
                            "timedOut": True,
                        }
                    )
                    break
                eval_entry = self._eval_reference_input(
                    req.reference_code,
                    req.spec,
                    raw_input,
                    req.validate,
                    min(req.timeout_sec, remaining),
                )
                if isinstance(eval_entry, HttpJsonResponse):
                    return eval_entry
                results.append(eval_entry)
            return HttpJsonResponse(status=HTTPStatus.OK, payload={"results": results})

        if self._shutdown_event.is_set():
            return _shutdown_response()
        gen_timeout = min(max(req.timeout_sec, DEFAULT_GEN_TIMEOUT_SEC), MAX_REQUEST_BUDGET_SEC)
        extra_args = ["--mode", "reference", "--action", "generate", "--timeout", str(gen_timeout)]
        if self._config.lib_dir is not None:
            extra_args.extend(["--lib-dir", str(self._config.lib_dir)])
        gen_res = self._run_python_worker_json(
            "harness.py",
            extra_args,
            {
                "referenceCode": req.reference_code,
                "seed": req.seed,
                "specMode": req.spec["mode"],
            },
            timeout_sec=gen_timeout,
            max_stdout_bytes=MAX_IPC_STDOUT_BYTES,
            op_name="generate_hidden",
        )
        if isinstance(gen_res, HttpJsonResponse):
            return gen_res
        gen_data = gen_res.value
        if gen_data.get("error") is not None or not isinstance(gen_data.get("inputs"), list):
            err_obj = gen_data.get("error")
            msg = (
                err_obj["message"]
                if isinstance(err_obj, dict) and isinstance(err_obj.get("message"), str)
                else "generate_hidden failed"
            )
            return HttpJsonResponse(status=HTTPStatus.UNPROCESSABLE_ENTITY, payload={"error": msg})

        generated_inputs = gen_data["inputs"]
        if len(generated_inputs) > MAX_INPUT_ITEMS:
            return HttpJsonResponse(
                status=HTTPStatus.UNPROCESSABLE_ENTITY,
                payload={
                    "error": f"generate_hidden returned {len(generated_inputs)} inputs, limit is {MAX_INPUT_ITEMS}"
                },
            )
        if not all(isinstance(item, str) for item in generated_inputs):
            return HttpJsonResponse(
                status=HTTPStatus.UNPROCESSABLE_ENTITY,
                payload={"error": "generate_hidden(seed) must return a list of strings"},
            )

        cases: list[dict[str, str]] = []
        for idx, raw_input in enumerate(generated_inputs):
            if self._shutdown_event.is_set():
                return _shutdown_response()
            remaining = request_deadline - time.monotonic()
            if remaining <= 0:
                return HttpJsonResponse(
                    status=HTTPStatus.GATEWAY_TIMEOUT,
                    payload={"error": "reference generation exceeded request time budget"},
                )
            eval_res = self._eval_reference_input(
                req.reference_code,
                req.spec,
                raw_input,
                validate=False,
                timeout_sec=min(req.timeout_sec, remaining),
            )
            if isinstance(eval_res, HttpJsonResponse):
                return eval_res
            if eval_res.get("error") is not None or eval_res.get("expected") is None:
                err_obj = eval_res.get("error")
                detail = (
                    err_obj["message"]
                    if isinstance(err_obj, dict)
                    else "reference evaluation failed"
                )
                return HttpJsonResponse(
                    status=HTTPStatus.UNPROCESSABLE_ENTITY,
                    payload={"error": f"case {idx + 1}: {detail}"},
                )
            cases.append({"input": raw_input, "expected": eval_res["expected"]})
        return HttpJsonResponse(status=HTTPStatus.OK, payload={"cases": cases})

    def handle_check(self, req: CheckRequest) -> HttpJsonResponse:
        extra_args = ["--timeout", str(DEFAULT_CHECK_TIMEOUT_SEC)]
        if self._config.lib_dir is not None:
            extra_args.extend(["--lib-dir", str(self._config.lib_dir)])
        res = self._run_python_worker_json(
            "compare.py",
            extra_args,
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
            timeout_sec=DEFAULT_CHECK_TIMEOUT_SEC,
            max_stdout_bytes=MAX_TOOL_STDOUT_BYTES,
            op_name="check",
        )
        if isinstance(res, HttpJsonResponse):
            return res
        raw_results = res.value.get("results")
        if not isinstance(raw_results, list) or len(raw_results) != len(req.items):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "invalid check response"},
            )
        validated: list[dict[str, Any]] = []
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
                validated.append({"ok": entry["ok"], "error": item_err})
            else:
                validated.append({"ok": entry["ok"]})
        return HttpJsonResponse(status=HTTPStatus.OK, payload={"results": validated})

    def handle_lint(self, req: LintRequest) -> HttpJsonResponse:
        extra_args = ["--select", "E9,F", "--output-format", "json"]
        if req.mode == "call":
            extra_args.extend(["--config", CALL_BUILTINS_CONFIG])
        ruff_res = self._run_ruff("check", extra_args, req.code, "lint")
        if isinstance(ruff_res, HttpJsonResponse):
            return ruff_res
        outcome = ruff_res.value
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
        syntax_res = self._run_syntax_check(req.code)
        if isinstance(syntax_res, HttpJsonResponse):
            return syntax_res
        found.extend(syntax_res.value)
        found.sort(key=lambda diag: (diag["line"], diag["column"]))
        return HttpJsonResponse(status=HTTPStatus.OK, payload={"diagnostics": found})

    def handle_format(self, req: FormatRequest) -> HttpJsonResponse:
        ruff_res = self._run_ruff("format", [], req.code, "format")
        if isinstance(ruff_res, HttpJsonResponse):
            return ruff_res
        outcome = ruff_res.value
        if outcome.returncode == 0:
            formatted = outcome.stdout.decode("utf-8", errors="replace")
            return HttpJsonResponse(
                status=HTTPStatus.OK,
                payload={"code": formatted, "line": None},
            )
        if outcome.returncode != 2:
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": self._process_crash_message(outcome)},
            )
        syntax_res = self._run_syntax_check(req.code)
        if isinstance(syntax_res, HttpJsonResponse):
            return syntax_res
        if syntax_res.value:
            return HttpJsonResponse(
                status=HTTPStatus.OK,
                payload={"code": None, "line": syntax_res.value[0]["line"]},
            )
        stderr_text = outcome.stderr.decode("utf-8", errors="replace")
        if "Failed to parse" in stderr_text:
            return HttpJsonResponse(status=HTTPStatus.OK, payload={"code": None, "line": None})
        return HttpJsonResponse(
            status=HTTPStatus.INTERNAL_SERVER_ERROR,
            payload={"error": self._process_crash_message(outcome)},
        )

    def handle_complete(self, req: CompleteRequest) -> HttpJsonResponse:
        extra_args = ["--timeout", str(DEFAULT_TOOL_TIMEOUT_SEC)]
        if self._config.deps_dir is not None:
            extra_args.extend(["--deps-dir", str(self._config.deps_dir)])
        res = self._run_python_worker_json(
            "complete.py",
            extra_args,
            {
                "code": req.code,
                "line": req.line,
                "column": req.column,
                "mode": req.mode,
            },
            timeout_sec=DEFAULT_TOOL_TIMEOUT_SEC,
            max_stdout_bytes=MAX_TOOL_STDOUT_BYTES,
            op_name="complete",
        )
        if isinstance(res, HttpJsonResponse):
            return res
        raw_names = res.value.get("names")
        if not isinstance(raw_names, list) or not all(isinstance(name, str) for name in raw_names):
            return HttpJsonResponse(
                status=HTTPStatus.INTERNAL_SERVER_ERROR,
                payload={"error": "invalid complete response"},
            )
        return HttpJsonResponse(status=HTTPStatus.OK, payload={"names": raw_names})


POST_ROUTES: dict[str, tuple[Callable[[dict[str, Any]], ParseOk[Any] | ValidationError], str]] = {
    "/run": (_parse_run_request, "handle_run"),
    "/reference": (_parse_reference_request, "handle_reference"),
    "/check": (_parse_check_request, "handle_check"),
    "/lint": (_parse_lint_request, "handle_lint"),
    "/format": (_parse_format_request, "handle_format"),
    "/complete": (_parse_complete_request, "handle_complete"),
}


class RunnerHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = False

    def __init__(self, server_address: tuple[str, int], service: RunnerService) -> None:
        self.runner_service = service
        super().__init__(server_address, RunnerRequestHandler)


class RunnerRequestHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = SOCKET_TIMEOUT_SEC

    def setup(self) -> None:
        super().setup()
        self.close_connection = True

    def log_message(self, format: str, *args: Any) -> None:
        LOGGER.debug(format, *args)

    def send_error(
        self,
        code: int,
        message: str | None = None,
        explain: str | None = None,
    ) -> None:
        self.close_connection = True
        self._send_json(code, {"error": message or HTTPStatus(code).phrase})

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
        if len(stripped_len) > MAX_CONTENT_LENGTH_DIGITS:
            return ValidationError(
                f"request body exceeds {MAX_BODY_BYTES} bytes",
                status=HTTPStatus.REQUEST_ENTITY_TOO_LARGE,
            )
        content_len = int(stripped_len)
        if content_len > MAX_BODY_BYTES:
            return ValidationError(
                f"request body exceeds {MAX_BODY_BYTES} bytes",
                status=HTTPStatus.REQUEST_ENTITY_TOO_LARGE,
            )
        try:
            raw_body = self.rfile.read(content_len)
        except TimeoutError:
            return ValidationError(
                "request body read timed out",
                status=HTTPStatus.REQUEST_TIMEOUT,
            )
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
        if route in POST_ROUTES:
            self._send_json(HTTPStatus.METHOD_NOT_ALLOWED, {"error": "method not allowed"})
            return
        self._send_json(HTTPStatus.NOT_FOUND, {"error": "not found"})

    def do_POST(self) -> None:
        route = self._route_path()
        if route == "/live":
            self._send_json(HTTPStatus.METHOD_NOT_ALLOWED, {"error": "method not allowed"})
            return
        entry = POST_ROUTES.get(route)
        if entry is None:
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "not found"})
            return

        service = self._service()
        if not service.try_acquire_slot():
            self._send_json(HTTPStatus.SERVICE_UNAVAILABLE, {"error": "server busy"})
            return
        try:
            body_res = self._read_json_body()
            if isinstance(body_res, ValidationError):
                self._send_json(body_res.status, {"error": body_res.message})
                return
            parser, handler_name = entry
            parsed = parser(body_res.value)
            if isinstance(parsed, ValidationError):
                self._send_json(parsed.status, {"error": parsed.message})
                return
            handler = getattr(service, handler_name)
            resp: HttpJsonResponse = handler(parsed.value)
            self._send_json(resp.status, resp.payload)
        finally:
            service.release_slot()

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


def _resolve_python_ld_library_path(python_bin: str) -> str | None:
    raw = os.environ.get("LD_LIBRARY_PATH", "")
    if not raw:
        return None
    py_lib = pathlib.Path(python_bin).resolve().parent.parent / "lib"
    if not py_lib.is_dir():
        return None
    resolved_lib = py_lib.resolve()
    for entry in raw.split(":"):
        if not entry:
            continue
        candidate = pathlib.Path(entry)
        if candidate.is_dir() and candidate.resolve() == resolved_lib:
            return str(resolved_lib)
    return None


def _resolve_tmp_root(drop_privs: bool) -> pathlib.Path | None:
    if drop_privs and RUNNER_TMP_ROOT.is_dir():
        return RUNNER_TMP_ROOT
    return None


def build_config(argv: list[str] | None = None) -> RunnerConfig:
    default_port = os.environ.get("PORT", "8080")
    parser = argparse.ArgumentParser(description="redlamp-runner HTTP server.")
    parser.add_argument("--listen", default=f"0.0.0.0:{default_port}")
    args = parser.parse_args(sys.argv[1:] if argv is None else argv)
    host, port = _parse_listen_address(args.listen)
    app_dir = pathlib.Path(__file__).resolve().parent
    drop_privs = os.geteuid() == 0
    return RunnerConfig(
        host=host,
        port=port,
        python_bin=sys.executable,
        ruff_bin=_resolve_ruff_bin(),
        app_dir=app_dir,
        lib_dir=_resolve_lib_dir(app_dir),
        deps_dir=_resolve_deps_dir(),
        drop_privs=drop_privs,
        python_ld_library_path=_resolve_python_ld_library_path(sys.executable),
        tmp_root=_resolve_tmp_root(drop_privs),
    )


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
    config = build_config(argv)
    if config.drop_privs:
        _harden_shared_tmp_dirs()
    service = RunnerService(config)
    server = RunnerHTTPServer((config.host, config.port), service)
    wake_r, wake_w = os.pipe()
    os.set_blocking(wake_w, False)

    def _shutdown_worker() -> None:
        while True:
            try:
                data = os.read(wake_r, 64)
            except InterruptedError:
                continue
            except OSError:
                return
            if not data:
                return
            if b"\x01" in data:
                service.begin_shutdown()
                server.shutdown()
                return

    shutdown_thread = threading.Thread(target=_shutdown_worker, daemon=True)
    shutdown_thread.start()

    def _request_shutdown(_signum: int, _frame: Any) -> None:
        with suppress(OSError):
            os.write(wake_w, b"\x01")

    prev_sigterm = signal.signal(signal.SIGTERM, _request_shutdown)
    prev_sigint = signal.signal(signal.SIGINT, _request_shutdown)

    bound_host, bound_port = server.server_address[:2]
    LOGGER.info(
        "listening on %s:%d (drop_privs=%s)",
        bound_host,
        bound_port,
        config.drop_privs,
    )
    sys.stderr.flush()
    try:
        server.serve_forever(poll_interval=0.2)
    finally:
        signal.signal(signal.SIGTERM, prev_sigterm)
        signal.signal(signal.SIGINT, prev_sigint)
        with suppress(OSError):
            os.close(wake_w)
        shutdown_thread.join(timeout=5.0)
        if not shutdown_thread.is_alive():
            with suppress(OSError):
                os.close(wake_r)
        service.begin_shutdown()
        server.server_close()
        service.finalize_shutdown()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
