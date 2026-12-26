"""Comprehensive table-driven tests for redlamp-runner endpoints and Linux sandbox controls."""

from __future__ import annotations

import http.client
import importlib.util
import json
import os
import pathlib
import socket
import subprocess
import sys
import tempfile
import time
import unittest
from contextlib import suppress
from typing import Any

REQUIRE_PY314 = os.environ.get("RUNNER_REQUIRE_PY314") == "1"
REQUIRE_SANDBOX = os.environ.get("RUNNER_REQUIRE_SANDBOX") == "1"
IS_LINUX_ROOT = sys.platform == "linux" and os.geteuid() == 0


def _locate_paths() -> tuple[pathlib.Path, pathlib.Path, pathlib.Path]:
    app_server = pathlib.Path("/app/server.py")
    if app_server.is_file():
        return (
            app_server,
            pathlib.Path("/tests/answers.cases.json"),
            pathlib.Path("/tests/problems"),
        )
    repo_root = pathlib.Path(__file__).resolve().parent.parent
    return (
        repo_root / "runner" / "server.py",
        repo_root / "shared" / "answers.cases.json",
        repo_root / "content" / "problems",
    )


SERVER_PATH, CASES_PATH, PROBLEMS_DIR = _locate_paths()


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def _jedi_available() -> bool:
    if pathlib.Path("/opt/runner-deps/jedi").is_dir():
        return True
    deps_dir = os.environ.get("RUNNER_DEPS_DIR")
    if deps_dir and (pathlib.Path(deps_dir) / "jedi").is_dir():
        return True
    return importlib.util.find_spec("jedi") is not None


class RunnerServerTest(unittest.TestCase):
    proc: subprocess.Popen[bytes]
    port: int

    @classmethod
    def setUpClass(cls) -> None:
        if REQUIRE_PY314 and sys.version_info[:2] != (3, 14):
            raise AssertionError(f"expected Python 3.14, got {sys.version}")
        if REQUIRE_SANDBOX and not IS_LINUX_ROOT:
            raise AssertionError("RUNNER_REQUIRE_SANDBOX=1 requires Linux root container")

        cls.port = _free_port()
        cls.proc = subprocess.Popen(
            [
                sys.executable,
                "-I",
                "-B",
                str(SERVER_PATH),
                "--listen",
                f"127.0.0.1:{cls.port}",
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
        )
        deadline = time.monotonic() + 10.0
        while time.monotonic() < deadline:
            if cls.proc.poll() is not None:
                _out, err = cls.proc.communicate()
                raise RuntimeError(
                    f"runner exited early ({cls.proc.returncode}): "
                    f"{err.decode(errors='replace')}"
                )
            try:
                status, body = cls._raw_request("GET", "/live", None)
                if status == 200 and body == b"ok":
                    return
            except OSError:
                time.sleep(0.05)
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
        if cls.proc.stderr is not None:
            cls.proc.stderr.close()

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
            ("non-object JSON", "POST", "/format", b"[1, 2]", 400),
            ("missing field", "POST", "/lint", b'{"code": "x = 1"}', 400),
            ("bad mode", "POST", "/lint", b'{"code": "x = 1", "mode": "other"}', 400),
            ("boolean timeout", "POST", "/run", b'{"code":"","spec":{"mode":"stdio"},"inputs":[""],"timeoutSec":true}', 400),
            ("boolean line", "POST", "/complete", b'{"code":"","line":true,"column":0}', 400),
        ]
        for name, method, path, req_body, want_status in cases:
            with self.subTest(name):
                got_status, raw = self._raw_request(method, path, req_body)
                self.assertEqual(got_status, want_status)
                data = json.loads(raw.decode("utf-8"))
                self.assertIsInstance(data.get("error"), str)

    def test_payload_over_2mib_returns_413(self) -> None:
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10.0)
        try:
            conn.putrequest("POST", "/format")
            conn.putheader("Content-Type", "application/json")
            conn.putheader("Content-Length", str(2 * 1024 * 1024 + 10))
            conn.endheaders()
            resp = conn.getresponse()
            raw = resp.read()
        finally:
            conn.close()
        self.assertEqual(resp.status, 413)
        self.assertIn("error", json.loads(raw.decode("utf-8")))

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
        # Attempt to forge non-string types and negative ms directly to result_fd.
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
        self.assertIsInstance(row["error"], dict)
        self.assertIsInstance(row["error"]["message"], str)
        self.assertIsNone(row["error"]["line"])
        self.assertGreaterEqual(row["ms"], 0)

        # Attempt to bypass MAX_OUTPUT_UTF16_UNITS by writing 1.5M chars directly to result_fd.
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

    def test_run_timeout_kills_process_group(self) -> None:
        fd, pid_file = tempfile.mkstemp(prefix="runner-pgid-test-")
        os.close(fd)
        os.chmod(pid_file, 0o666)
        try:
            code = (
                "import subprocess, sys, time\n"
                "child = subprocess.Popen([sys.executable, '-c', 'import time; time.sleep(30)'])\n"
                f"with open({pid_file!r}, 'w') as fh:\n"
                "    fh.write(str(child.pid))\n"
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
                    "timeoutSec": 0.5,
                },
            )
            elapsed = time.monotonic() - start
            self.assertEqual(status, 200)
            self.assertLess(elapsed, 4.0)
            row = data["results"][0]
            self.assertTrue(row.get("timedOut"))
            self.assertIsNotNone(row["error"])

            raw_pid = pathlib.Path(pid_file).read_text(encoding="utf-8").strip()
            self.assertTrue(raw_pid.isdigit(), f"expected child pid, got {raw_pid!r}")
            child_pid = int(raw_pid)
            # Allow a brief moment for SIGKILL delivery to reap the grandchild.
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
            with suppress(OSError):
                os.unlink(pid_file)

    def test_run_isolates_app_modules_from_sys_path(self) -> None:
        for mod_name in ("server", "constraints", "gen"):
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
            "    for _ in range(10):\n"
            "        fh.write(b'x' * (1024 * 1024))\n"
            "        fh.flush()\n"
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
        err = data["results"][0]["error"]
        self.assertIsNotNone(err)
        self.assertTrue(
            "OSError" in err["message"] or "File too large" in err["message"] or "сигналом" in err["message"],
            f"unexpected error for file write bomb: {err}",
        )

    @unittest.skipUnless(IS_LINUX_ROOT or REQUIRE_SANDBOX, "Linux root container sandbox check")
    def test_linux_root_sandbox_controls(self) -> None:
        # 1. Verify child runs as nobody (65534:65534).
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

        # 2. Verify /app/server.py (chmod 0500) cannot be read by nobody.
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

        # 3. Verify memory bomb (500 MiB) is rejected by RLIMIT_AS=384MiB.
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

        # 4. Verify fork bomb is blocked by RLIMIT_NPROC=16.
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

    def test_reference_validate_eval_and_generate(self) -> None:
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
        self.assertTrue(10 <= len(cases1) <= 16, f"unexpected generated case count: {len(cases1)}")
        for entry in cases1:
            self.assertIsInstance(entry["input"], str)
            self.assertIsInstance(entry["expected"], str)

        # Deterministic output for the same seed.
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
            {
                "referenceCode": cf_ref,
                "spec": cf_spec,
                "generateSeed": 1,
            },
        )
        self.assertEqual(status, 200)
        self.assertTrue(10 <= len(cf_gen["cases"]) <= 16)

        # Generated case count above MAX_INPUT_ITEMS is rejected with 422.
        too_many_ref = "def generate_hidden(seed: int) -> list[str]:\n    return ['1\\n'] * 101\n"
        status, too_many = self._post_json(
            "/reference",
            {
                "referenceCode": too_many_ref,
                "spec": {"mode": "stdio"},
                "generateSeed": 1,
            },
        )
        self.assertEqual(status, 422)
        self.assertIn("limit", too_many["error"])

    def test_check_answers_cases_parity(self) -> None:
        cases_data = json.loads(CASES_PATH.read_text(encoding="utf-8"))
        compare_cases: list[dict[str, Any]] = cases_data["compare"]
        self.assertGreater(len(compare_cases), 30)

        for case in compare_cases:
            with self.subTest(case["name"]):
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

    def test_check_custom_checker_ro26_1a(self) -> None:
        checker_code = (PROBLEMS_DIR / "ro26-1a" / "checker.py").read_text(encoding="utf-8")
        sample_in = "1\n3 3\n2 7 6\n8 5 1\n4 3 9\n"
        sample_want = "YES\n2 1\n3 3\n"
        status, data = self._post_json(
            "/check",
            {
                "spec": {"mode": "stdio", "checker": "ro26-1a"},
                "checkerCode": checker_code,
                "items": [
                    {"input": sample_in, "expected": sample_want, "output": sample_want},
                    {"input": sample_in, "expected": sample_want, "output": "YES\n3 3\n2 1\n"},
                    {"input": sample_in, "expected": sample_want, "output": "YES\n1 1\n2 2\n"},
                    {"input": sample_in, "expected": sample_want, "output": "NO\n"},
                ],
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(
            [row["ok"] for row in data["results"]],
            [True, True, False, False],
        )

    def test_lint_call_vs_stdio_and_syntax_dedup(self) -> None:
        # Call mode allows PRELUDE builtins (List, math, collections, heapq, Deque) without import.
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

        # Stdio mode flags undefined List and math.
        status, data = self._post_json("/lint", {"code": "x: List[int] = [math.floor(1.5)]\n", "mode": "stdio"})
        self.assertEqual(status, 200)
        codes = [d["code"] for d in data["diagnostics"]]
        self.assertEqual(codes, ["F821", "F821"])

        # Syntax error reports compile() diagnostic without Ruff's duplicate invalid-syntax.
        status, data = self._post_json("/lint", {"code": "x = 1\ndef f(:\n    pass\n", "mode": "call"})
        self.assertEqual(status, 200)
        diags = data["diagnostics"]
        self.assertEqual(len(diags), 1)
        self.assertEqual(diags[0]["line"], 2)
        self.assertIsNone(diags[0]["code"])
        self.assertNotIn("invalid-syntax", [d["code"] for d in diags])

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

    @unittest.skipUnless(_jedi_available() or REQUIRE_SANDBOX, "jedi not installed in local Python")
    def test_complete_jedi(self) -> None:
        # heapq. returns heappush in call mode.
        status, data = self._post_json(
            "/complete",
            {"code": "heapq.", "line": 1, "column": 6, "mode": "call"},
        )
        self.assertEqual(status, 200)
        names = data["names"]
        self.assertIn("heappush", names)
        self.assertFalse(any(name.startswith("_") for name in names))

        # collections.deque(). returns popleft in call mode.
        status, data = self._post_json(
            "/complete",
            {"code": "q = collections.deque()\nq.", "line": 2, "column": 2, "mode": "call"},
        )
        self.assertEqual(status, 200)
        self.assertIn("popleft", data["names"])

        # After 0., keywords are excluded.
        status, data = self._post_json(
            "/complete",
            {"code": "0.", "line": 1, "column": 2, "mode": "call"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(data["names"], [])

        # Stdio mode does not inject PRELUDE.
        status, data = self._post_json(
            "/complete",
            {"code": "heapq.", "line": 1, "column": 6, "mode": "stdio"},
        )
        self.assertEqual(status, 200)
        self.assertNotIn("heappush", data["names"])


if __name__ == "__main__":
    unittest.main()
