"""Shared constants, POSIX resource limits, seccomp filter, and isolated JSON IPC for runner workers."""

from __future__ import annotations

import ctypes
import json
import math
import os
import platform
import resource
import socket
import struct
import sys
from collections.abc import Callable
from contextlib import suppress
from typing import Any

FILE = "<решение>"
PRELUDE = (
    "from typing import *\n"
    "import collections, heapq, math, itertools, functools, bisect, string\n"
)
MAX_OUTPUT_UTF16_UNITS = 1_000_000
MAX_OUTPUT_BYTES = 4 * MAX_OUTPUT_UTF16_UNITS
OUTPUT_LIMIT_ERROR = f"Превышен лимит вывода ({MAX_OUTPUT_UTF16_UNITS} символов)"
RLIMIT_AS_BYTES = 384 << 20
RLIMIT_FSIZE_BYTES = 4 << 20
RLIMIT_NPROC_COUNT = 16

_PR_SET_NO_NEW_PRIVS = 38
_PR_SET_SECCOMP = 22
_SECCOMP_MODE_FILTER = 2
_SECCOMP_RET_ALLOW = 0x7FFF0000
_SECCOMP_RET_ERRNO = 0x00050000
_EPERM = 1
_EACCES = 13
_X32_SYSCALL_BIT = 0x40000000

_BPF_LD = 0x00
_BPF_W = 0x00
_BPF_ABS = 0x20
_BPF_JMP = 0x05
_BPF_JEQ = 0x10
_BPF_JGE = 0x30
_BPF_K = 0x00
_BPF_RET = 0x06

_AF_UNIX = int(socket.AF_UNIX)

# (audit_arch, SYS_socket, SYS_setsid, SYS_setpgid, block_x32)
_LINUX_ARCH_SYSCALLS: dict[str, tuple[int, int, int, int, bool]] = {
    "x86_64": (0xC000003E, 41, 112, 109, True),
    "amd64": (0xC000003E, 41, 112, 109, True),
    "aarch64": (0xC00000B7, 198, 157, 154, False),
    "arm64": (0xC00000B7, 198, 157, 154, False),
}


class _SockFprog(ctypes.Structure):
    _fields_ = [("len", ctypes.c_ushort), ("filter", ctypes.c_void_p)]


def utf16_len(text: str) -> int:
    """Return the length of text measured in UTF-16 code units."""
    return len(text.encode("utf-16-le")) // 2


def _set_rlimit(limit_kind: int, limit_value: int) -> None:
    _soft, hard = resource.getrlimit(limit_kind)
    target = limit_value if hard == resource.RLIM_INFINITY else min(limit_value, hard)
    resource.setrlimit(limit_kind, (target, target))


def apply_rlimits(timeout_sec: float, *, nofile: int = 32) -> None:
    """Apply POSIX resource limits before running untrusted or helper code."""
    cpu_sec = max(1, math.ceil(timeout_sec) + 1)
    _set_rlimit(resource.RLIMIT_CPU, cpu_sec)
    _set_rlimit(resource.RLIMIT_FSIZE, RLIMIT_FSIZE_BYTES)
    _set_rlimit(resource.RLIMIT_NOFILE, nofile)
    if sys.platform == "linux":
        _set_rlimit(resource.RLIMIT_AS, RLIMIT_AS_BYTES)
        _set_rlimit(resource.RLIMIT_NPROC, RLIMIT_NPROC_COUNT)


def _build_seccomp_program(arch: str) -> list[tuple[int, int, int, int]]:
    spec = _LINUX_ARCH_SYSCALLS.get(arch.lower())
    if spec is None:
        raise RuntimeError(f"unsupported Linux architecture for seccomp: {arch}")
    audit_arch, nr_socket, nr_setsid, nr_setpgid, block_x32 = spec

    # struct seccomp_data layout: nr at byte 0, arch at byte 4, args[0] at byte 16.
    # Reject foreign audit architectures, x32 syscalls on x86_64, setsid, and setpgid with EPERM.
    # For SYS_socket, allow only AF_UNIX and reject all other address families with EACCES.
    if block_x32:
        return [
            (_BPF_LD | _BPF_W | _BPF_ABS, 0, 0, 4),                # 0: load arch
            (_BPF_JMP | _BPF_JEQ | _BPF_K, 0, 8, audit_arch),      # 1: foreign -> 10 (EPERM)
            (_BPF_LD | _BPF_W | _BPF_ABS, 0, 0, 0),                # 2: load nr
            (_BPF_JMP | _BPF_JGE | _BPF_K, 6, 0, _X32_SYSCALL_BIT),  # 3: x32 -> 10 (EPERM)
            (_BPF_JMP | _BPF_JEQ | _BPF_K, 5, 0, nr_setsid),       # 4: setsid -> 10 (EPERM)
            (_BPF_JMP | _BPF_JEQ | _BPF_K, 4, 0, nr_setpgid),      # 5: setpgid -> 10 (EPERM)
            (_BPF_JMP | _BPF_JEQ | _BPF_K, 0, 2, nr_socket),       # 6: non-socket -> 9 (ALLOW)
            (_BPF_LD | _BPF_W | _BPF_ABS, 0, 0, 16),               # 7: load socket domain
            (_BPF_JMP | _BPF_JEQ | _BPF_K, 0, 2, _AF_UNIX),        # 8: AF_UNIX -> 9, else -> 11
            (_BPF_RET | _BPF_K, 0, 0, _SECCOMP_RET_ALLOW),         # 9: ALLOW
            (_BPF_RET | _BPF_K, 0, 0, _SECCOMP_RET_ERRNO | _EPERM),   # 10: EPERM
            (_BPF_RET | _BPF_K, 0, 0, _SECCOMP_RET_ERRNO | _EACCES),  # 11: EACCES
        ]

    return [
        (_BPF_LD | _BPF_W | _BPF_ABS, 0, 0, 4),                # 0: load arch
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 0, 7, audit_arch),      # 1: foreign -> 9 (EPERM)
        (_BPF_LD | _BPF_W | _BPF_ABS, 0, 0, 0),                # 2: load nr
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 5, 0, nr_setsid),       # 3: setsid -> 9 (EPERM)
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 4, 0, nr_setpgid),      # 4: setpgid -> 9 (EPERM)
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 0, 2, nr_socket),       # 5: non-socket -> 8 (ALLOW)
        (_BPF_LD | _BPF_W | _BPF_ABS, 0, 0, 16),               # 6: load socket domain
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 0, 2, _AF_UNIX),        # 7: AF_UNIX -> 8, else -> 10
        (_BPF_RET | _BPF_K, 0, 0, _SECCOMP_RET_ALLOW),         # 8: ALLOW
        (_BPF_RET | _BPF_K, 0, 0, _SECCOMP_RET_ERRNO | _EPERM),   # 9: EPERM
        (_BPF_RET | _BPF_K, 0, 0, _SECCOMP_RET_ERRNO | _EACCES),  # 10: EACCES
    ]


def install_seccomp_sandbox() -> None:
    """Block non-AF_UNIX sockets, x32 ABI, and session/pgid escape via Linux seccomp-BPF."""
    if sys.platform != "linux":
        return
    prog = _build_seccomp_program(platform.machine())
    raw_prog = b"".join(struct.pack("HBBI", *ins) for ins in prog)
    buf = ctypes.create_string_buffer(raw_prog)
    fprog = _SockFprog(len(prog), ctypes.addressof(buf))

    libc = ctypes.CDLL(None, use_errno=True)
    if libc.prctl(_PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0) != 0:
        err = ctypes.get_errno()
        raise OSError(err, f"prctl(PR_SET_NO_NEW_PRIVS) failed: {os.strerror(err)}")
    if libc.prctl(_PR_SET_SECCOMP, _SECCOMP_MODE_FILTER, ctypes.byref(fprog)) != 0:
        err = ctypes.get_errno()
        raise OSError(err, f"prctl(PR_SET_SECCOMP) failed: {os.strerror(err)}")


def run_isolated_json(handler: Callable[[dict[str, Any]], dict[str, Any]]) -> int:
    """Read a JSON request from stdin and write the JSON response to an isolated fd."""
    raw_payload = sys.stdin.buffer.read()
    payload: dict[str, Any] = json.loads(raw_payload.decode("utf-8"))

    # Reserve a dedicated descriptor for the JSON envelope so user writes to fd 1 stay isolated.
    result_fd = os.dup(1)
    devnull_fd = os.open(os.devnull, os.O_WRONLY)
    os.dup2(devnull_fd, 1)
    os.close(devnull_fd)

    try:
        response = handler(payload)
        encoded = json.dumps(response, ensure_ascii=False).encode("utf-8")
        with os.fdopen(result_fd, "wb") as out_stream:
            out_stream.write(encoded)
            out_stream.flush()
    except BaseException:
        with suppress(OSError):
            os.close(result_fd)
        raise
    return 0
