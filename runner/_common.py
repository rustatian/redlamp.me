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

_BPF_LD = 0x00
_BPF_W = 0x00
_BPF_ABS = 0x20
_BPF_JMP = 0x05
_BPF_JEQ = 0x10
_BPF_K = 0x00
_BPF_RET = 0x06

_AF_INET = int(socket.AF_INET)
_AF_INET6 = int(socket.AF_INET6)
_AF_NETLINK = 16
_AF_PACKET = 17

# (audit_arch, SYS_socket, SYS_setsid, SYS_setpgid)
_LINUX_ARCH_SYSCALLS: dict[str, tuple[int, int, int, int]] = {
    "x86_64": (0xC000003E, 41, 112, 109),
    "amd64": (0xC000003E, 41, 112, 109),
    "aarch64": (0xC00000B7, 198, 157, 154),
    "arm64": (0xC00000B7, 198, 157, 154),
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


def install_seccomp_sandbox() -> None:
    """Block IPv4/IPv6/raw sockets and session/pgid escape via Linux seccomp-BPF."""
    if sys.platform != "linux":
        return
    arch = platform.machine().lower()
    spec = _LINUX_ARCH_SYSCALLS.get(arch)
    if spec is None:
        raise RuntimeError(f"unsupported Linux architecture for seccomp: {arch}")
    audit_arch, nr_socket, nr_setsid, nr_setpgid = spec

    # struct seccomp_data layout: nr at byte 0, arch at byte 4, args[0] at byte 16.
    # Reject foreign audit architectures, deny setsid/setpgid with EPERM,
    # and deny AF_INET, AF_INET6, AF_NETLINK, and AF_PACKET sockets with EACCES.
    prog = [
        (_BPF_LD | _BPF_W | _BPF_ABS, 0, 0, 4),          # 0: load arch
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 0, 10, audit_arch),  # 1: foreign arch -> 12 (EPERM)
        (_BPF_LD | _BPF_W | _BPF_ABS, 0, 0, 0),          # 2: load syscall nr
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 8, 0, nr_setsid), # 3: setsid -> 12 (EPERM)
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 7, 0, nr_setpgid),  # 4: setpgid -> 12 (EPERM)
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 0, 5, nr_socket), # 5: not socket -> 11 (ALLOW)
        (_BPF_LD | _BPF_W | _BPF_ABS, 0, 0, 16),         # 6: load socket domain (args[0])
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 5, 0, _AF_INET),  # 7: AF_INET -> 13 (EACCES)
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 4, 0, _AF_INET6), # 8: AF_INET6 -> 13 (EACCES)
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 3, 0, _AF_NETLINK),  # 9: AF_NETLINK -> 13 (EACCES)
        (_BPF_JMP | _BPF_JEQ | _BPF_K, 2, 0, _AF_PACKET),  # 10: AF_PACKET -> 13 (EACCES)
        (_BPF_RET | _BPF_K, 0, 0, _SECCOMP_RET_ALLOW),   # 11: ALLOW
        (_BPF_RET | _BPF_K, 0, 0, _SECCOMP_RET_ERRNO | _EPERM),   # 12: EPERM
        (_BPF_RET | _BPF_K, 0, 0, _SECCOMP_RET_ERRNO | _EACCES),  # 13: EACCES
    ]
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
