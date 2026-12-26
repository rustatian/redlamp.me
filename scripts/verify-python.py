"""Parallel Python 3.14 verifier for Gate 4 (starterCode AST) and Gate 8 (508/508 execution)."""

from __future__ import annotations

import ast
import concurrent.futures
import importlib.util
import io
import json
import os
import pathlib
import re
import subprocess
import sys
import time
import traceback
from contextlib import redirect_stdout
from typing import Any

sys.dont_write_bytecode = True

PRELUDE = (
    "from typing import *\n"
    "import collections, heapq, math, itertools, functools, bisect, string\n"
)
FILE = "<решение>"
TEST_TIMEOUT_SEC = 3.0
MAX_OUTPUT_UTF16_UNITS = 1_000_000
_JS_SPACE_RE = re.compile(
    r"[\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+"
)


def _utf16_len(text: str) -> int:
    return len(text.encode("utf-16-le")) // 2


def _canonical_call(order: str, text: str) -> tuple[bool, Any]:
    try:
        value = ast.literal_eval(text)
    except Exception:
        return False, None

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
        return True, repr(val)
    if not isinstance(val, list):
        return False, None
    if order == "any":
        return True, sorted(repr(item) for item in val)
    if order == "any-nested":
        if not all(isinstance(item, list) for item in val):
            return False, None
        return True, sorted(sorted(repr(x) for x in inner) for inner in val)
    return False, None


def _compare_outputs(spec: dict[str, Any], expected: str, output: str) -> bool:
    if spec["mode"] == "stdio":
        want_tokens = [t for t in _JS_SPACE_RE.split(expected) if t]
        got_tokens = [t for t in _JS_SPACE_RE.split(output) if t]
        if spec.get("ignoreCase"):
            want_tokens = [t.lower() for t in want_tokens]
            got_tokens = [t.lower() for t in got_tokens]
        return want_tokens == got_tokens
    ok_want, want_canon = _canonical_call(spec.get("order", ""), expected)
    ok_got, got_canon = _canonical_call(spec.get("order", ""), output)
    return ok_want and ok_got and want_canon == got_canon


def _exec_single(
    compiled: Any, spec: dict[str, Any], raw_in: str
) -> tuple[str, str | None, float]:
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
        with redirect_stdout(printed):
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
    return output, err_msg, elapsed


def _run_one_code(
    code: str,
    spec: dict[str, Any],
    cases: list[dict[str, str]],
    checker_path: str | None,
) -> list[str]:
    check_fn = None
    if checker_path:
        c_spec = importlib.util.spec_from_file_location("custom_checker", checker_path)
        assert c_spec is not None and c_spec.loader is not None
        c_mod = importlib.util.module_from_spec(c_spec)
        c_spec.loader.exec_module(c_mod)
        check_fn = c_mod.check

    errors: list[str] = []
    compiled = compile(code, FILE, "exec")

    for idx, tc in enumerate(cases):
        raw_in = tc["input"]
        want = tc["expected"]
        output, err_msg, elapsed = _exec_single(compiled, spec, raw_in)
        if err_msg is not None:
            errors.append(f"case {idx + 1}: runtime error: {err_msg}")
            break
        if elapsed > TEST_TIMEOUT_SEC:
            errors.append(f"case {idx + 1}: took {elapsed:.2f}s > {TEST_TIMEOUT_SEC:.1f}s")
            break
        if check_fn is not None:
            ok = bool(check_fn(raw_in, want, output))
        else:
            ok = _compare_outputs(spec, want, output)
        if not ok:
            errors.append(
                f"case {idx + 1}: output {output[:80]!r} != expected {want[:80]!r}"
            )
            break

    return errors


def _verify_problem(task: dict[str, Any]) -> dict[str, Any]:
    slug: str = task["slug"]
    spec: dict[str, Any] = task["spec"]
    starter_code: str = task["starterCode"]
    ref_path: str = task["referencePath"]
    editorial_blocks: list[str] = task["editorialBlocks"]
    cases: list[dict[str, str]] = list(task["cases"])
    is_set: bool = task["isSet"]
    checker_path: str | None = task.get("checkerPath")
    lib_dir: str = task["libDir"]

    if lib_dir not in sys.path:
        sys.path.insert(0, lib_dir)

    starter_errors: list[str] = []
    exec_errors: list[str] = []
    generated_count = 0

    # Gate 4: compile starterCode and check AST arity for call tasks.
    try:
        compile(starter_code, f"{slug}/starter.py", "exec")
        if spec["mode"] == "call":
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
                starter_errors.append(f"starterCode missing Solution.{method}")
            else:
                arity = len(fn_node.args.args) - 1
                expected_arity = len(ast.literal_eval(cases[0]["input"]))
                if arity != expected_arity:
                    starter_errors.append(
                        f"starterCode Solution.{method} arity={arity}, want {expected_arity}"
                    )
    except Exception as exc:
        starter_errors.append(f"starterCode compile/AST error: {exc}")

    ref_code = pathlib.Path(ref_path).read_text(encoding="utf-8")

    # Gate 8a: for set tasks, verify validate() and generate_hidden(1 / 0xFFFFFFFF).
    if is_set:
        try:
            ns: dict[str, Any] = {"__name__": f"ref_{slug.replace('-', '_')}"}
            exec(compile(ref_code, ref_path, "exec"), ns)
            validate = ns.get("validate")
            generate_hidden = ns.get("generate_hidden")
            if not callable(validate):
                exec_errors.append("reference.py missing validate(raw_input)")
            if not callable(generate_hidden):
                exec_errors.append("reference.py missing generate_hidden(seed)")
            if callable(validate) and callable(generate_hidden):
                seen_inputs = {tc["input"] for tc in cases}
                generated_inputs: list[str] = []
                for seed_label, seed_val in (("1", 1), ("4294967295", 0xFFFFFFFF)):
                    gen_list = generate_hidden(seed_val)
                    if not isinstance(gen_list, list) or not (10 <= len(gen_list) <= 16):
                        exec_errors.append(
                            f"generate_hidden({seed_label}) returned {len(gen_list) if isinstance(gen_list, list) else type(gen_list).__name__}, want 10..16"
                        )
                        continue
                    for idx, raw_in in enumerate(gen_list):
                        if not isinstance(raw_in, str):
                            exec_errors.append(f"generate_hidden({seed_label})[{idx}] is not str")
                            break
                        if raw_in not in seen_inputs:
                            seen_inputs.add(raw_in)
                            generated_inputs.append(raw_in)
                # Validate all standard + generated inputs against validate().
                all_inputs_to_validate = [tc["input"] for tc in cases] + generated_inputs
                for idx, raw_in in enumerate(all_inputs_to_validate):
                    try:
                        validate(raw_in)
                    except Exception as exc:
                        exec_errors.append(
                            f"validate() rejected valid input {idx + 1}: {type(exc).__name__}: {exc}"
                        )
                        break
                # Evaluate reference.py on generated hidden inputs to obtain expected outputs.
                if not exec_errors:
                    compiled_ref = compile(ref_code, FILE, "exec")
                    for idx, raw_in in enumerate(generated_inputs):
                        output, err_msg, elapsed = _exec_single(compiled_ref, spec, raw_in)
                        if err_msg is not None:
                            exec_errors.append(f"reference.py generated[{idx + 1}]: runtime error: {err_msg}")
                            break
                        if elapsed > TEST_TIMEOUT_SEC:
                            exec_errors.append(
                                f"reference.py generated[{idx + 1}]: took {elapsed:.2f}s > {TEST_TIMEOUT_SEC:.1f}s"
                            )
                            break
                        if _utf16_len(output) > MAX_OUTPUT_UTF16_UNITS:
                            exec_errors.append(
                                f"reference.py generated[{idx + 1}]: output exceeds {MAX_OUTPUT_UTF16_UNITS} UTF-16 units"
                            )
                            break
                        cases.append({"input": raw_in, "expected": output})
                    generated_count = len(generated_inputs)
        except Exception as exc:
            exec_errors.append(f"load reference.py hooks failed: {exc}")

    # Gate 8b: execute reference.py against static cases (standard/examples/bank/poleno hidden).
    if not exec_errors:
        static_cases = cases[: len(cases) - generated_count] if generated_count > 0 else cases
        for err in _run_one_code(ref_code, spec, static_cases, checker_path):
            exec_errors.append(f"reference.py: {err}")

    # Gate 8c: execute every editorial python block against ALL static + generated cases.
    if not exec_errors:
        for idx, block in enumerate(editorial_blocks):
            for err in _run_one_code(block, spec, cases, checker_path):
                exec_errors.append(f"editorial block {idx + 1}: {err}")

    return {
        "slug": slug,
        "starterErrors": starter_errors,
        "execErrors": exec_errors,
        "editorialBlockCount": len(editorial_blocks),
        "caseCount": len(cases),
        "generatedCount": generated_count,
    }


def main() -> None:
    payload = json.load(sys.stdin)
    tasks: list[dict[str, Any]] = payload["tasks"]
    constraints_test_path: str = payload["constraintsTestPath"]

    workers = min(os.cpu_count() or 4, 8)
    results: list[dict[str, Any]] = []
    with concurrent.futures.ProcessPoolExecutor(max_workers=workers) as pool:
        for res in pool.map(_verify_problem, tasks):
            results.append(res)

    proc = subprocess.run(
        [sys.executable, "-B", "-m", "unittest", "-v", constraints_test_path],
        capture_output=True,
        text=True,
        check=False,
    )

    output = {
        "pythonVersion": sys.version.split()[0],
        "results": results,
        "constraintsTest": {
            "exitCode": proc.returncode,
            "stdout": proc.stdout,
            "stderr": proc.stderr,
        },
    }
    json.dump(output, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main()
