"""Comprehensive table-driven tests for redlamp-runner endpoints and Linux sandbox controls."""

from __future__ import annotations

import dataclasses
import errno
import http.client
import importlib.util
import json
import os
import pathlib
import platform
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from typing import Any
from unittest import mock

REQUIRE_PY314 = os.environ.get("RUNNER_REQUIRE_PY314") == "1"
REQUIRE_SANDBOX = os.environ.get("RUNNER_REQUIRE_SANDBOX") == "1"
IS_LINUX_ROOT = sys.platform == "linux" and os.geteuid() == 0


def _locate_paths() -> tuple[pathlib.Path, pathlib.Path, pathlib.Path, pathlib.Path]:
    app_server = pathlib.Path("/app/server.py")
    if app_server.is_file():
        return (
            app_server,
            pathlib.Path("/app"),
            pathlib.Path("/tests/answers.cases.json"),
            pathlib.Path("/tests/problems"),
        )
    repo_root = pathlib.Path(__file__).resolve().parent.parent
    return (
        repo_root / "runner" / "server.py",
        repo_root / "content" / "_lib",
        repo_root / "runner" / "answers.cases.json",
        repo_root / "content" / "problems",
    )


SERVER_PATH, LIB_DIR, CASES_PATH, PROBLEMS_DIR = _locate_paths()
APP_DIR = SERVER_PATH.parent


def _jedi_available() -> bool:
    if pathlib.Path("/opt/runner-deps/jedi").is_dir():
        return True
    deps_dir = os.environ.get("RUNNER_DEPS_DIR")
    if deps_dir and (pathlib.Path(deps_dir) / "jedi").is_dir():
        return True
    return importlib.util.find_spec("jedi") is not None


def _load_module_from_path(name: str, file_path: pathlib.Path) -> Any:
    spec = importlib.util.spec_from_file_location(name, file_path)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    try:
        spec.loader.exec_module(module)
    finally:
        sys.modules.pop(name, None)
    return module


def _extract_bound_port(log_text: str) -> int | None:
    marker = "listening on 127.0.0.1:"
    idx = log_text.find(marker)
    if idx < 0:
        return None
    rest = log_text[idx + len(marker) :]
    if " " not in rest and "\n" not in rest:
        return None
    port_part = rest.split(" ", 1)[0].split("\n", 1)[0].strip()
    if port_part.isdigit():
        return int(port_part)
    return None


class RunnerServerTest(unittest.TestCase):
    proc: subprocess.Popen[bytes]
    stderr_file: Any
    port: int

    @classmethod
    def setUpClass(cls) -> None:
        if REQUIRE_PY314 and sys.version_info[:2] != (3, 14):
            raise AssertionError(f"expected Python 3.14, got {sys.version}")
        if REQUIRE_SANDBOX and not IS_LINUX_ROOT:
            raise AssertionError("RUNNER_REQUIRE_SANDBOX=1 requires Linux root container")

        cls.stderr_file = cls.enterClassContext(tempfile.TemporaryFile())
        cls.proc = subprocess.Popen(
            [
                sys.executable,
                "-I",
                "-B",
                str(SERVER_PATH),
                "--listen",
                "127.0.0.1:0",
            ],
            stdout=subprocess.DEVNULL,
            stderr=cls.stderr_file,
        )
        cls.port = 0
        deadline = time.monotonic() + 10.0
        while time.monotonic() < deadline:
            if cls.proc.poll() is not None:
                err = os.pread(cls.stderr_file.fileno(), 65536, 0).decode(errors="replace")
                raise RuntimeError(f"runner exited early ({cls.proc.returncode}): {err}")
            if cls.port == 0:
                log_text = os.pread(cls.stderr_file.fileno(), 65536, 0).decode(errors="replace")
                bound = _extract_bound_port(log_text)
                if bound is not None and bound > 0:
                    cls.port = bound
            if cls.port > 0:
                try:
                    status, body = cls._raw_request("GET", "/live", None)
                    if status == 200 and body == b"ok":
                        return
                except OSError:
                    pass
            time.sleep(0.02)
        cls.tearDownClass()
        raise RuntimeError("runner did not become ready on /live within 10s")

    @classmethod
    def tearDownClass(cls) -> None:
        if cls.proc.poll() is None:
            cls.proc.terminate()
            try:
                cls.proc.wait(timeout=5.0)
            except subprocess.TimeoutExpired:
                cls.proc.kill()
                cls.proc.wait()

    @classmethod
    def _raw_request(
        cls,
        method: str,
        path: str,
        body: bytes | None,
        headers: dict[str, str] | None = None,
    ) -> tuple[int, bytes]:
        conn = http.client.HTTPConnection("127.0.0.1", cls.port, timeout=30.0)
        try:
            req_headers = dict(headers or {})
            if body is not None and "Content-Length" not in req_headers:
                req_headers["Content-Length"] = str(len(body))
            conn.request(method, path, body=body, headers=req_headers)
            resp = conn.getresponse()
            return resp.status, resp.read()
        finally:
            conn.close()

    def _raw_http_bytes(self, raw_request: bytes) -> tuple[int, dict[str, Any]]:
        with socket.create_connection(("127.0.0.1", self.port), timeout=10.0) as sock:
            sock.sendall(raw_request)
            sock.shutdown(socket.SHUT_WR)
            chunks: list[bytes] = []
            while True:
                data = sock.recv(4096)
                if not data:
                    break
                chunks.append(data)
        response = b"".join(chunks)
        header_bytes, _, body_bytes = response.partition(b"\r\n\r\n")
        status_line = header_bytes.split(b"\r\n", 1)[0].decode("ascii")
        status_code = int(status_line.split(" ", 2)[1])
        return status_code, json.loads(body_bytes.decode("utf-8"))

    def _post_json(self, path: str, payload: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        encoded = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        status, raw = self._raw_request(
            "POST",
            path,
            encoded,
            headers={"Content-Type": "application/json"},
        )
        return status, json.loads(raw.decode("utf-8"))

    def test_live_and_http_error_codes(self) -> None:
        status, body = self._raw_request("GET", "/live", None)
        self.assertEqual(status, 200)
        self.assertEqual(body, b"ok")

        cases = [
            ("GET unknown route", "GET", "/missing", None, 404),
            ("POST unknown route", "POST", "/missing", b"{}", 404),
            ("GET POST-only route", "GET", "/run", None, 405),
            ("POST GET-only route", "POST", "/live", b"{}", 405),
            ("DELETE route", "DELETE", "/live", None, 405),
            ("invalid JSON", "POST", "/format", b"{not-json", 400),
            ("oversized int JSON", "POST", "/run", b'{"a":' + b"9" * 5000 + b"}", 400),
            ("deeply nested JSON", "POST", "/run", b"[" * 150_000 + b"]" * 150_000, 400),
            ("lone surrogate JSON", "POST", "/format", b'{"code": "\\ud800"}', 400),
            ("non-object JSON", "POST", "/format", b"[1, 2]", 400),
            ("missing field", "POST", "/lint", b'{"code": "x = 1"}', 400),
            ("bad mode", "POST", "/lint", b'{"code": "x = 1", "mode": "other"}', 400),
            ("boolean timeout", "POST", "/run", b'{"code":"","spec":{"mode":"stdio"},"inputs":[""],"timeoutSec":true}', 400),
            ("boolean line", "POST", "/complete", b'{"code":"","line":true,"column":0}', 400),
            ("zero line", "POST", "/complete", b'{"code":"","line":0,"column":0}', 400),
            ("negative column", "POST", "/complete", b'{"code":"","line":1,"column":-1}', 400),
        ]
        for name, method, path, req_body, want_status in cases:
            with self.subTest(name):
                got_status, raw = self._raw_request(method, path, req_body)
                self.assertEqual(got_status, want_status)
                data = json.loads(raw.decode("utf-8"))
                self.assertIsInstance(data.get("error"), str)

    def test_malformed_content_length_and_413(self) -> None:
        cases = [
            (
                "missing Content-Length on POST",
                b"POST /format HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n",
                400,
            ),
            (
                "non-numeric Content-Length",
                b"POST /format HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Length: abc\r\n\r\n",
                400,
            ),
            (
                "negative Content-Length",
                b"POST /format HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Length: -1\r\n\r\n",
                400,
            ),
            (
                "truncated request body",
                b"POST /format HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Length: 50\r\n\r\n{\"code\":",
                400,
            ),
            (
                "Content-Length above 2 MiB",
                f"POST /format HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Length: {2 * 1024 * 1024 + 10}\r\n\r\n".encode(),
                413,
            ),
            (
                "Content-Length with 5000 digits",
                b"POST /format HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Length: " + (b"9" * 5000) + b"\r\n\r\n",
                413,
            ),
            (
                "unimplemented method closes cleanly with JSON error",
                b"OPTIONS /live HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n",
                501,
            ),
        ]
        for name, raw_req, want_status in cases:
            with self.subTest(name):
                status, data = self._raw_http_bytes(raw_req)
                self.assertEqual(status, want_status)
                self.assertIsInstance(data.get("error"), str)

    def test_run_call_and_stdio_modes(self) -> None:
        cases: list[dict[str, Any]] = [
            {
                "name": "call return mode with prelude List and print",
                "code": (
                    "class Solution:\n"
                    "    def twoSum(self, nums: List[int], target: int) -> List[int]:\n"
                    "        print('dbg', target)\n"
                    "        return [0, 1]\n"
                ),
                "spec": {"mode": "call", "method": "twoSum"},
                "inputs": ["[[2, 7, 11, 15], 9]"],
                "want_output": "[0, 1]",
                "want_stdout": "dbg 9\n",
                "want_err": None,
            },
            {
                "name": "call arg0 mode checks first argument in place",
                "code": (
                    "class Solution:\n"
                    "    def moveZeroes(self, nums: List[int]) -> None:\n"
                    "        nums.sort(key=lambda x: x == 0)\n"
                ),
                "spec": {"mode": "call", "method": "moveZeroes", "check": "arg0"},
                "inputs": ["[[0, 1, 0, 3, 12]]"],
                "want_output": "[1, 3, 12, 0, 0]",
                "want_stdout": "",
                "want_err": None,
            },
            {
                "name": "call prefix mode slices arg0",
                "code": (
                    "class Solution:\n"
                    "    def removeDuplicates(self, nums: List[int]) -> int:\n"
                    "        uniq = sorted(set(nums))\n"
                    "        nums[:len(uniq)] = uniq\n"
                    "        return len(uniq)\n"
                ),
                "spec": {"mode": "call", "method": "removeDuplicates", "check": "prefix"},
                "inputs": ["[[1, 1, 2]]"],
                "want_output": "[1, 2]",
                "want_stdout": "",
                "want_err": None,
            },
            {
                "name": "call prefix invalid return raises ValueError",
                "code": (
                    "class Solution:\n"
                    "    def removeDuplicates(self, nums: List[int]) -> int:\n"
                    "        return -1\n"
                ),
                "spec": {"mode": "call", "method": "removeDuplicates", "check": "prefix"},
                "inputs": ["[[1, 1, 2]]"],
                "want_output": "",
                "want_stdout": "",
                "want_err": "ValueError: метод должен вернуть длину от 0 до 3, а вернул -1",
            },
            {
                "name": "stdio reads sys.stdin.buffer",
                "code": "import sys\na, b = map(int, sys.stdin.buffer.read().split())\nprint(a + b)\n",
                "spec": {"mode": "stdio"},
                "inputs": ["2 3\n"],
                "want_output": "5\n",
                "want_stdout": "",
                "want_err": None,
            },
            {
                "name": "stdio has no prelude globals",
                "code": "print(math.floor(1.5))\n",
                "spec": {"mode": "stdio"},
                "inputs": [""],
                "want_output": "",
                "want_stdout": "",
                "want_err": "NameError: name 'math' is not defined",
            },
            {
                "name": "stdio SystemExit(0) exits cleanly",
                "code": "import sys\nprint('ok')\nsys.exit(0)\n",
                "spec": {"mode": "stdio"},
                "inputs": [""],
                "want_output": "ok\n",
                "want_stdout": "",
                "want_err": None,
            },
            {
                "name": "stdio SystemExit(None) exits cleanly",
                "code": "import sys\nprint('ok')\nsys.exit()\n",
                "spec": {"mode": "stdio"},
                "inputs": [""],
                "want_output": "ok\n",
                "want_stdout": "",
                "want_err": None,
            },
            {
                "name": "stdio SystemExit(1) reports error",
                "code": "import sys\nprint('partial')\nsys.exit(1)\n",
                "spec": {"mode": "stdio"},
                "inputs": [""],
                "want_output": "partial\n",
                "want_stdout": "",
                "want_err": "SystemExit: 1",
            },
            {
                "name": "raw fd 1 writes stay isolated from JSON protocol",
                "code": "import os\nos.write(1, b'corrupt-json')\nprint('clean')\n",
                "spec": {"mode": "stdio"},
                "inputs": [""],
                "want_output": "clean\n",
                "want_stdout": "",
                "want_err": None,
            },
        ]
        for case in cases:
            with self.subTest(case["name"]):
                status, data = self._post_json(
                    "/run",
                    {
                        "code": case["code"],
                        "spec": case["spec"],
                        "inputs": case["inputs"],
                    },
                )
                self.assertEqual(status, 200)
                results = data["results"]
                self.assertEqual(len(results), 1)
                row = results[0]
                self.assertEqual(row["output"], case["want_output"])
                self.assertEqual(row["stdout"], case["want_stdout"])
                if case["want_err"] is None:
                    self.assertIsNone(row["error"])
                else:
                    self.assertIsNotNone(row["error"])
                    self.assertTrue(
                        row["error"]["message"].startswith(case["want_err"]),
                        f"expected error starting with {case['want_err']!r}, got {row['error']['message']!r}",
                    )
                self.assertIsInstance(row["ms"], int)

    def test_run_stop_on_error_and_output_cap(self) -> None:
        status, data = self._post_json(
            "/run",
            {
                "code": "n = int(input())\nif n == 2:\n    raise ValueError('boom')\nprint(n)\n",
                "spec": {"mode": "stdio"},
                "inputs": ["1\n", "2\n", "3\n"],
                "stopOnError": True,
            },
        )
        self.assertEqual(status, 200)
        results = data["results"]
        self.assertEqual(len(results), 2)
        self.assertEqual(results[0]["output"], "1\n")
        self.assertIsNone(results[0]["error"])
        self.assertEqual(results[1]["error"]["message"], "ValueError: boom")
        self.assertEqual(results[1]["error"]["line"], 3)

        status, data = self._post_json(
            "/run",
            {
                "code": "print('a' * 1_000_005)\n",
                "spec": {"mode": "stdio"},
                "inputs": [""],
            },
        )
        self.assertEqual(status, 200)
        row = data["results"][0]
        self.assertEqual(row["output"], "")
        self.assertIsNotNone(row["error"])
        self.assertIn("1000000", row["error"]["message"])

    def test_run_rejects_forged_ipc_envelopes(self) -> None:
        # 1. Forged non-string types must return exact invalid-response error.
        forged_type_code = (
            "import os\n"
            "payload = b'{\"output\": {\"forged\": true}, \"stdout\": 123, \"error\": \"bad\", \"ms\": -999}'\n"
            "for fd in range(3, 10):\n"
            "    try:\n"
            "        os.write(fd, payload)\n"
            "        break\n"
            "    except OSError:\n"
            "        pass\n"
            "os._exit(0)\n"
        )
        status, data = self._post_json(
            "/run",
            {"code": forged_type_code, "spec": {"mode": "stdio"}, "inputs": [""]},
        )
        self.assertEqual(status, 200)
        row = data["results"][0]
        self.assertEqual(row["output"], "")
        self.assertEqual(row["stdout"], "")
        self.assertEqual(row["error"], {"message": "Некорректный ответ процесса", "line": None})
        self.assertGreaterEqual(row["ms"], 0)

        # 2. Valid string fields with forged ms values must be clamped to elapsed_ms.
        for label, bad_ms in (("negative", -999), ("boolean", True), ("huge", 999_999)):
            with self.subTest(f"forged ms {label}"):
                forged_ms_code = (
                    "import json, os\n"
                    f"payload = json.dumps({{'output': 'ok', 'stdout': '', 'error': None, 'ms': {bad_ms!r}}}).encode()\n"
                    "for fd in range(3, 10):\n"
                    "    try:\n"
                    "        os.write(fd, payload)\n"
                    "        break\n"
                    "    except OSError:\n"
                    "        pass\n"
                    "os._exit(0)\n"
                )
                status, data = self._post_json(
                    "/run",
                    {"code": forged_ms_code, "spec": {"mode": "stdio"}, "inputs": [""]},
                )
                self.assertEqual(status, 200)
                row = data["results"][0]
                self.assertEqual(row["output"], "ok")
                self.assertIsNone(row["error"])
                self.assertIs(type(row["ms"]), int)
                self.assertGreaterEqual(row["ms"], 0)
                self.assertLess(row["ms"], 10_000)

        # 3. Direct 1.5M-char payload to result_fd must trigger output size cap.
        forged_oversized_code = (
            "import json, os\n"
            "payload = json.dumps({'output': 'A' * 1_500_000, 'stdout': '', 'error': None, 'ms': 0}).encode()\n"
            "for fd in range(3, 10):\n"
            "    try:\n"
            "        os.write(fd, payload)\n"
            "        break\n"
            "    except OSError:\n"
            "        pass\n"
            "os._exit(0)\n"
        )
        status, data = self._post_json(
            "/run",
            {"code": forged_oversized_code, "spec": {"mode": "stdio"}, "inputs": [""]},
        )
        self.assertEqual(status, 200)
        row = data["results"][0]
        self.assertEqual(row["output"], "")
        self.assertIsNotNone(row["error"])
        self.assertIn("1000000", row["error"]["message"])

        # 4. Oversized integer literals (>4300 digits) and deeply nested JSON on result_fd
        # trigger real ValueError and RecursionError in Python 3.14 json.loads and must return
        # a structured malformed-response error rather than crashing the handler.
        for label, payload_expr in (
            ("oversized int", 'b\'{"a":\' + b"9" * 5000 + b"}"'),
            ("deep nesting", 'b"[" * 150_000 + b"]" * 150_000'),
            ("lone surrogate", 'b\'{"output": "\\\\ud800", "stdout": "", "error": null, "ms": 0}\''),
        ):
            with self.subTest(f"forged json {label}"):
                forged_json_code = (
                    "import os\n"
                    f"payload = {payload_expr}\n"
                    "for fd in range(3, 10):\n"
                    "    try:\n"
                    "        view = memoryview(payload)\n"
                    "        while view:\n"
                    "            view = view[os.write(fd, view):]\n"
                    "        break\n"
                    "    except OSError:\n"
                    "        pass\n"
                    "os._exit(0)\n"
                )
                status, data = self._post_json(
                    "/run",
                    {"code": forged_json_code, "spec": {"mode": "stdio"}, "inputs": [""]},
                )
                self.assertEqual(status, 200)
                row = data["results"][0]
                self.assertEqual(row["output"], "")
                self.assertEqual(row["error"], {"message": "Некорректный ответ процесса", "line": None})

    def test_run_timeout_kills_process_group(self) -> None:
        # Place pid_file inside a dedicated directory writable by nobody when root.
        pid_dir = pathlib.Path(tempfile.mkdtemp(prefix="runner-pgid-dir-"))
        os.chmod(pid_dir, 0o777)
        pid_file = pid_dir / "child.pid"
        try:
            code = (
                "import os, time\n"
                "pid = os.fork()\n"
                "if pid == 0:\n"
                "    time.sleep(30)\n"
                "    os._exit(0)\n"
                f"with open({str(pid_file)!r}, 'w') as fh:\n"
                "    fh.write(str(pid))\n"
                "    fh.flush()\n"
                "while True:\n"
                "    time.sleep(0.1)\n"
            )
            start = time.monotonic()
            status, data = self._post_json(
                "/run",
                {
                    "code": code,
                    "spec": {"mode": "stdio"},
                    "inputs": [""],
                    "timeoutSec": 1.5,
                },
            )
            elapsed = time.monotonic() - start
            self.assertEqual(status, 200)
            self.assertLess(elapsed, 4.5)
            row = data["results"][0]
            self.assertTrue(row.get("timedOut"))
            self.assertIsNotNone(row["error"])

            raw_pid = pid_file.read_text(encoding="utf-8").strip()
            self.assertTrue(raw_pid.isdigit(), f"expected child pid, got {raw_pid!r}")
            child_pid = int(raw_pid)
            deadline = time.monotonic() + 2.0
            alive = True
            while time.monotonic() < deadline:
                try:
                    os.kill(child_pid, 0)
                except ProcessLookupError:
                    alive = False
                    break
                time.sleep(0.05)
            self.assertFalse(alive, f"grandchild pid {child_pid} survived process group SIGKILL")
        finally:
            shutil.rmtree(pid_dir, ignore_errors=True)

    def test_run_isolates_app_modules_from_sys_path(self) -> None:
        for mod_name in ("server", "constraints", "gen", "_common", "_runner_common_private"):
            with self.subTest(mod_name):
                status, data = self._post_json(
                    "/run",
                    {
                        "code": f"import {mod_name}\n",
                        "spec": {"mode": "stdio"},
                        "inputs": [""],
                    },
                )
                self.assertEqual(status, 200)
                err = data["results"][0]["error"]
                self.assertIsNotNone(err)
                self.assertIn("ModuleNotFoundError", err["message"])

    def test_file_write_bomb_blocked_by_rlimit_fsize(self) -> None:
        code = (
            "with open('big.bin', 'wb') as fh:\n"
            "    for i in range(1, 10):\n"
            "        fh.write(b'x' * (1024 * 1024))\n"
            "        fh.flush()\n"
            "        print(i, flush=True)\n"
        )
        status, data = self._post_json(
            "/run",
            {
                "code": code,
                "spec": {"mode": "stdio"},
                "inputs": [""],
            },
        )
        self.assertEqual(status, 200)
        row = data["results"][0]
        err = row["error"]
        self.assertIsNotNone(err)
        self.assertTrue(
            "File too large" in err["message"]
            or f"сигналом {int(signal.SIGXFSZ)}" in err["message"],
            f"expected RLIMIT_FSIZE error, got {err}",
        )
        written_lines = [line for line in row["output"].splitlines() if line.strip().isdigit()]
        self.assertTrue(
            1 <= len(written_lines) <= 4,
            f"expected 1..4 MiB written before RLIMIT_FSIZE, got output={row['output']!r}",
        )

    def test_temp_dir_cleanup_handles_0000_dir_and_symlinks(self) -> None:
        # User code creating a 0o000 subdir, external dir symlink, and 0o000 cwd must clean up safely.
        outside_dir = pathlib.Path(tempfile.mkdtemp(prefix="runner-symlink-dir-"))
        os.chmod(outside_dir, 0o755)
        try:
            code = (
                "import os\n"
                "print(os.getcwd())\n"
                "os.mkdir('locked')\n"
                "with open('locked/f', 'w') as fh:\n"
                "    fh.write('x')\n"
                f"os.symlink({str(outside_dir)!r}, 'locked/ext_dir')\n"
                "os.chmod('locked', 0o000)\n"
                "os.chmod('.', 0o000)\n"
            )
            status, data = self._post_json(
                "/run",
                {"code": code, "spec": {"mode": "stdio"}, "inputs": [""]},
            )
            self.assertEqual(status, 200)
            self.assertIsNone(data["results"][0]["error"])
            run_cwd = data["results"][0]["output"].strip()
            self.assertTrue(run_cwd)
            self.assertFalse(pathlib.Path(run_cwd).exists(), f"temp dir leaked: {run_cwd}")
            self.assertEqual(os.stat(outside_dir).st_mode & 0o777, 0o755)
        finally:
            shutil.rmtree(outside_dir, ignore_errors=True)

    @unittest.skipUnless(IS_LINUX_ROOT or REQUIRE_SANDBOX, "Linux root container sandbox check")
    def test_linux_root_sandbox_controls(self) -> None:
        # 1. Child runs as nobody (65534:65534).
        status, data = self._post_json(
            "/run",
            {
                "code": "import os\nprint(os.getuid(), os.getgid())\n",
                "spec": {"mode": "stdio"},
                "inputs": [""],
            },
        )
        self.assertEqual(status, 200)
        self.assertIsNone(data["results"][0]["error"])
        self.assertEqual(data["results"][0]["output"].strip(), "65534 65534")

        # 2. /app/server.py (chmod 0500) cannot be read by nobody.
        status, data = self._post_json(
            "/run",
            {
                "code": "open('/app/server.py').read()\n",
                "spec": {"mode": "stdio"},
                "inputs": [""],
            },
        )
        self.assertEqual(status, 200)
        err = data["results"][0]["error"]
        self.assertIsNotNone(err)
        self.assertIn("PermissionError", err["message"])

        # 3. /tmp, /var/tmp, and /dev/shm are non-world-writable (0755) so nobody cannot persist files.
        for shared_path in ("/tmp/runner_escape.txt", "/var/tmp/runner_escape.txt", "/dev/shm/runner_escape.txt"):
            with self.subTest(f"non-writable {shared_path}"):
                self.assertTrue(pathlib.Path(shared_path).parent.is_dir())
                status, data = self._post_json(
                    "/run",
                    {
                        "code": f"open({shared_path!r}, 'w').write('x')\n",
                        "spec": {"mode": "stdio"},
                        "inputs": [""],
                    },
                )
                self.assertEqual(status, 200)
                err = data["results"][0]["error"]
                self.assertIsNotNone(err)
                self.assertIn("PermissionError", err["message"])

        # 4. Seccomp blocks both os.setsid() and os.setpgid(0, 0) in forked children.
        setsid_code = (
            "import os\n"
            "r, w = os.pipe()\n"
            "pid = os.fork()\n"
            "if pid == 0:\n"
            "    res = []\n"
            "    try:\n"
            "        os.setsid()\n"
            "        res.append('ALLOWED')\n"
            "    except PermissionError:\n"
            "        res.append('BLOCKED')\n"
            "    try:\n"
            "        os.setpgid(0, 0)\n"
            "        res.append('ALLOWED')\n"
            "    except PermissionError:\n"
            "        res.append('BLOCKED')\n"
            "    os.write(w, ' '.join(res).encode())\n"
            "    os._exit(0)\n"
            "os.close(w)\n"
            "os.waitpid(pid, 0)\n"
            "print(os.read(r, 64).decode())\n"
        )
        status, data = self._post_json(
            "/run",
            {"code": setsid_code, "spec": {"mode": "stdio"}, "inputs": [""]},
        )
        self.assertEqual(status, 200)
        self.assertIsNone(data["results"][0]["error"])
        self.assertEqual(data["results"][0]["output"].strip(), "BLOCKED BLOCKED")

        # 5. Seccomp blocks non-AF_UNIX sockets (including Cloud Run metadata IP 169.254.169.254)
        # and blocks x32 ABI syscalls on x86_64.
        net_code = (
            "import ctypes, errno, platform, socket\n"
            "results = []\n"
            "for fam in (socket.AF_INET, socket.AF_INET6, 16, 17):\n"
            "    try:\n"
            "        s = socket.socket(fam, socket.SOCK_STREAM)\n"
            "        s.close()\n"
            "        results.append('ALLOWED')\n"
            "    except PermissionError:\n"
            "        results.append('BLOCKED')\n"
            "if platform.machine().lower() in ('x86_64', 'amd64'):\n"
            "    libc = ctypes.CDLL(None, use_errno=True)\n"
            "    for args in ((0x40000000 | 41, socket.AF_INET, socket.SOCK_STREAM, 0), (0x40000000 | 112,)):\n"
            "        ctypes.set_errno(0)\n"
            "        rc = libc.syscall(*args)\n"
            "        err = ctypes.get_errno()\n"
            "        results.append('BLOCKED' if rc == -1 and err == errno.EPERM else f'ALLOWED({rc},{err})')\n"
            "print(' '.join(results))\n"
        )
        status, data = self._post_json(
            "/run",
            {"code": net_code, "spec": {"mode": "stdio"}, "inputs": [""]},
        )
        self.assertEqual(status, 200)
        self.assertIsNone(data["results"][0]["error"])
        expected_count = 6 if platform.machine().lower() in ("x86_64", "amd64") else 4
        tokens = data["results"][0]["output"].strip().split()
        self.assertEqual(tokens, ["BLOCKED"] * expected_count)

        # 6. Memory bomb (500 MiB) is rejected by RLIMIT_AS=384MiB.
        status, data = self._post_json(
            "/run",
            {
                "code": "x = bytearray(500 * 1024 * 1024)\nprint(len(x))\n",
                "spec": {"mode": "stdio"},
                "inputs": [""],
            },
        )
        self.assertEqual(status, 200)
        err = data["results"][0]["error"]
        self.assertIsNotNone(err)
        self.assertIn("MemoryError", err["message"])

        # 7. Fork bomb is blocked by RLIMIT_NPROC=16.
        fork_code = (
            "import os, time\n"
            "for _ in range(40):\n"
            "    pid = os.fork()\n"
            "    if pid == 0:\n"
            "        time.sleep(5)\n"
            "        os._exit(0)\n"
        )
        status, data = self._post_json(
            "/run",
            {
                "code": fork_code,
                "spec": {"mode": "stdio"},
                "inputs": [""],
                "timeoutSec": 2.0,
            },
        )
        self.assertEqual(status, 200)
        err = data["results"][0]["error"]
        self.assertIsNotNone(err)
        self.assertTrue(
            "BlockingIOError" in err["message"] or "Resource temporarily unavailable" in err["message"],
            f"expected fork bomb block error, got {err}",
        )

        # 8. Verify container ships tini PID 1 reaper and Python 3.14 bytecode for jedi/parso.
        self.assertTrue(pathlib.Path("/usr/bin/tini").is_file())
        pyc_files = list(pathlib.Path("/opt/runner-deps").rglob("*.pyc"))
        self.assertTrue(any("cpython-314" in p.name for p in pyc_files))
        self.assertFalse(any("cpython-315" in p.name for p in pyc_files))

    def test_reference_validate_eval_generate_and_errors(self) -> None:
        # Mutual exclusion validation errors (400).
        for label, body in (
            ("neither inputs nor generateSeed", {"referenceCode": "", "spec": {"mode": "stdio"}}),
            (
                "both inputs and generateSeed",
                {"referenceCode": "", "spec": {"mode": "stdio"}, "inputs": [""], "generateSeed": 1},
            ),
        ):
            with self.subTest(label):
                status, data = self._post_json("/reference", body)
                self.assertEqual(status, 400)
                self.assertIn("error", data)

        # Call-mode set problem: 3sum.
        three_sum_ref = (PROBLEMS_DIR / "3sum" / "reference.py").read_text(encoding="utf-8")
        three_sum_spec = {"mode": "call", "method": "threeSum", "order": "any-nested"}

        status, data = self._post_json(
            "/reference",
            {
                "referenceCode": three_sum_ref,
                "spec": three_sum_spec,
                "inputs": [
                    "[[-1, 0, 1, 2, -1, -4]]",
                    "[[1, 2]]",
                    "not-a-list",
                ],
                "validate": True,
            },
        )
        self.assertEqual(status, 200)
        res = data["results"]
        self.assertEqual(len(res), 3)
        self.assertIsNone(res[0]["error"])
        self.assertIsNone(res[0]["validationError"])
        check_status, check_data = self._post_json(
            "/check",
            {
                "spec": three_sum_spec,
                "items": [
                    {
                        "input": "[[-1, 0, 1, 2, -1, -4]]",
                        "expected": "[[-1, -1, 2], [-1, 0, 1]]",
                        "output": res[0]["expected"],
                    }
                ],
            },
        )
        self.assertEqual(check_status, 200)
        self.assertTrue(check_data["results"][0]["ok"])
        self.assertIsNone(res[1]["expected"])
        self.assertEqual(res[1]["validationError"], "constraints")
        self.assertIsNone(res[2]["expected"])
        self.assertEqual(res[2]["validationError"], "input")

        status, gen1 = self._post_json(
            "/reference",
            {
                "referenceCode": three_sum_ref,
                "spec": three_sum_spec,
                "generateSeed": 1,
            },
        )
        self.assertEqual(status, 200)
        cases1 = gen1["cases"]
        self.assertTrue(10 <= len(cases1) <= 16)
        status, gen2 = self._post_json(
            "/reference",
            {
                "referenceCode": three_sum_ref,
                "spec": three_sum_spec,
                "generateSeed": 1,
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(gen2["cases"], cases1)

        # Stdio-mode set problem: cf-1101-g.
        cf_ref = (PROBLEMS_DIR / "cf-1101-g" / "reference.py").read_text(encoding="utf-8")
        cf_spec = {"mode": "stdio"}
        status, cf_data = self._post_json(
            "/reference",
            {
                "referenceCode": cf_ref,
                "spec": cf_spec,
                "inputs": ["4\n5 5 7 2\n", "0\n"],
                "validate": True,
            },
        )
        self.assertEqual(status, 200)
        self.assertIsNone(cf_data["results"][0]["error"])
        self.assertEqual(cf_data["results"][0]["expected"].strip(), "2")
        self.assertEqual(cf_data["results"][1]["validationError"], "constraints")

        status, cf_gen = self._post_json(
            "/reference",
            {"referenceCode": cf_ref, "spec": cf_spec, "generateSeed": 1},
        )
        self.assertEqual(status, 200)
        self.assertTrue(10 <= len(cf_gen["cases"]) <= 16)

        # Reference error and timeout branches.
        status, timeout_res = self._post_json(
            "/reference",
            {
                "referenceCode": "while True: pass\n",
                "spec": {"mode": "stdio"},
                "inputs": [""],
                "timeoutSec": 0.4,
            },
        )
        self.assertEqual(status, 200)
        self.assertTrue(timeout_res["results"][0].get("timedOut"))

        status, size_res = self._post_json(
            "/reference",
            {
                "referenceCode": "print('a' * 1_000_005)\n",
                "spec": {"mode": "stdio"},
                "inputs": [""],
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(size_res["results"][0]["validationError"], "size")

        status, missing_val = self._post_json(
            "/reference",
            {
                "referenceCode": "print(1)\n",
                "spec": {"mode": "stdio"},
                "inputs": [""],
                "validate": True,
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(missing_val["results"][0]["validationError"], "error")

        gen_failure_cases = [
            ("missing generate_hidden", "def other(): pass\n", 422),
            ("raising generate_hidden", "def generate_hidden(s): raise RuntimeError('bad')\n", 422),
            ("non-string generate_hidden", "def generate_hidden(s): return [1, 2]\n", 422),
            ("too many generated cases", "def generate_hidden(s): return ['1\\n'] * 101\n", 422),
            (
                "eval failure on generated case",
                "def generate_hidden(s): return ['x\\n']\nif __name__ == '__main__':\n    raise ValueError('fail')\n",
                422,
            ),
        ]
        for label, code, want_status in gen_failure_cases:
            with self.subTest(label):
                status, data = self._post_json(
                    "/reference",
                    {"referenceCode": code, "spec": {"mode": "stdio"}, "generateSeed": 1},
                )
                self.assertEqual(status, want_status)
                self.assertIn("error", data)

    def test_check_answers_cases_full_parity(self) -> None:
        cases_data = json.loads(CASES_PATH.read_text(encoding="utf-8"))

        # Verify parse, roundTrip, parseErrors, and print sections directly against compare.py.
        saved_path = list(sys.path)
        sys.path.insert(0, str(LIB_DIR))
        try:
            compare_mod = _load_module_from_path("_test_compare_mod", APP_DIR / "compare.py")
            for case in cases_data["parse"]:
                with self.subTest(f"parse: {case['name']}"):
                    self.assertEqual(compare_mod.parse_py(case["text"]), case["value"])
            for case in cases_data["roundTrip"]:
                with self.subTest(f"roundTrip: {case['name']}"):
                    self.assertEqual(
                        compare_mod.repr_py(compare_mod.parse_py(case["text"])),
                        case["repr"],
                    )
            for case in cases_data["parseErrors"]:
                with self.subTest(f"parseErrors: {case['name']}"), self.assertRaises(ValueError):
                    compare_mod.parse_py(case["text"])
            for case in cases_data["print"]:
                with self.subTest(f"print: {case['name']}"):
                    self.assertEqual(compare_mod.repr_py(case["value"]), case["text"])
        finally:
            sys.path[:] = saved_path

        # Verify all compare cases plus roundTrip/parseErrors edge cases via HTTP POST /check.
        compare_cases: list[dict[str, Any]] = list(cases_data["compare"])
        compare_cases.extend(
            [
                {
                    "name": "reject trailing comma single value None,",
                    "spec": {"mode": "call", "method": "solve"},
                    "expected": "[None]",
                    "output": "None,",
                    "equal": False,
                },
                {
                    "name": "accept internal JS non-breaking space in call literal",
                    "spec": {"mode": "call", "method": "solve"},
                    "expected": "[1, 2]",
                    "output": "[1,\u00a02]",
                    "equal": True,
                },
            ]
        )
        for case in compare_cases:
            with self.subTest(f"compare: {case['name']}"):
                status, data = self._post_json(
                    "/check",
                    {
                        "spec": case["spec"],
                        "items": [
                            {
                                "input": "",
                                "expected": case["expected"],
                                "output": case["output"],
                            }
                        ],
                    },
                )
                self.assertEqual(status, 200)
                self.assertEqual(
                    data["results"][0]["ok"],
                    case["equal"],
                    f"parity mismatch on {case['name']}: {data}",
                )

    def test_check_custom_checker_ro26_1a_and_error_branches(self) -> None:
        # Fail closed (400) when spec.checker is set without checkerCode.
        status, err_data = self._post_json(
            "/check",
            {
                "spec": {"mode": "stdio", "checker": "ro26-1a"},
                "items": [{"input": "", "expected": "YES", "output": "YES"}],
            },
        )
        self.assertEqual(status, 400)
        self.assertIn("checkerCode", err_data["error"])

        checker_code = (PROBLEMS_DIR / "ro26-1a" / "checker.py").read_text(encoding="utf-8")
        sample1_in = "2\n2 2\n1 2\n2 1\n2 2\n1 2\n2 2\n"
        sample1_want = "YES\n1 1\n1 1\nNO\n"
        sample2_in = "1\n3 3\n2 7 6\n8 5 1\n4 3 9\n"
        sample2_want = "YES\n2 1\n3 3\n"
        rect_zero_in = "1\n2 3\n0 0 0\n0 0 0\n"
        rect_zero_want = "YES\n1 1\n1 1\n"
        rect_1x3_zero_in = "1\n1 3\n0 0 0\n"
        rect_non_zero_in = "1\n2 3\n0 0 0\n0 1 0\n"
        bigint_in = "1\n2 2\n9000000000000000000 9000000000000000001\n9000000000000000001 9000000000000000000\n"
        bigint_unstable_in = "1\n2 2\n9000000000000000000 9000000000000000002\n9000000000000000001 9000000000000000000\n"
        ro26_cases = [
            ("exact sample 1", sample1_in, sample1_want, sample1_want, True),
            ("alternate self-swap on stable grid", sample1_in, sample1_want, "YES\n2 2\n2 2\nNO\n", True),
            ("alternate swap of equal values", sample1_in, sample1_want, "YES\n1 2\n2 1\nNO\n", True),
            ("sample 2 reversed pair order", sample2_in, sample2_want, "YES\n3 3\n2 1\n", True),
            ("sample 2 wrong swap", sample2_in, sample2_want, "YES\n1 1\n2 2\n", False),
            ("self-swap on unstable grid rejected", sample2_in, sample2_want, "YES\n1 1\n1 1\n", False),
            ("false YES when official is NO", sample1_in, sample1_want, "YES\n1 1\n1 1\nYES\n1 1\n1 1\n", False),
            ("false NO when official is YES", sample2_in, sample2_want, "NO\n", False),
            ("lowercase yes rejected", sample2_in, sample2_want, "yes\n2 1\n3 3\n", False),
            ("lowercase no rejected", rect_non_zero_in, "NO\n", "no\n", False),
            ("out of bounds zero row", sample2_in, sample2_want, "YES\n0 1\n3 3\n", False),
            ("out of bounds high column", sample2_in, sample2_want, "YES\n2 1\n3 4\n", False),
            ("out of bounds 2 2 on 1x3 zero grid", rect_1x3_zero_in, rect_zero_want, "YES\n2 2\n2 2\n", False),
            ("in bounds 1 1 on 1x3 zero grid", rect_1x3_zero_in, rect_zero_want, "YES\n1 1\n1 1\n", True),
            ("all-zero non-square grid accepts any swap", rect_zero_in, rect_zero_want, "YES\n1 1\n2 3\n", True),
            ("non-square non-zero grid accepts NO", rect_non_zero_in, "NO\n", "NO\n", True),
            ("non-square non-zero grid rejects YES", rect_non_zero_in, "NO\n", "YES\n1 1\n1 1\n", False),
            ("truncated output rejected", sample1_in, sample1_want, "YES\n1 1\n1 1\n", False),
            ("trailing token in output rejected", sample2_in, sample2_want, "YES\n2 1\n3 3\nextra\n", False),
            ("trailing token in input rejected", f"{sample2_in} 0\n", sample2_want, sample2_want, False),
            ("trailing token in want rejected", sample2_in, f"{sample2_want} extra\n", sample2_want, False),
            ("missing coordinates rejected", sample2_in, sample2_want, "YES\n2 1\n", False),
            ("zero q rejected", "0\n", "", "", False),
            ("negative q rejected", "-1\n", "", "", False),
            ("zero h rejected", "1\n0 2\n", "NO\n", "NO\n", False),
            ("zero w rejected", "1\n2 0\n", "NO\n", "NO\n", False),
            ("same-row swap accepted", "1\n2 2\n2 1\n2 1\n", "YES\n1 1\n1 2\n", "YES\n1 1\n1 2\n", True),
            ("same-column swap accepted", "1\n2 2\n2 2\n1 1\n", "YES\n1 1\n2 1\n", "YES\n1 1\n2 1\n", True),
            ("negative row coordinate rejected", sample2_in, sample2_want, "YES\n-1 1\n3 3\n", False),
            ("negative column coordinate rejected", sample2_in, sample2_want, "YES\n2 -1\n3 3\n", False),
            ("malformed empty want rejected", sample2_in, "", sample2_want, False),
            ("malformed MAYBE want rejected", sample2_in, "MAYBE\n", sample2_want, False),
            ("truncated YES want rejected", sample2_in, "YES\n1 1\n", sample2_want, False),
            ("huge dimensions without tokens rejected", "1\n1000000000 1000000000\n0\n", "NO\n", "NO\n", False),
            ("bigint sums equal accepted", bigint_in, "YES\n1 1\n1 1\n", "YES\n2 2\n2 2\n", True),
            ("bigint sums unequal rejected", bigint_unstable_in, "YES\n1 1\n1 1\n", "YES\n1 1\n1 1\n", False),
            ("int64 overflow cell rejected", "1\n1 1\n9223372036854775808\n", "YES\n1 1\n1 1\n", "YES\n1 1\n1 1\n", False),
            ("float coordinate rejected", sample2_in, sample2_want, "YES\n2.0 1\n3 3\n", False),
        ]
        status, data = self._post_json(
            "/check",
            {
                "spec": {"mode": "stdio", "checker": "ro26-1a"},
                "checkerCode": checker_code,
                "items": [
                    {"input": inp, "expected": want, "output": got}
                    for _, inp, want, got, _ in ro26_cases
                ],
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(len(data["results"]), len(ro26_cases))
        for (name, _, _, _, want_ok), row in zip(ro26_cases, data["results"], strict=True):
            with self.subTest(case=name):
                self.assertEqual(row["ok"], want_ok)

        # Custom checker syntax error, missing check(), per-item exception, and raw fd-1 writes.
        checker_cases = [
            ("syntax error", "def check(:\n", 200, False, "checker load error"),
            ("missing check", "x = 1\n", 200, False, "missing callable check"),
            ("per-item exception", "def check(i, e, o): raise ValueError('boom')\n", 200, False, "checker error"),
            (
                "raw fd 1 isolated",
                "import os\ndef check(i, e, o):\n    os.write(1, b'junk')\n    return True\n",
                200,
                True,
                None,
            ),
            ("crashing checker", "import os\nos._exit(1)\n", 500, None, None),
        ]
        for label, code, want_status, want_ok, want_err_sub in checker_cases:
            with self.subTest(label):
                status, data = self._post_json(
                    "/check",
                    {
                        "spec": {"mode": "stdio", "checker": "custom"},
                        "checkerCode": code,
                        "items": [{"input": "", "expected": "1", "output": "1"}],
                    },
                )
                self.assertEqual(status, want_status)
                if want_status == 200:
                    row = data["results"][0]
                    self.assertEqual(row["ok"], want_ok)
                    if want_err_sub is not None:
                        self.assertIn(want_err_sub, row.get("error", ""))
                else:
                    self.assertIn("error", data)

    def test_check_custom_checker_course_schedule_ii_call_mode(self) -> None:
        # Fail closed (400) when call-mode spec.checker is set without checkerCode.
        status, err_data = self._post_json(
            "/check",
            {
                "spec": {"mode": "call", "method": "findOrder", "checker": "course-schedule-ii"},
                "items": [
                    {
                        "input": "[4,[[1,0],[2,0],[3,1],[3,2]]]",
                        "expected": "[0, 1, 2, 3]",
                        "output": "[0, 2, 1, 3]",
                    }
                ],
            },
        )
        self.assertEqual(status, 400)
        self.assertIn("checkerCode", err_data["error"])

        checker_code = (PROBLEMS_DIR / "course-schedule-ii" / "checker.py").read_text(encoding="utf-8")
        diamond_in = "[4,[[1,0],[2,0],[3,1],[3,2]]]"
        diamond_want = "[0, 1, 2, 3]"
        cycle_in = "[2,[[1,0],[0,1]]]"
        cycle_want = "[]"
        cases = [
            ("canonical order accepted", diamond_in, diamond_want, "[0, 1, 2, 3]", True),
            ("alternate valid topological order accepted", diamond_in, diamond_want, "[0, 2, 1, 3]", True),
            ("prerequisite order violation rejected", diamond_in, diamond_want, "[0, 3, 1, 2]", False),
            ("duplicate course rejected", diamond_in, diamond_want, "[0, 1, 2, 2]", False),
            ("impossible empty order accepted", cycle_in, cycle_want, "[]", True),
            ("impossible non-empty order rejected", cycle_in, cycle_want, "[0, 1]", False),
        ]
        status, data = self._post_json(
            "/check",
            {
                "spec": {"mode": "call", "method": "findOrder", "checker": "course-schedule-ii"},
                "checkerCode": checker_code,
                "items": [
                    {"input": inp, "expected": want, "output": got}
                    for _, inp, want, got, _ in cases
                ],
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(len(data["results"]), len(cases))
        for (name, _, _, _, want_ok), row in zip(cases, data["results"], strict=True):
            with self.subTest(case=name):
                self.assertEqual(row["ok"], want_ok)

    def test_check_topka_range_and_custom_checker(self) -> None:
        checker_code = (PROBLEMS_DIR / "topka-range-and-practice" / "checker.py").read_text(encoding="utf-8")
        hi = (1 << 60) - 1
        cases = [
            ("exact 60-bit match accepted", f"[[[{hi},{hi}]]]", f"[{hi}]", f"[{hi}]", True),
            ("60-bit off by one rejected", f"[[[{hi},{hi}]]]", f"[{hi}]", f"[{hi - 1}]", False),
            ("bool rejected", "[[[1,1]]]", "[1]", "[True]", False),
            ("float rejected", "[[[12,12]]]", "[12]", "[12.0]", False),
            ("tuple rejected", "[[[12,12]]]", "[12]", "(12,)", False),
            ("unhashable set literal rejected", "[[[0,0]]]", "[0]", "{[1]}", False),
            ("unhashable dict literal rejected", "[[[0,0]]]", "[0]", "{[1]: 2}", False),
            ("complex overflow literal rejected", "[[[0,0]]]", "[0]", f"[{'1' + '0' * 309}+1j]", False),
        ]
        status, data = self._post_json(
            "/check",
            {
                "spec": {
                    "mode": "call",
                    "method": "rangeBitwiseAndQueries",
                    "checker": "topka-range-and-practice",
                },
                "checkerCode": checker_code,
                "items": [
                    {"input": inp, "expected": want, "output": got}
                    for _, inp, want, got, _ in cases
                ],
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(len(data["results"]), len(cases))
        for (name, _, _, _, want_ok), row in zip(cases, data["results"], strict=True):
            with self.subTest(case=name):
                self.assertEqual(row["ok"], want_ok)
                self.assertNotIn("error", row)

    def test_lint_call_vs_stdio_and_syntax_dedup(self) -> None:
        call_code = (
            "class Solution:\n"
            "    def solve(self, nums: List[int]) -> Deque[int]:\n"
            "        x = math.floor(1.5)\n"
            "        q = collections.deque([x])\n"
            "        heapq.heappush(nums, x)\n"
            "        return q\n"
        )
        status, data = self._post_json("/lint", {"code": call_code, "mode": "call"})
        self.assertEqual(status, 200)
        self.assertEqual(data["diagnostics"], [])

        status, data = self._post_json(
            "/lint",
            {"code": "x: List[int] = [math.floor(1.5)]\n", "mode": "stdio"},
        )
        self.assertEqual(status, 200)
        self.assertEqual([d["code"] for d in data["diagnostics"]], ["F821", "F821"])

        status, data = self._post_json(
            "/lint",
            {"code": "x = 1\ndef f(:\n    pass\n", "mode": "call"},
        )
        self.assertEqual(status, 200)
        diags = data["diagnostics"]
        self.assertEqual(len(diags), 1)
        self.assertEqual(diags[0]["line"], 2)
        self.assertIsNone(diags[0]["code"])
        self.assertNotIn("invalid-syntax", [d["code"] for d in diags])

    def test_lint_reports_cpython_compile_syntax_errors(self) -> None:
        server_mod = _load_module_from_path("_test_server_lint_opt", SERVER_PATH)
        self.assertEqual(server_mod.MAX_REQUEST_BUDGET_SEC, 60.0)
        self.assertEqual(server_mod.DEFAULT_TOOL_TIMEOUT_SEC, 3.0)
        self.assertEqual(server_mod.DEFAULT_COMPLETE_TIMEOUT_SEC, 6.0)

        cfg = server_mod.RunnerConfig(
            host="127.0.0.1",
            port=0,
            python_bin=sys.executable,
            ruff_bin=server_mod._resolve_ruff_bin(),
            app_dir=APP_DIR,
            lib_dir=LIB_DIR,
            deps_dir=server_mod._resolve_deps_dir(),
            drop_privs=IS_LINUX_ROOT,
            python_ld_library_path=server_mod._resolve_python_ld_library_path(sys.executable),
            tmp_root=server_mod._resolve_tmp_root(IS_LINUX_ROOT),
        )
        svc = server_mod.RunnerService(cfg)
        cases = [
            ("valid call code", "class Solution:\n    def f(self, nums: List[int]) -> int:\n        return len(nums)\n", "call", []),
            ("valid stdio code", "x = int(input())\nprint(x + 1)\n", "stdio", []),
            ("lint warning without syntax error", "print(undef)\n", "stdio", ["F821"]),
            ("parse syntax error", "x = 1\ndef f(:\n    pass\n", "call", [None]),
            ("null byte syntax error", "x = 1\x00\n", "stdio", [None]),
            ("await outside async def", "def f():\n    await 1\n", "stdio", [None]),
            ("nonlocal without binding", "def f():\n    nonlocal x\n", "stdio", [None]),
            ("starred expression at top level", "*[1]\n", "stdio", [None]),
            ("yield from inside async def", "async def f():\n    yield from [1]\n", "stdio", [None]),
        ]
        for label, code, mode, want_codes in cases:
            with self.subTest(label):
                resp = svc.handle_lint(server_mod.LintRequest(code=code, mode=mode))
                self.assertEqual(resp.status, 200)
                diags = resp.payload["diagnostics"]
                self.assertEqual([d["code"] for d in diags], want_codes)
                if want_codes == [None]:
                    self.assertTrue(diags[0]["message"])

    def test_reference_generate_batches_in_single_worker(self) -> None:
        server_mod = _load_module_from_path("_test_server_ref_batch", SERVER_PATH)
        cfg = server_mod.RunnerConfig(
            host="127.0.0.1",
            port=0,
            python_bin=sys.executable,
            ruff_bin=None,
            app_dir=APP_DIR,
            lib_dir=LIB_DIR,
            deps_dir=None,
            drop_privs=IS_LINUX_ROOT,
            python_ld_library_path=server_mod._resolve_python_ld_library_path(sys.executable),
            tmp_root=server_mod._resolve_tmp_root(IS_LINUX_ROOT),
        )
        svc = server_mod.RunnerService(cfg)

        problem_cases = [
            (
                "call mode 3sum",
                (PROBLEMS_DIR / "3sum" / "reference.py").read_text(encoding="utf-8"),
                {"mode": "call", "method": "threeSum", "order": "any-nested"},
            ),
            (
                "stdio mode cf-1101-g",
                (PROBLEMS_DIR / "cf-1101-g" / "reference.py").read_text(encoding="utf-8"),
                {"mode": "stdio"},
            ),
        ]
        for label, ref_code, spec in problem_cases:
            with (
                self.subTest(label),
                mock.patch.object(
                    svc,
                    "_run_python_worker",
                    wraps=svc._run_python_worker,
                ) as spy_worker,
            ):
                resp = svc.handle_reference(
                    server_mod.ReferenceGenerateRequest(
                        reference_code=ref_code,
                        spec=spec,
                        seed=1,
                        timeout_sec=5.0,
                    )
                )
                self.assertEqual(resp.status, 200)
                cases = resp.payload["cases"]
                self.assertTrue(10 <= len(cases) <= 16)
                self.assertEqual(spy_worker.call_count, 1)

            # Compare batched outputs against per-input evaluation on the first and last case.
            sample_inputs = (cases[0]["input"], cases[-1]["input"])
            eval_resp = svc.handle_reference(
                server_mod.ReferenceInputsRequest(
                    reference_code=ref_code,
                    spec=spec,
                    inputs=sample_inputs,
                    validate=False,
                    timeout_sec=5.0,
                )
            )
            self.assertEqual(eval_resp.status, 200)
            self.assertEqual(eval_resp.payload["results"][0]["expected"], cases[0]["expected"])
            self.assertEqual(eval_resp.payload["results"][1]["expected"], cases[-1]["expected"])

        slow_repr_code = (
            "import time\n"
            "class SlowRepr:\n"
            "    def __repr__(self) -> str:\n"
            "        time.sleep(2.0)\n"
            "        return 'ok'\n"
            "class Solution:\n"
            "    def solve(self) -> SlowRepr:\n"
            "        return SlowRepr()\n"
            "def generate_hidden(seed):\n"
            "    return ['[]']\n"
        )
        error_cases = [
            (
                "eval failure on second generated case",
                (
                    "def generate_hidden(seed):\n"
                    "    return ['1\\n', '2\\n']\n"
                    "if __name__ == '__main__':\n"
                    "    if input().strip() == '2':\n"
                    "        raise ValueError('boom')\n"
                    "    print('ok')\n"
                ),
                {"mode": "stdio"},
                2.0,
                422,
                ("case 2: ValueError: boom",),
            ),
            (
                "output size limit on generated case",
                (
                    "def generate_hidden(seed):\n"
                    "    return ['1\\n']\n"
                    "if __name__ == '__main__':\n"
                    "    print('a' * 1_000_005)\n"
                ),
                {"mode": "stdio"},
                2.0,
                422,
                ("case 1:", "1000000"),
            ),
            (
                "per-case timeout on generated case",
                (
                    "def generate_hidden(seed):\n"
                    "    return ['1\\n']\n"
                    "if __name__ == '__main__':\n"
                    "    while True:\n"
                    "        pass\n"
                ),
                {"mode": "stdio"},
                0.3,
                422,
                ("case 1:", "Превышено время"),
            ),
            (
                "per-case timeout during call repr",
                slow_repr_code,
                {"mode": "call", "method": "solve"},
                0.3,
                422,
                ("case 1:", "Превышено время"),
            ),
        ]
        for label, code, spec, timeout_sec, want_status, want_substrs in error_cases:
            with (
                self.subTest(label),
                mock.patch.object(
                    svc,
                    "_run_python_worker",
                    wraps=svc._run_python_worker,
                ) as spy_worker,
            ):
                resp = svc.handle_reference(
                    server_mod.ReferenceGenerateRequest(
                        reference_code=code,
                        spec=spec,
                        seed=1,
                        timeout_sec=timeout_sec,
                    )
                )
                self.assertEqual(resp.status, want_status)
                for want_substr in want_substrs:
                    self.assertIn(want_substr, resp.payload["error"])
                self.assertEqual(spy_worker.call_count, 1)

        budget_cases = [
            (
                "request budget exhaustion returns HTTP 504",
                (
                    "import time\n"
                    "def generate_hidden(seed):\n"
                    "    return ['1\\n', '2\\n']\n"
                    "if __name__ == '__main__':\n"
                    "    if input().strip() == '1':\n"
                    "        print('ok')\n"
                    "    else:\n"
                    "        time.sleep(2.0)\n"
                    "        print('late')\n"
                ),
                {"mode": "stdio"},
            ),
            (
                "request budget exhaustion during call repr returns HTTP 504",
                slow_repr_code,
                {"mode": "call", "method": "solve"},
            ),
        ]
        for label, code, spec in budget_cases:
            with (
                self.subTest(label),
                mock.patch.object(server_mod, "MAX_REQUEST_BUDGET_SEC", 0.6),
                mock.patch.object(
                    svc,
                    "_run_python_worker",
                    wraps=svc._run_python_worker,
                ) as spy_worker,
            ):
                resp = svc.handle_reference(
                    server_mod.ReferenceGenerateRequest(
                        reference_code=code,
                        spec=spec,
                        seed=1,
                        timeout_sec=2.0,
                    )
                )
                self.assertEqual(resp.status, 504)
                self.assertIn("budget", resp.payload["error"])
                self.assertEqual(spy_worker.call_count, 1)

    def test_reference_eval_validate_avoids_double_execution(self) -> None:
        call_ref = (
            "import pathlib\n"
            "marker = pathlib.Path('exec_count.txt')\n"
            "marker.write_text((marker.read_text() if marker.exists() else '') + '1')\n"
            "\n"
            "class Solution:\n"
            "    def solve(self, x: int) -> str:\n"
            "        return marker.read_text() + ':' + str(x + 1)\n"
            "\n"
            "def validate(raw_input: str) -> None:\n"
            "    from constraints import Int, parse_call_args\n"
            "    args = parse_call_args(raw_input, 1)\n"
            "    Int(args[0], 0, 100)\n"
        )
        status, data = self._post_json(
            "/reference",
            {
                "referenceCode": call_ref,
                "spec": {"mode": "call", "method": "solve"},
                "inputs": ["[5]", "[200]"],
                "validate": True,
            },
        )
        self.assertEqual(status, 200)
        self.assertIsNone(data["results"][0]["error"])
        self.assertIsNone(data["results"][0]["validationError"])
        self.assertEqual(data["results"][0]["expected"], "'1:6'")
        self.assertEqual(data["results"][1]["validationError"], "constraints")

        stdio_ref = (
            "def validate(raw_input: str) -> None:\n"
            "    from constraints import Reader\n"
            "    r = Reader(raw_input)\n"
            "    r.Int(1, 100)\n"
            "    r.End()\n"
            "\n"
            "if __name__ == '__main__':\n"
            "    print(int(input()) * 2)\n"
        )
        status, stdio_data = self._post_json(
            "/reference",
            {
                "referenceCode": stdio_ref,
                "spec": {"mode": "stdio"},
                "inputs": ["7\n", "0\n"],
                "validate": True,
            },
        )
        self.assertEqual(status, 200)
        self.assertIsNone(stdio_data["results"][0]["error"])
        self.assertEqual(stdio_data["results"][0]["expected"].strip(), "14")
        self.assertEqual(stdio_data["results"][1]["validationError"], "constraints")

    def test_format_valid_and_syntax_error_line(self) -> None:
        status, data = self._post_json("/format", {"code": "x=1;y=[1,2 ,3]\n"})
        self.assertEqual(status, 200)
        self.assertEqual(data["code"], "x = 1\ny = [1, 2, 3]\n")
        self.assertIsNone(data["line"])

        status, data = self._post_json(
            "/format",
            {"code": "n = int(input())\nprint(sum(range(n))\n"},
        )
        self.assertEqual(status, 200)
        self.assertIsNone(data["code"])
        self.assertEqual(data["line"], 2)

    def test_tool_failure_responses_return_500(self) -> None:
        server_mod = _load_module_from_path("_test_server_mod", SERVER_PATH)
        false_bin = shutil.which("false") or "/usr/bin/false"
        base_cfg = server_mod.RunnerConfig(
            host="127.0.0.1",
            port=0,
            python_bin=sys.executable,
            ruff_bin=None,
            app_dir=APP_DIR,
            lib_dir=LIB_DIR,
            deps_dir=None,
            drop_privs=IS_LINUX_ROOT,
            python_ld_library_path=server_mod._resolve_python_ld_library_path(sys.executable),
        )
        missing_ruff_svc = server_mod.RunnerService(base_cfg)
        self.assertEqual(
            missing_ruff_svc.handle_lint(server_mod.LintRequest(code="x = 1\n", mode="stdio")).status,
            500,
        )
        self.assertEqual(
            missing_ruff_svc.handle_format(server_mod.FormatRequest(code="x = 1\n")).status,
            500,
        )

        # Crashing ruff format (exit code 1) must return HTTP 500, not HTTP 200 {code: None}.
        crashing_ruff_cfg = server_mod.RunnerConfig(
            host="127.0.0.1",
            port=0,
            python_bin=sys.executable,
            ruff_bin=false_bin,
            app_dir=APP_DIR,
            lib_dir=LIB_DIR,
            deps_dir=None,
            drop_privs=IS_LINUX_ROOT,
            python_ld_library_path=server_mod._resolve_python_ld_library_path(sys.executable),
        )
        crashing_svc = server_mod.RunnerService(crashing_ruff_cfg)
        fmt_resp = crashing_svc.handle_format(server_mod.FormatRequest(code="x = 1\n"))
        self.assertEqual(fmt_resp.status, 500)
        self.assertIn("error", fmt_resp.payload)

        # Crashing completion worker must return HTTP 500 even if jedi is in site-packages.
        crashing_py_cfg = server_mod.RunnerConfig(
            host="127.0.0.1",
            port=0,
            python_bin=false_bin,
            ruff_bin=None,
            app_dir=APP_DIR,
            lib_dir=LIB_DIR,
            deps_dir=None,
            drop_privs=IS_LINUX_ROOT,
        )
        crashing_py_svc = server_mod.RunnerService(crashing_py_cfg)
        complete_resp = crashing_py_svc.handle_complete(
            server_mod.CompleteRequest(code="x.", line=1, column=2, mode="stdio")
        )
        self.assertEqual(complete_resp.status, 500)
        self.assertIn("error", complete_resp.payload)

    def test_harden_shared_tmp_dirs_fails_closed(self) -> None:
        server_mod = _load_module_from_path("_test_server_harden", SERVER_PATH)
        tmp_dir = pathlib.Path(tempfile.mkdtemp(prefix="runner-harden-test-"))
        try:
            os.chmod(tmp_dir, 0o1777)
            server_mod._harden_shared_tmp_dirs((str(tmp_dir),))
            self.assertEqual(tmp_dir.lstat().st_mode & 0o7777, 0o755)

            # Missing paths and EROFS mounts succeed cleanly.
            missing = str(tmp_dir / "missing")
            server_mod._harden_shared_tmp_dirs((missing,))
            with mock.patch.object(
                server_mod.os,
                "chmod",
                side_effect=OSError(errno.EROFS, "Read-only file system"),
            ):
                server_mod._harden_shared_tmp_dirs((str(tmp_dir),))

            # EPERM on chmod must fail closed with RuntimeError.
            with (
                mock.patch.object(
                    server_mod.os,
                    "chmod",
                    side_effect=PermissionError(errno.EPERM, "Operation not permitted"),
                ),
                self.assertRaises(RuntimeError),
            ):
                server_mod._harden_shared_tmp_dirs((str(tmp_dir),))

            # A directory that remains world-writable after chmod must fail closed.
            os.chmod(tmp_dir, 0o1777)
            with (
                mock.patch.object(server_mod.os, "chmod", return_value=None),
                self.assertRaises(RuntimeError),
            ):
                server_mod._harden_shared_tmp_dirs((str(tmp_dir),))

            # A symlinked shared directory (for example /dev/shm -> /run/shm) must harden its
            # target directory and fail closed if the target cannot be hardened.
            real_target = tmp_dir / "real_shm"
            real_target.mkdir()
            os.chmod(real_target, 0o1777)
            link_path = tmp_dir / "shm_link"
            os.symlink(real_target, link_path)
            server_mod._harden_shared_tmp_dirs((str(link_path),))
            self.assertEqual(real_target.stat().st_mode & 0o7777, 0o755)

            os.chmod(real_target, 0o1777)
            with (
                mock.patch.object(
                    server_mod.os,
                    "chmod",
                    side_effect=PermissionError(errno.EPERM, "Operation not permitted"),
                ),
                self.assertRaises(RuntimeError),
            ):
                server_mod._harden_shared_tmp_dirs((str(link_path),))
        finally:
            shutil.rmtree(tmp_dir, ignore_errors=True)

    def test_shutdown_returns_503_and_aborts_inflight(self) -> None:
        server_mod = _load_module_from_path("_test_server_shutdown", SERVER_PATH)
        cfg = server_mod.RunnerConfig(
            host="127.0.0.1",
            port=0,
            python_bin=sys.executable,
            ruff_bin=server_mod._resolve_ruff_bin(),
            app_dir=APP_DIR,
            lib_dir=LIB_DIR,
            deps_dir=server_mod._resolve_deps_dir(),
            drop_privs=IS_LINUX_ROOT,
            python_ld_library_path=server_mod._resolve_python_ld_library_path(sys.executable),
            tmp_root=server_mod._resolve_tmp_root(IS_LINUX_ROOT),
        )

        # 1. After begin_shutdown(), every endpoint returns HTTP 503 without spawning a subprocess.
        stopped_svc = server_mod.RunnerService(cfg)
        stopped_svc.begin_shutdown()
        with mock.patch.object(
            server_mod.subprocess,
            "Popen",
            side_effect=AssertionError("subprocess spawned after shutdown"),
        ):
            responses = [
                ("run", stopped_svc.handle_run(
                    server_mod.RunRequest(
                        code="print(1)\n",
                        spec={"mode": "stdio"},
                        inputs=("",),
                        timeout_sec=2.0,
                        stop_on_error=False,
                    )
                )),
                ("reference-inputs", stopped_svc.handle_reference(
                    server_mod.ReferenceInputsRequest(
                        reference_code="print(1)\n",
                        spec={"mode": "stdio"},
                        inputs=("",),
                        validate=False,
                        timeout_sec=2.0,
                    )
                )),
                ("reference-seed", stopped_svc.handle_reference(
                    server_mod.ReferenceGenerateRequest(
                        reference_code="def generate_hidden(seed): return ['']\n",
                        spec={"mode": "stdio"},
                        seed=1,
                        timeout_sec=2.0,
                    )
                )),
                ("check", stopped_svc.handle_check(
                    server_mod.CheckRequest(
                        spec={"mode": "stdio"},
                        items=(server_mod.CheckItem(raw_input="", expected="1", output="1"),),
                        checker_code=None,
                    )
                )),
                ("lint", stopped_svc.handle_lint(
                    server_mod.LintRequest(code="x = 1\n", mode="stdio")
                )),
                ("format", stopped_svc.handle_format(
                    server_mod.FormatRequest(code="x = 1\n")
                )),
                ("complete", stopped_svc.handle_complete(
                    server_mod.CompleteRequest(code="x.", line=1, column=2, mode="stdio")
                )),
            ]
        for label, resp in responses:
            with self.subTest(f"post-shutdown {label}"):
                self.assertEqual(resp.status, 503)
                self.assertEqual(resp.payload, {"error": "server shutting down"})

        # 2. Mid-request begin_shutdown() aborts the active child and skips subsequent inputs.
        for kind in ("run", "reference"):
            with self.subTest(f"inflight shutdown {kind}"):
                marker_dir = pathlib.Path(tempfile.mkdtemp(prefix=f"runner-sd-{kind}-"))
                os.chmod(marker_dir, 0o777)
                started_log = marker_dir / "started.log"
                try:
                    svc = server_mod.RunnerService(cfg)
                    code = (
                        "import sys, time\n"
                        "val = sys.stdin.read().strip()\n"
                        f"with open({str(started_log)!r}, 'a', encoding='utf-8') as fh:\n"
                        "    fh.write(val + '\\n')\n"
                        "    fh.flush()\n"
                        "time.sleep(30)\n"
                    )
                    holder: dict[str, Any] = {}

                    def _worker(
                        active_svc: Any = svc,
                        src: str = code,
                        mode_kind: str = kind,
                        out: dict[str, Any] = holder,
                    ) -> None:
                        if mode_kind == "run":
                            out["resp"] = active_svc.handle_run(
                                server_mod.RunRequest(
                                    code=src,
                                    spec={"mode": "stdio"},
                                    inputs=("first", "second", "third"),
                                    timeout_sec=10.0,
                                    stop_on_error=False,
                                )
                            )
                        else:
                            out["resp"] = active_svc.handle_reference(
                                server_mod.ReferenceInputsRequest(
                                    reference_code=src,
                                    spec={"mode": "stdio"},
                                    inputs=("first", "second", "third"),
                                    validate=False,
                                    timeout_sec=10.0,
                                )
                            )

                    thread = threading.Thread(target=_worker)
                    thread.start()
                    try:
                        wait_deadline = time.monotonic() + 5.0
                        started_lines: list[str] = []
                        while time.monotonic() < wait_deadline:
                            if started_log.is_file():
                                started_lines = started_log.read_text(encoding="utf-8").splitlines()
                                if started_lines == ["first"]:
                                    break
                            time.sleep(0.02)
                        self.assertEqual(
                            started_lines,
                            ["first"],
                            "first input subprocess did not flush marker",
                        )
                        shutdown_t0 = time.monotonic()
                        svc.begin_shutdown()
                        thread.join(timeout=5.0)
                        elapsed = time.monotonic() - shutdown_t0
                        self.assertFalse(thread.is_alive(), "handler thread did not exit on shutdown")
                        self.assertLess(elapsed, 5.0)
                        resp = holder["resp"]
                        self.assertEqual(resp.status, 503)
                        self.assertEqual(resp.payload, {"error": "server shutting down"})
                        self.assertEqual(
                            started_log.read_text(encoding="utf-8").splitlines(),
                            ["first"],
                        )
                    finally:
                        svc.begin_shutdown()
                        thread.join(timeout=5.0)
                        svc.finalize_shutdown()
                finally:
                    shutil.rmtree(marker_dir, ignore_errors=True)

    @unittest.skipUnless(_jedi_available() or REQUIRE_SANDBOX, "jedi not installed in local Python")
    def test_complete_jedi(self) -> None:
        status, data = self._post_json(
            "/complete",
            {"code": "heapq.", "line": 1, "column": 6, "mode": "call"},
        )
        self.assertEqual(status, 200)
        names = data["names"]
        self.assertIn("heappush", names)
        self.assertFalse(any(name.startswith("_") for name in names))

        status, data = self._post_json(
            "/complete",
            {"code": "q = collections.deque()\nq.", "line": 2, "column": 2, "mode": "call"},
        )
        self.assertEqual(status, 200)
        self.assertIn("popleft", data["names"])

        status, data = self._post_json(
            "/complete",
            {"code": "0.", "line": 1, "column": 2, "mode": "call"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(data["names"], [])

        status, data = self._post_json(
            "/complete",
            {"code": "heapq.", "line": 1, "column": 6, "mode": "stdio"},
        )
        self.assertEqual(status, 200)
        self.assertNotIn("heappush", data["names"])

        # Out-of-range coordinates return an empty completion list cleanly.
        status, data = self._post_json(
            "/complete",
            {"code": "x = 1\n", "line": 999, "column": 999, "mode": "stdio"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(data["names"], [])

    def test_complete_timeout_and_non_root_worker_slots(self) -> None:
        server_mod = _load_module_from_path("_test_server_complete_slots", SERVER_PATH)
        cfg = server_mod.RunnerConfig(
            host="127.0.0.1",
            port=0,
            python_bin=sys.executable,
            ruff_bin=None,
            app_dir=APP_DIR,
            lib_dir=LIB_DIR,
            deps_dir=None,
            drop_privs=False,
        )
        svc = server_mod.RunnerService(cfg)

        with mock.patch.object(
            svc,
            "_run_python_worker_json",
            return_value=server_mod.ParseOk({"names": ["popleft"]}),
        ) as run_mock:
            resp = svc.handle_complete(
                server_mod.CompleteRequest(code="q.", line=1, column=2, mode="call")
            )
        self.assertEqual(resp.status, 200)
        self.assertEqual(resp.payload, {"names": ["popleft"]})
        run_mock.assert_called_once()
        self.assertEqual(run_mock.call_args.args[1], ["--timeout", "6.0"])
        self.assertEqual(
            run_mock.call_args.kwargs["timeout_sec"],
            server_mod.DEFAULT_COMPLETE_TIMEOUT_SEC,
        )

        cases = [
            ("non-root 1 cpu clamps to 1", False, 1, 1),
            ("non-root unknown cpu falls back to 1", False, None, 1),
            ("non-root 4 cpus gets 2 slots", False, 4, 2),
            ("non-root 16 cpus clamps to 4 slots", False, 16, 4),
            ("root drop_privs stays serialized at 1", True, 4, 1),
        ]
        def _assert_worker_slots(
            drop_privs: bool,
            cpu_count: int | None,
            expected_slots: int,
        ) -> None:
            case_cfg = dataclasses.replace(cfg, drop_privs=drop_privs)
            with mock.patch.object(server_mod.os, "cpu_count", return_value=cpu_count):
                case_svc = server_mod.RunnerService(case_cfg)
            lock_under_test = (
                case_svc._sandbox_lock if drop_privs else case_svc._worker_slots
            )

            lock = threading.Lock()
            active = 0
            max_active = 0
            total_entered = 0
            errors: list[BaseException] = []
            filled = threading.Event()
            release = threading.Event()

            def _fake_locked(*_args: Any, **_kwargs: Any) -> Any:
                nonlocal active, max_active, total_entered
                with lock:
                    active += 1
                    total_entered += 1
                    if active > max_active:
                        max_active = active
                    if active == expected_slots:
                        filled.set()
                release.wait(timeout=5.0)
                with lock:
                    active -= 1
                return server_mod.SubprocessCompleted(
                    returncode=0,
                    stdout=b"{}",
                    stderr=b"",
                    elapsed_ms=1,
                )

            def _worker() -> None:
                try:
                    case_svc._run_sandboxed([sys.executable], b"", 1.0, 1024)
                except BaseException as exc:
                    with lock:
                        errors.append(exc)
                    filled.set()

            with mock.patch.object(
                case_svc, "_run_sandboxed_locked", side_effect=_fake_locked
            ):
                threads = [
                    threading.Thread(target=_worker)
                    for _ in range(expected_slots + 1)
                ]
                for thread in threads:
                    thread.start()
                filled_ok = False
                acquired: bool | None = None
                try:
                    filled_ok = filled.wait(timeout=5.0)
                    if filled_ok:
                        acquired = lock_under_test.acquire(blocking=False)
                        if acquired:
                            lock_under_test.release()
                finally:
                    release.set()
                    for thread in threads:
                        thread.join(timeout=5.0)
            self.assertEqual(errors, [])
            self.assertEqual([t for t in threads if t.is_alive()], [])
            self.assertTrue(
                filled_ok,
                f"expected {expected_slots} workers to enter simultaneously",
            )
            self.assertIs(acquired, False, "lock still had free capacity")
            self.assertEqual(total_entered, expected_slots + 1)
            self.assertEqual(max_active, expected_slots)

        for label, drop_privs, cpu_count, expected_slots in cases:
            with self.subTest(label):
                _assert_worker_slots(drop_privs, cpu_count, expected_slots)


if __name__ == "__main__":
    unittest.main()
