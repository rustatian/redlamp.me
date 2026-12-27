"""Parallel zero-regex Python 3.14 verifier for Gate 4 (starter.py AST) and Gate 8 (518/518 execution)."""

from __future__ import annotations

import ast
import concurrent.futures
import contextlib
import importlib.util
import io
import json
import os
import pathlib
import resource
import signal
import subprocess
import sys
import time
import traceback
import types
from collections.abc import Iterator
from contextlib import redirect_stdout
from dataclasses import dataclass
from typing import Any

sys.dont_write_bytecode = True

LIB_DIR = pathlib.Path(__file__).resolve().parent.parent / "content" / "_lib"
if str(LIB_DIR) not in sys.path:
    sys.path.insert(0, str(LIB_DIR))

from constraints import split_tokens  # noqa: E402

PRELUDE = (
    "from typing import *\n"
    "import collections, heapq, math, itertools, functools, bisect, string\n"
)
FILE = "<решение>"
TEST_TIMEOUT_SEC = 3.0
HARD_CASE_TIMEOUT_SEC = TEST_TIMEOUT_SEC + 1.0
HOOK_TIMEOUT_SEC = 15.0
CONSTRAINTS_TEST_TIMEOUT_SEC = 60.0
MAX_OUTPUT_UTF16_UNITS = 1_000_000
MAX_CASE_ERRORS = 5
WORKER_MEMORY_LIMIT_BYTES = 2 << 30

type CanonicalValue = str | list[str] | list[list[str]]


@dataclass(frozen=True, slots=True)
class ExecResult:
    output: str
    error: str | None
    elapsed: float


def _alarm_handler(_signum: int, _frame: Any) -> None:
    raise TimeoutError("execution exceeded time limit")


def _sigterm_handler(_signum: int, _frame: Any) -> None:
    raise SystemExit(143)


def _worker_init() -> None:
    # Keep worker stdout away from fd 1 so the main process JSON stream stays intact.
    sys.stdout = sys.stderr
    if sys.platform == "linux":
        resource.setrlimit(
            resource.RLIMIT_AS,
            (WORKER_MEMORY_LIMIT_BYTES, WORKER_MEMORY_LIMIT_BYTES),
        )
    if hasattr(signal, "SIGALRM"):
        signal.signal(signal.SIGALRM, _alarm_handler)


@contextlib.contextmanager
def _time_limit(seconds: float) -> Iterator[None]:
    if not hasattr(signal, "setitimer"):
        yield
        return
    signal.setitimer(signal.ITIMER_REAL, seconds)
    try:
        yield
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0.0)


def _utf16_len(text: str) -> int:
    return len(text.encode("utf-16-le")) // 2


def _canonical_call(order: str, text: str) -> CanonicalValue | None:
    try:
        value = ast.literal_eval(text)
    except Exception:
        return None

    def normalize(v: Any) -> Any:
        if isinstance(v, tuple):
            return [normalize(x) for x in v]
        if isinstance(v, list):
            return [normalize(x) for x in v]
        if isinstance(v, dict):
            return {k: normalize(val) for k, val in v.items()}
        if isinstance(v, float) and v.is_integer():
            return int(v)
        return v

    val = normalize(value)
    if not order or order == "exact":
        return repr(val)
    if not isinstance(val, list):
        return None
    if order == "any":
        return sorted(repr(item) for item in val)
    if order == "any-nested":
        if not all(isinstance(item, list) for item in val):
            return None
        return sorted(sorted(repr(x) for x in inner) for inner in val)
    return None


def _compare_outputs(spec: dict[str, Any], expected: str, output: str) -> bool:
    if spec["mode"] == "stdio":
        want_tokens = split_tokens(expected)
        got_tokens = split_tokens(output)
        if spec.get("ignoreCase"):
            want_tokens = [t.lower() for t in want_tokens]
            got_tokens = [t.lower() for t in got_tokens]
        return want_tokens == got_tokens
    want_canon = _canonical_call(spec.get("order", ""), expected)
    got_canon = _canonical_call(spec.get("order", ""), output)
    return want_canon is not None and want_canon == got_canon


def _exec_single(compiled: types.CodeType, spec: dict[str, Any], raw_in: str) -> ExecResult:
    stdio = spec["mode"] == "stdio"
    printed = io.StringIO()
    value: Any = None
    err_msg: str | None = None
    saved_stdin = sys.stdin
    start = time.perf_counter()
    sys.stdin = io.TextIOWrapper(
        io.BytesIO((raw_in if stdio else "").encode("utf-8")), encoding="utf-8"
    )
    try:
        with _time_limit(HARD_CASE_TIMEOUT_SEC), redirect_stdout(printed):
            ns: dict[str, Any] = {"__name__": "__main__"}
            exec(PRELUDE, ns)
            exec(compiled, ns)
            if not stdio:
                args = ast.literal_eval(raw_in)
                result = getattr(ns["Solution"](), spec["method"])(*args)
                check_mode = spec.get("check", "return")
                if check_mode == "prefix" and not (
                    type(result) is int and 0 <= result <= len(args[0])
                ):
                    raise ValueError(f"bad prefix length {result!r}")
                if check_mode == "arg0":
                    value = args[0]
                elif check_mode == "prefix":
                    value = args[0][:result]
                else:
                    value = result
    except SystemExit:
        pass
    except BaseException as exc:
        err_msg = traceback.format_exception_only(exc)[-1].strip()
    finally:
        sys.stdin = saved_stdin

    elapsed = time.perf_counter() - start
    output = printed.getvalue() if stdio else ("" if err_msg else repr(value))
    return ExecResult(output=output, error=err_msg, elapsed=elapsed)


def _load_checker(checker_path: str) -> tuple[Any, str | None]:
    try:
        c_spec = importlib.util.spec_from_file_location("custom_checker", checker_path)
        if c_spec is None or c_spec.loader is None:
            return None, f"checker load error: invalid spec for {checker_path}"
        c_mod = importlib.util.module_from_spec(c_spec)
        with _time_limit(HOOK_TIMEOUT_SEC), redirect_stdout(io.StringIO()):
            c_spec.loader.exec_module(c_mod)
        check_fn = getattr(c_mod, "check", None)
        if not callable(check_fn):
            return None, f"checker load error: {checker_path} missing callable check()"
        return check_fn, None
    except (Exception, SystemExit) as exc:
        return None, f"checker load error: {type(exc).__name__}: {exc}"


def _run_compiled(
    compiled: types.CodeType,
    spec: dict[str, Any],
    cases: list[dict[str, str]],
    check_fn: Any,
) -> list[str]:
    errors: list[str] = []
    for idx, tc in enumerate(cases):
        raw_in = tc["input"]
        want = tc["expected"]
        res = _exec_single(compiled, spec, raw_in)
        if res.error is not None:
            errors.append(f"case {idx + 1}: runtime error: {res.error}")
        elif res.elapsed > TEST_TIMEOUT_SEC:
            errors.append(f"case {idx + 1}: took {res.elapsed:.2f}s > {TEST_TIMEOUT_SEC:.1f}s")
        else:
            if check_fn is not None:
                try:
                    with _time_limit(HARD_CASE_TIMEOUT_SEC), redirect_stdout(io.StringIO()):
                        ok = bool(check_fn(raw_in, want, res.output))
                except (Exception, SystemExit) as exc:
                    errors.append(f"case {idx + 1}: checker error: {type(exc).__name__}: {exc}")
                    if len(errors) >= MAX_CASE_ERRORS:
                        break
                    continue
            else:
                ok = _compare_outputs(spec, want, res.output)
            if not ok:
                errors.append(
                    f"case {idx + 1}: output {res.output[:80]!r} != expected {want[:80]!r}"
                )
        if len(errors) >= MAX_CASE_ERRORS:
            break
    return errors


def _verify_starter(
    slug: str,
    spec: dict[str, Any],
    starter_path: str,
    static_cases: list[dict[str, str]],
) -> list[str]:
    errors: list[str] = []
    try:
        starter_code = pathlib.Path(starter_path).read_text(encoding="utf-8")
        compile(starter_code, f"{slug}/starter.py", "exec")
        if spec["mode"] != "call":
            return errors
        tree = ast.parse(starter_code)
        method = spec["method"]
        fn_node = None
        for node in tree.body:
            if isinstance(node, ast.ClassDef) and node.name == "Solution":
                for stmt in node.body:
                    if isinstance(stmt, ast.FunctionDef) and stmt.name == method:
                        fn_node = stmt
                        break
        if fn_node is None:
            errors.append(f"starter.py missing Solution.{method}")
            return errors
        arity = len(fn_node.args.args) - 1
        expected_arity = len(ast.literal_eval(static_cases[0]["input"]))
        if arity != expected_arity:
            errors.append(f"starter.py Solution.{method} arity={arity}, want {expected_arity}")
    except (Exception, SystemExit) as exc:
        errors.append(f"starter.py compile/AST error: {type(exc).__name__}: {exc}")
    return errors


def _verify_set_hooks(
    slug: str,
    spec: dict[str, Any],
    compiled_ref: types.CodeType,
    static_cases: list[dict[str, str]],
) -> tuple[list[str], list[dict[str, str]]]:
    errors: list[str] = []
    generated_cases: list[dict[str, str]] = []
    try:
        hook_out = io.StringIO()
        ns: dict[str, Any] = {"__name__": f"ref_{slug.replace('-', '_')}"}
        with _time_limit(HOOK_TIMEOUT_SEC), redirect_stdout(hook_out):
            exec(compiled_ref, ns)
        if hook_out.getvalue():
            errors.append("reference.py produced unexpected stdout during import")

        validate = ns.get("validate")
        generate_hidden = ns.get("generate_hidden")
        if not callable(validate):
            errors.append("reference.py missing validate(raw_input)")
        if not callable(generate_hidden):
            errors.append("reference.py missing generate_hidden(seed)")
        if not (callable(validate) and callable(generate_hidden)):
            return errors, generated_cases

        seen_inputs = {tc["input"] for tc in static_cases}
        generated_inputs: list[str] = []
        for seed_label, seed_val in (("1", 1), ("4294967295", 0xFFFFFFFF)):
            gen_out = io.StringIO()
            with _time_limit(HOOK_TIMEOUT_SEC), redirect_stdout(gen_out):
                gen_list = generate_hidden(seed_val)
            if gen_out.getvalue():
                errors.append(f"generate_hidden({seed_label}) produced unexpected stdout")
            if not isinstance(gen_list, list) or not (10 <= len(gen_list) <= 16):
                got_desc = len(gen_list) if isinstance(gen_list, list) else type(gen_list).__name__
                errors.append(f"generate_hidden({seed_label}) returned {got_desc}, want 10..16")
                continue
            for idx, raw_in in enumerate(gen_list):
                if not isinstance(raw_in, str):
                    errors.append(f"generate_hidden({seed_label})[{idx}] is not str")
                    break
                if raw_in not in seen_inputs:
                    seen_inputs.add(raw_in)
                    generated_inputs.append(raw_in)

        all_inputs = [tc["input"] for tc in static_cases] + generated_inputs
        for idx, raw_in in enumerate(all_inputs):
            try:
                val_out = io.StringIO()
                with _time_limit(HARD_CASE_TIMEOUT_SEC), redirect_stdout(val_out):
                    validate(raw_in)
                if val_out.getvalue():
                    errors.append(f"validate() produced unexpected stdout on input {idx + 1}")
                    break
            except (Exception, SystemExit) as exc:
                errors.append(f"validate() rejected valid input {idx + 1}: {type(exc).__name__}: {exc}")
                break

        for idx, raw_in in enumerate(generated_inputs):
            res = _exec_single(compiled_ref, spec, raw_in)
            if res.error is not None:
                errors.append(f"reference.py generated[{idx + 1}]: runtime error: {res.error}")
                break
            if res.elapsed > TEST_TIMEOUT_SEC:
                errors.append(
                    f"reference.py generated[{idx + 1}]: took {res.elapsed:.2f}s > {TEST_TIMEOUT_SEC:.1f}s"
                )
                break
            if _utf16_len(res.output) > MAX_OUTPUT_UTF16_UNITS:
                errors.append(
                    f"reference.py generated[{idx + 1}]: output exceeds {MAX_OUTPUT_UTF16_UNITS} UTF-16 units"
                )
                break
            generated_cases.append({"input": raw_in, "expected": res.output})
    except (Exception, SystemExit) as exc:
        errors.append(f"load reference.py hooks failed: {type(exc).__name__}: {exc}")
    return errors, generated_cases


def _verify_problem(task: dict[str, Any]) -> dict[str, Any]:
    slug: str = task["slug"]
    spec: dict[str, Any] = task["spec"]
    starter_path: str = task["starterPath"]
    ref_path: str = task["referencePath"]
    editorial_blocks: list[str] = task["editorialBlocks"]
    static_cases: list[dict[str, str]] = list(task["cases"])
    is_set: bool = task["isSet"]
    checker_path: str | None = task.get("checkerPath")

    starter_errors: list[str] = []
    exec_errors: list[str] = []
    generated_cases: list[dict[str, str]] = []

    try:
        starter_errors = _verify_starter(slug, spec, starter_path, static_cases)

        check_fn = None
        if checker_path:
            check_fn, checker_err = _load_checker(checker_path)
            if checker_err is not None:
                exec_errors.append(checker_err)

        ref_code = pathlib.Path(ref_path).read_text(encoding="utf-8")
        compiled_ref: types.CodeType | None = None
        try:
            compiled_ref = compile(ref_code, FILE, "exec")
        except (Exception, SystemExit) as exc:
            exec_errors.append(f"reference.py: compile error: {type(exc).__name__}: {exc}")

        if compiled_ref is not None:
            if is_set:
                hook_errors, generated_cases = _verify_set_hooks(
                    slug, spec, compiled_ref, static_cases
                )
                exec_errors.extend(hook_errors)

            if checker_path is None or check_fn is not None:
                for err in _run_compiled(compiled_ref, spec, static_cases, check_fn):
                    exec_errors.append(f"reference.py: {err}")

        if checker_path is None or check_fn is not None:
            all_cases = static_cases + generated_cases
            for idx, block in enumerate(editorial_blocks):
                try:
                    compiled_block = compile(block, FILE, "exec")
                except (Exception, SystemExit) as exc:
                    exec_errors.append(
                        f"editorial block {idx + 1}: compile error: {type(exc).__name__}: {exc}"
                    )
                    continue
                for err in _run_compiled(compiled_block, spec, all_cases, check_fn):
                    exec_errors.append(f"editorial block {idx + 1}: {err}")
    except (Exception, SystemExit) as exc:
        exec_errors.append(f"unexpected verifier error: {type(exc).__name__}: {exc}")

    return {
        "slug": slug,
        "starterErrors": starter_errors,
        "execErrors": exec_errors,
        "editorialBlockCount": len(editorial_blocks),
        "caseCount": len(static_cases) + len(generated_cases),
        "generatedCount": len(generated_cases),
    }


def _run_constraints_tests(constraints_test_path: str) -> dict[str, Any]:
    proc = subprocess.Popen(
        [sys.executable, "-B", "-m", "unittest", "-v", constraints_test_path],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    try:
        stdout, stderr = proc.communicate(timeout=CONSTRAINTS_TEST_TIMEOUT_SEC)
        return {
            "exitCode": proc.returncode,
            "stdout": stdout,
            "stderr": stderr,
        }
    except subprocess.TimeoutExpired:
        proc.kill()
        stdout, _ = proc.communicate()
        return {
            "exitCode": 124,
            "stdout": stdout or "",
            "stderr": f"constraints_test.py timed out after {CONSTRAINTS_TEST_TIMEOUT_SEC:.0f}s",
        }
    except BaseException:
        proc.kill()
        proc.wait()
        raise


def main() -> None:
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, _sigterm_handler)

    payload = json.load(sys.stdin)
    tasks: list[dict[str, Any]] = payload["tasks"]
    constraints_test_path: str = payload["constraintsTestPath"]

    workers = min(os.cpu_count() or 4, 8)
    results: list[dict[str, Any]] = []
    pool = concurrent.futures.ProcessPoolExecutor(
        max_workers=workers, initializer=_worker_init
    )
    try:
        for res in pool.map(_verify_problem, tasks):
            results.append(res)
    except BaseException:
        pool.terminate_workers()
        pool.shutdown(wait=False, cancel_futures=True)
        raise
    else:
        pool.shutdown(wait=True)

    constraints_result = _run_constraints_tests(constraints_test_path)
    output = {
        "pythonVersion": sys.version.split()[0],
        "results": results,
        "constraintsTest": constraints_result,
    }
    json.dump(output, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main()
