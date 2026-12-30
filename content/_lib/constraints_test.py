"""Unit and regression tests for constraints.py, all 97 negative set fixtures, and custom checkers."""

from __future__ import annotations

import ast
import contextlib
import importlib.util
import io
import json
import pathlib
import sys
import unittest

sys.dont_write_bytecode = True

LIB_DIR = pathlib.Path(__file__).resolve().parent
CONTENT_DIR = LIB_DIR.parent
if str(LIB_DIR) not in sys.path:
    sys.path.insert(0, str(LIB_DIR))

from constraints import (  # noqa: E402
    INT64_MAX,
    INT64_MIN,
    LOWER,
    CheckParentTree,
    CheckTree,
    ConstraintError,
    EdgePairs,
    Grid,
    InputError,
    Int,
    Ints,
    Need,
    Pairs,
    Reader,
    Str,
    TokenReader,
    parse_call_args,
    parse_int_token,
    parse_python_literal,
    split_tokens,
)
from gen import (  # noqa: E402
    Between,
    Call,
    Calls,
    ChainWithLeaves,
    Distinct,
    From,
    HeapShape,
    Join,
    Labels,
    Lines,
    List,
    Mulberry32,
    ParentsOf,
    PathShape,
    Permutation,
    RandomBinaryShape,
    RandomShape,
    RandomText,
    Repeat,
    Sample,
    Shuffle,
    ShuffleEdges,
    Span,
    StarEdges,
    StarShape,
    Tests,
    TreeEdges,
)


def _load_module(path: pathlib.Path, name: str):
    spec = importlib.util.spec_from_file_location(name, path)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class TestConstraintsPrimitives(unittest.TestCase):
    def test_constraint_checks(self) -> None:
        cases = [
            ("whole number at low bound", lambda: Int(-3, -3, 5), False),
            ("whole number at high bound", lambda: Int(5, -3, 5), False),
            ("whole float accepted", lambda: Int(5.0, -3, 5), False),
            ("number below range", lambda: Int(-4, -3, 5), True),
            ("number above range", lambda: Int(6, -3, 5), True),
            ("number with fraction", lambda: Int(1.5, -3, 5), True),
            ("boolean instead of number", lambda: Int(True, 0, 1), True),
            ("string instead of number", lambda: Int("1", 0, 1), True),
            ("list of shortest length", lambda: Ints([1], 1, 2, 0, 9), False),
            ("list above longest length", lambda: Ints([1, 2, 3], 1, 2, 0, 9), True),
            ("empty list below shortest length", lambda: Ints([], 1, 2, 0, 9), True),
            ("list with value outside range", lambda: Ints([1, 10], 1, 2, 0, 9), True),
            ("list with string", lambda: Ints(["1"], 1, 2, 0, 9), True),
            ("number instead of list", lambda: Ints(1, 1, 2, 0, 9), True),
            ("matching string", lambda: Str("abc", LOWER, 1), False),
            ("non-matching string", lambda: Str("aBc", LOWER, 1), True),
            ("trailing newline rejected", lambda: Str("abc\n", LOWER, 1), True),
            ("number instead of string", lambda: Str(1, LOWER, 1), True),
            ("need true", lambda: Need(True), False),
            ("need false", lambda: Need(False), True),
            ("pairs valid", lambda: Pairs([[1, 2], [3, 4]], 1, 2, 1, 4), False),
            ("pairs wrong inner len", lambda: Pairs([[1, 2, 3]], 1, 2, 1, 4), True),
            ("grid ragged rejected", lambda: Grid([[1, 2], [3]], 2, 2, 1, 4), True),
            ("edge self loop rejected", lambda: EdgePairs([[1, 1]], 1, 0, 2), True),
            ("tree cycle rejected", lambda: CheckTree(3, [(0, 1), (0, 1)], 0), True),
            ("parent tree disconnected rejected", lambda: CheckParentTree([-1, 2, 1], 0), True),
        ]
        for name, fn, want_fail in cases:
            with self.subTest(name=name):
                if want_fail:
                    with self.assertRaises(ConstraintError):
                        fn()
                else:
                    fn()

    def test_split_tokens_and_parse_int_token(self) -> None:
        self.assertEqual(split_tokens("\ufeff 10\u00a0\t-20\u300030 \r\n"), ["10", "-20", "30"])
        # Non-JS Python whitespace (0x1c..0x1f, 0x85) must not split tokens.
        for non_js in ("\x1c", "\x1d", "\x1e", "\x1f", "\x85"):
            with self.subTest(char=hex(ord(non_js))):
                self.assertEqual(split_tokens(f"a{non_js}b"), [f"a{non_js}b"])
        # All 25 JS whitespace characters must split tokens.
        js_spaces = "\t\n\v\f\r \u00a0\u1680\u2028\u2029\u202f\u205f\u3000\ufeff" + "".join(
            chr(c) for c in range(0x2000, 0x200B)
        )
        for ws in js_spaces:
            with self.subTest(ws=hex(ord(ws))):
                self.assertEqual(split_tokens(f"x{ws}y"), ["x", "y"])
        self.assertEqual(parse_int_token("-42"), -42)
        self.assertIsNone(parse_int_token("-42", signed=False))
        self.assertIsNone(parse_int_token("+42"))
        self.assertIsNone(parse_int_token("-"))

    def test_parse_call_args(self) -> None:
        self.assertEqual(parse_call_args("[1, [2, 3]]", 2), [1, [2, 3]])
        self.assertEqual(parse_call_args("(5,)", 1), [5])
        for bad, arity in [
            ("5", 1),
            ("(5)", 1),
            ("[1, 2]", 1),
            ("not python", 1),
        ]:
            with self.subTest(raw=bad), self.assertRaises(InputError):
                parse_call_args(bad, arity)

    def test_parse_python_literal_parity(self) -> None:
        valid_cases = [
            '[[1, 2, 3], ["a", "b"], [True, False, None]]',
            '[[1, -2, 3], "hello\\nworld"]',
            "(1, (2, 3), 'single')",
            '["true", "false", "null", "\\u0041"]',
            "[" + str(list(range(2000))) + ', "ok"]',
        ]
        for raw in valid_cases:
            self.assertEqual(parse_python_literal(raw), ast.literal_eval(raw))
        raw_slash = '["\\/"]'
        with self.assertWarns(SyntaxWarning):
            parsed_slash = parse_python_literal(raw_slash)
        with self.assertWarns(SyntaxWarning):
            expected_slash = ast.literal_eval(raw_slash)
        self.assertEqual(parsed_slash, ["\\/"])
        self.assertEqual(parsed_slash, expected_slash)
        self.assertEqual(parse_call_args('[[1, 2], "x"]', 2), [[1, 2], "x"])
        self.assertEqual(parse_call_args("(True, False, None)", 3), [True, False, None])
        for bad in ["[true, 1]", "[false, 1]", "[null, 1]", "[NaN, 1]", "[Infinity, 1]", "[-Infinity, 1]"]:
            with self.subTest(raw=bad), self.assertRaises(InputError):
                parse_call_args(bad, 2)
        for bad_ws in ["\n [1, 2]", "\r\n\t[1, 2]", " \n [1, 2]", "\t\r\n [1, 2]"]:
            with self.subTest(raw=bad_ws), self.assertRaises(IndentationError):
                parse_python_literal(bad_ws)
            with self.subTest(raw=bad_ws), self.assertRaises(InputError):
                parse_call_args(bad_ws, 2)

    def test_reader_unsigned(self) -> None:
        cases = [
            ("two numbers on two lines", "3\n100\n", False, [3, 100]),
            ("no-break space and tabs", "\t3\u00a0\u00a0 4 \r\n", False, [3, 4]),
            ("leading zeros", "007 4", False, [7, 4]),
            ("missing token", "3", True, None),
            ("trailing token", "3 4 5", True, None),
            ("negative number", "3 -4", True, None),
            ("fraction", "3 4.0", True, None),
            ("above range", "3 101", True, None),
            ("400 digit number", "3 " + "9" * 400, True, None),
            ("5000 digit number", "3 " + "9" * 5000, True, None),
        ]
        for name, stdin, want_fail, want in cases:
            with self.subTest(name=name):
                def run(raw: str = stdin) -> list[int]:
                    r = Reader(raw)
                    vals = [r.Int(0, 100), r.Int(0, 100)]
                    r.End()
                    return vals

                if want_fail:
                    with self.assertRaises(ConstraintError):
                        run()
                else:
                    self.assertEqual(run(), want)

    def test_reader_signed(self) -> None:
        cases = [
            ("negative number", "-12", -12, False),
            ("unsigned number", "12", 12, False),
            ("negative zero", "-0", 0, False),
            ("minus alone", "-", 0, True),
            ("double minus", "--12", 0, True),
            ("plus sign", "+12", 0, True),
            ("below range", "-101", 0, True),
        ]
        for name, stdin, want, want_fail in cases:
            with self.subTest(name=name):
                if want_fail:
                    with self.assertRaises(ConstraintError):
                        Reader(stdin).Signed(-100, 100)
                else:
                    self.assertEqual(Reader(stdin).Signed(-100, 100), want)

    def test_token_reader(self) -> None:
        self.assertEqual(INT64_MIN, -(1 << 63))
        self.assertEqual(INT64_MAX, (1 << 63) - 1)

        empty = TokenReader(" \t\r\n\u00a0\ufeff ")
        self.assertTrue(empty.done())
        self.assertIsNone(empty.next())
        self.assertIsNone(empty.next_int())
        self.assertTrue(empty.done())

        seq = TokenReader("\ufeffYES\u00a0-42\t007\u3000end\n")
        self.assertFalse(seq.done())
        self.assertEqual(seq.next(), "YES")
        self.assertEqual(seq.next_int(), -42)
        self.assertEqual(seq.next_int(0, 10), 7)
        self.assertEqual(seq.next(), "end")
        self.assertTrue(seq.done())
        self.assertIsNone(seq.next())
        self.assertIsNone(seq.next_int())

        int_cases = [
            ("int64 min", str(INT64_MIN), INT64_MIN, INT64_MAX, INT64_MIN),
            ("int64 max", str(INT64_MAX), INT64_MIN, INT64_MAX, INT64_MAX),
            ("below int64 min", str(INT64_MIN - 1), INT64_MIN, INT64_MAX, None),
            ("above int64 max", str(INT64_MAX + 1), INT64_MIN, INT64_MAX, None),
            ("negative zero", "-0", INT64_MIN, INT64_MAX, 0),
            ("custom lo exact", "-5", -5, 5, -5),
            ("custom hi exact", "5", -5, 5, 5),
            ("below custom lo", "-6", -5, 5, None),
            ("above custom hi", "6", -5, 5, None),
            ("plus sign rejected", "+5", -10, 10, None),
            ("minus alone rejected", "-", -10, 10, None),
            ("double minus rejected", "--5", -10, 10, None),
            ("decimal rejected", "5.0", -10, 10, None),
            ("alpha rejected", "abc", -10, 10, None),
            ("5000 digit rejected", "9" * 5000, INT64_MIN, INT64_MAX, None),
            ("empty token stream", "", INT64_MIN, INT64_MAX, None),
        ]
        for name, raw, lo, hi, want in int_cases:
            with self.subTest(name=name):
                reader = TokenReader(raw)
                self.assertEqual(reader.next_int(lo, hi), want)
                self.assertTrue(reader.done())


class TestSetNegativeConstraintFixtures(unittest.TestCase):
    """Negative constraint fixtures covering bitmasks, greedy, DP, trees, range queries, and graphs."""

    FIXTURES: list[tuple[str, str, str]] = [
        # TestBitmaskProblemConstraints (10)
        ("unequal widths", "cf-61-a", "01\n1\n"),
        ("non-binary digit", "cf-61-a", "11\n12\n"),
        ("two unpaired values", "single-number", "[[1,2,2,3]]"),
        ("value occurs three times", "single-number", "[[1,1,1,2]]"),
        ("no unpaired value", "single-number", "[[1,1]]"),
        ("repeated allowed letter", "count-the-number-of-consistent-strings", '["aba",["b"]]'),
        ("empty word", "count-the-number-of-consistent-strings", '["abc",[""]]'),
        ("odd length in second case", "cf-1494-a", "2\nAB\nABC\n"),
        ("unknown bracket letter", "cf-1494-a", "1\nAD\n"),
        ("too many positions", "count-number-of-maximum-bitwise-or-subsets", "[[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]]"),
        # TestGreedyProblemConstraints (16)
        ("empty children", "assign-cookies", "[[],[1]]"),
        ("zero greed", "assign-cookies", "[[0],[1]]"),
        ("zero truck size", "maximum-units-on-a-truck", "[[[1,1]],0]"),
        ("zero units per box", "maximum-units-on-a-truck", "[[[1,0]],1]"),
        ("empty prices", "best-time-to-buy-and-sell-stock-ii", "[[]]"),
        ("negative price", "best-time-to-buy-and-sell-stock-ii", "[[-1]]"),
        ("odd people count", "two-city-scheduling", "[[[1,2],[3,4],[5,6]]]"),
        ("zero flight cost", "two-city-scheduling", "[[[0,1],[1,1]]]"),
        ("degenerate interval", "non-overlapping-intervals", "[[[2,2]]]"),
        ("reversed interval", "non-overlapping-intervals", "[[[3,1]]]"),
        ("empty jumps", "jump-game", "[[]]"),
        ("negative jump", "jump-game", "[[-1]]"),
        ("empty partition string", "partition-labels", '[""]'),
        ("uppercase partition letter", "partition-labels", '["Abc"]'),
        ("mismatched gas and cost lengths", "gas-station", "[[1,2],[1]]"),
        ("non-unique valid start", "gas-station", "[[2,2],[2,2]]"),
        # TestDPAndTreeKnapsackConstraints (19)
        ("zero stairs", "climbing-stairs", "[0]"),
        ("too many stairs", "climbing-stairs", "[46]"),
        ("single cost step", "min-cost-climbing-stairs", "[[5]]"),
        ("empty houses", "house-robber", "[[]]"),
        ("zero coin value", "coin-change", "[[0],5]"),
        ("non-digit decode char", "decode-ways", '["1a"]'),
        ("decode overflow above int32", "decode-ways", '["1111111111111111111111111111111111111111111111"]'),
        ("duplicate word in dict", "word-break", '["a",["a","a"]]'),
        ("jump vii starts on one", "jump-game-vii", '["10",1,1]'),
        ("jump vii min above max", "jump-game-vii", '["000",2,1]'),
        ("secret delay equals forget", "number-of-people-aware-of-a-secret", "[5,3,3]"),
        ("partition zero element", "partition-equal-subset-sum", "[[0,2]]"),
        ("target sum total above 1000", "target-sum", "[[600,500],100]"),
        ("duplicate coin in change ii", "coin-change-ii", "[5,[2,2]]"),
        ("empty stones", "last-stone-weight-ii", "[[]]"),
        ("odd vertex price in trips", "minimize-the-total-price-of-the-trips", "[2,[[0,1]],[3,2],[[0,1]]]"),
        ("repeated edge in cf-161-d", "cf-161-d", "3 1\n1 2\n1 2\n"),
        ("discount equals price in cf-815-c", "cf-815-c", "1 10\n5 5\n"),
        ("parent not smaller in cf-815-c", "cf-815-c", "2 10\n5 1\n5 1 2\n"),
        # TestRangeQueriesProblemConstraints (16)
        ("mismatched basket length", "fruits-into-baskets-iii", "[[1,2],[1]]"),
        ("zero basket capacity", "fruits-into-baskets-iii", "[[1],[0]]"),
        ("too short peaks array", "peaks-in-array", "[[1,2],[[1,0,1]]]"),
        ("reversed peaks query range", "peaks-in-array", "[[1,2,3],[[1,2,1]]]"),
        ("out of range smaller value", "count-of-smaller-numbers-after-self", "[[10001]]"),
        ("uppercase letter in cf-1234-d", "cf-1234-d", "Abc\n1\n2 1 3\n"),
        ("no type 2 query in cf-1234-d", "cf-1234-d", "abc\n1\n1 1 b\n"),
        ("exponent above 17 in cf-339-d", "cf-339-d", "18 1\n0\n1 0\n"),
        ("zero k in lis ii", "longest-increasing-subsequence-ii", "[[1,2],0]"),
        ("zero value in create sorted", "create-sorted-array-through-instructions", "[[0,1]]"),
        ("non-bracket char in cf-380-c", "cf-380-c", "(a)\n1\n1 3\n"),
        ("non-binary nums1 in handle query", "handling-sum-queries-after-update", "[[2],[1],[[3,0,0]]]"),
        ("nonzero third arg on type 2", "handling-sum-queries-after-update", "[[1],[1],[[2,1,1]]]"),
        ("dead winner in cf-356-a", "cf-356-a", "3 2\n1 2 1\n1 3 2\n"),
        ("single knight fight in cf-356-a", "cf-356-a", "2 1\n1 1 1\n"),
        ("out of bounds index in cf-52-c", "cf-52-c", "2\n1 2\n1\n0 2\n"),
        # TestBitmasksCh4AndBinarySearchCh5Constraints (16)
        ("empty split average array", "split-array-with-same-average", "[[]]"),
        ("split average element above 10000", "split-array-with-same-average", "[[10001]]"),
        ("zero rows in cf-1006-f", "cf-1006-f", "0 1 0\n"),
        ("k above 1e18 in cf-1006-f", "cf-1006-f", "1 1 1000000000000000001\n0\n"),
        ("single element in max xor", "maximum-xor-of-subsequences", "[[5]]"),
        ("negative element in max xor", "maximum-xor-of-subsequences", "[[-1,2]]"),
        ("zero n in cf-1101-g", "cf-1101-g", "0\n"),
        ("element above 1e9 in cf-1101-g", "cf-1101-g", "1\n1000000001\n"),
        ("empty min moves ii", "minimum-moves-to-equal-array-elements-ii", "[[]]"),
        ("out of range min moves ii", "minimum-moves-to-equal-array-elements-ii", "[[1000000001]]"),
        ("mismatched min cost lengths", "minimum-cost-to-make-array-equal", "[[1,2],[1]]"),
        ("zero cost in min cost", "minimum-cost-to-make-array-equal", "[[1],[0]]"),
        ("zero value in cf-439-d", "cf-439-d", "1 1\n0\n5\n"),
        ("value above 1e9 in cf-439-d", "cf-439-d", "1 1\n1\n1000000001\n"),
        ("add cost above 10000 in cf-1355-e", "cf-1355-e", "1 10001 0 0\n5\n"),
        ("negative height in cf-1355-e", "cf-1355-e", "1 1 1 1\n-1\n"),
        # TestGraphsProblemConstraints (20)
        ("ragged grid in number-of-islands", "number-of-islands", '[[["1","0"],["1"]]]'),
        ("invalid cell in number-of-islands", "number-of-islands", '[[["2"]]]'),
        ("invalid value in rotting-oranges", "rotting-oranges", "[[[3]]]"),
        ("too tall grid in rotting-oranges", "rotting-oranges", "[[[0],[0],[0],[0],[0],[0],[0],[0],[0],[0],[0]]]"),
        ("non-square grid in shortest-path-in-binary-matrix", "shortest-path-in-binary-matrix", "[[[0,0]]]"),
        ("invalid cell in shortest-path-in-binary-matrix", "shortest-path-in-binary-matrix", "[[[2]]]"),
        ("same begin and end in word-ladder", "word-ladder", '["hit","hit",["hot"]]'),
        ("duplicate word in word-ladder", "word-ladder", '["hit","cog",["hot","hot"]]'),
        ("single room in keys-and-rooms", "keys-and-rooms", "[[[]]]"),
        ("duplicate key in keys-and-rooms", "keys-and-rooms", "[[[1,1],[]]]"),
        ("asymmetric matrix in number-of-provinces", "number-of-provinces", "[[[1,1],[0,1]]]"),
        ("zero diagonal in number-of-provinces", "number-of-provinces", "[[[0]]]"),
        ("duplicate prerequisite in course-schedule", "course-schedule", "[2,[[1,0],[1,0]]]"),
        ("out of range course in course-schedule", "course-schedule", "[2,[[2,0]]]"),
        ("self prerequisite in course-schedule-ii", "course-schedule-ii", "[2,[[0,0]]]"),
        ("duplicate prerequisite in course-schedule-ii", "course-schedule-ii", "[2,[[1,0],[1,0]]]"),
        ("self loop in is-graph-bipartite", "is-graph-bipartite", "[[[0],[]]]"),
        ("asymmetric adjacency in is-graph-bipartite", "is-graph-bipartite", "[[[1],[]]]"),
        ("unsorted neighbors in find-eventual-safe-states", "find-eventual-safe-states", "[[[2,1],[],[]]]"),
        ("duplicate neighbor in find-eventual-safe-states", "find-eventual-safe-states", "[[[1,1],[]]]"),
        # TestKruskalMstProblemConstraints (9)
        ("self loop in dsu-basics-practice", "dsu-basics-practice", "[3,[[0,0]]]"),
        ("duplicate edge in find-if-path-exists-in-graph", "find-if-path-exists-in-graph", "[3,[[0,1],[1,0]],0,2]"),
        ("disconnected graph in redundant-connection", "redundant-connection", "[[[1,2],[2,3],[3,4],[1,4],[2,4]]]"),
        ("duplicate member in cf-1167-c", "cf-1167-c", "3 1\n2 1 1\n"),
        ("self loop in kruskal-mst-practice", "kruskal-mst-practice", "[3,[[1,1,5]]]"),
        ("duplicate cable in number-of-operations-to-make-network-connected", "number-of-operations-to-make-network-connected", "[4,[[0,1],[1,0]]]"),
        ("duplicate point in min-cost-to-connect-all-points", "min-cost-to-connect-all-points", "[[[0,0],[0,0]]]"),
        ("disconnected graph in find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree", "find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree", "[3,[[0,1,1]]]"),
        ("self offer in cf-1095-f", "cf-1095-f", "2 1\n1 2\n1 1 5\n"),
    ]

    def test_all_97_negative_fixtures(self) -> None:
        cache: dict[str, object] = {}
        for name, slug, raw_input in self.FIXTURES:
            with self.subTest(name=name, slug=slug):
                ref_path = CONTENT_DIR / "problems" / slug / "reference.py"
                self.assertTrue(ref_path.is_file(), f"missing {ref_path}")
                mod = cache.get(slug)
                if mod is None:
                    mod = _load_module(ref_path, f"ref_{slug.replace('-', '_')}")
                    cache[slug] = mod
                validate = getattr(mod, "validate", None)
                self.assertIsNotNone(validate, f"{slug}/reference.py missing validate()")
                with self.assertRaises(ConstraintError):
                    validate(raw_input)


class TestRo26Checker(unittest.TestCase):
    """Ports all 35 test vectors from backend/internal/poleno/checkers_test.go."""

    def test_check_gardener_mars(self) -> None:
        checker_path = CONTENT_DIR / "problems" / "ro26-1a" / "checker.py"
        self.assertTrue(checker_path.is_file(), f"missing {checker_path}")
        mod = _load_module(checker_path, "checker_ro26_1a")
        check = mod.check

        sample1_in = "2\n2 2\n1 2\n2 1\n2 2\n1 2\n2 2\n"
        sample1_want = "YES\n1 1\n1 1\nNO\n"
        sample2_in = "1\n3 3\n2 7 6\n8 5 1\n4 3 9\n"
        sample2_want = "YES\n2 1\n3 3\n"
        rect_zero_in = "1\n2 3\n0 0 0\n0 0 0\n"
        rect_zero_want = "YES\n1 1\n1 1\n"
        rect_non_zero_in = "1\n2 3\n1 1 1\n1 1 1\n"
        same_row_in = "1\n2 2\n2 1\n2 1\n"
        same_row_want = "YES\n1 1\n1 2\n"
        same_col_in = "1\n2 2\n2 2\n1 1\n"
        same_col_want = "YES\n1 1\n2 1\n"

        cases = [
            ("exact sample 1", sample1_in, sample1_want, sample1_want, True),
            ("alternate self swap on stable grid", sample1_in, sample1_want, "YES\n2 2\n2 2\nNO\n", True),
            ("alternate swap of equal values", sample1_in, sample1_want, "YES\n1 2\n2 1\nNO\n", True),
            ("sample 2 reversed pair order", sample2_in, sample2_want, "YES\n3 3\n2 1\n", True),
            ("sample 2 wrong swap", sample2_in, sample2_want, "YES\n1 1\n2 2\n", False),
            ("self swap on unstable grid", sample2_in, sample2_want, "YES\n1 1\n1 1\n", False),
            ("same row swap", same_row_in, same_row_want, "YES\n1 1\n1 2\n", True),
            ("same column swap", same_col_in, same_col_want, "YES\n1 1\n2 1\n", True),
            ("false YES when official is NO", sample1_in, sample1_want, "YES\n1 1\n1 1\nYES\n1 1\n1 1\n", False),
            ("false NO when official is YES", sample2_in, sample2_want, "NO\n", False),
            ("lowercase yes rejected", sample2_in, sample2_want, "yes\n2 1\n3 3\n", False),
            ("non-square non-zero grid NO accepted", rect_non_zero_in, "NO\n", "NO\n", True),
            ("non-square non-zero grid YES rejected for official NO", rect_non_zero_in, "NO\n", "YES\n1 1\n1 1\n", False),
            ("non-square non-zero grid YES rejected for official YES", rect_non_zero_in, "YES\n1 1\n1 1\n", "YES\n1 1\n1 1\n", False),
            ("negative row coordinate", sample2_in, sample2_want, "YES\n-1 1\n3 3\n", False),
            ("negative column coordinate", sample2_in, sample2_want, "YES\n2 -1\n3 3\n", False),
            ("out of bounds zero row", sample2_in, sample2_want, "YES\n0 1\n3 3\n", False),
            ("out of bounds zero column", sample2_in, sample2_want, "YES\n2 0\n3 3\n", False),
            ("out of bounds high row", sample2_in, sample2_want, "YES\n4 1\n3 3\n", False),
            ("out of bounds high column", sample2_in, sample2_want, "YES\n2 1\n3 4\n", False),
            ("non-integer coordinate", sample2_in, sample2_want, "YES\n2 a\n3 3\n", False),
            ("truncated output", sample1_in, sample1_want, "YES\n1 1\n1 1\n", False),
            ("trailing token rejected", sample2_in, sample2_want, "YES\n2 1\n3 3\nextra\n", False),
            ("rectangular all-zero grid accepts any swap", rect_zero_in, rect_zero_want, "YES\n1 1\n2 3\n", True),
            ("missing coordinates", sample2_in, sample2_want, "YES\n2 1\n", False),
            ("malformed input q equals zero", "0\n", "", "", False),
            ("malformed input q negative", "-1\n", "", "", False),
            ("malformed input h equals zero", "1\n0 2\n", "NO\n", "NO\n", False),
            ("malformed input w equals zero", "1\n2 0\n", "NO\n", "NO\n", False),
            ("malformed input truncated grid", "1\n2 2\n1 2\n2\n", "NO\n", "NO\n", False),
            ("malformed expected missing verdict", sample2_in, "", "NO\n", False),
            ("malformed expected missing coordinates", sample2_in, "YES\n2 1\n", "YES\n2 1\n3 3\n", False),
            ("malformed expected invalid verdict", sample2_in, "MAYBE\n", "MAYBE\n", False),
            ("malformed input trailing token", sample2_in + "99\n", sample2_want, sample2_want, False),
            ("malformed expected trailing token", sample2_in, sample2_want + "extra\n", sample2_want, False),
        ]
        for name, raw_in, want, got, ok in cases:
            with self.subTest(name=name):
                self.assertEqual(check(raw_in, want, got), ok)


class TestRo231AChecker(unittest.TestCase):
    """Verifies ro23-1a custom checker accepts any valid three-part extreme split."""

    def test_check_ro23_1a(self) -> None:
        checker_path = CONTENT_DIR / "problems" / "ro23-1a" / "checker.py"
        self.assertTrue(checker_path.is_file(), f"missing {checker_path}")
        mod = _load_module(checker_path, "checker_ro23_1a")
        check = mod.check

        cases = [
            ("exact sample 1 middle largest", "petrvasiliyanna\n", "petr vasiliy anna", "petr vasiliy anna", True),
            ("exact sample 2 middle smallest", "petrannavasiliy\n", "petr anna vasiliy", "petr anna vasiliy", True),
            ("exact sample 4 all equal", "aaa\n", "a a a", "a a a", True),
            ("alternate split middle smallest", "petrvasiliyanna\n", "petr vasiliy anna", "p e trvasiliyanna", True),
            ("alternate split middle largest", "petrvasiliyanna\n", "petr vasiliy anna", "pe trvasiliyann a", True),
            ("alternate split sample 2", "petrannavasiliy\n", "petr anna vasiliy", "p e trannavasiliy", True),
            ("alternate equal boundary split", "abba\n", "a bb a", "ab b a", True),
            ("impossible sample accepted", "abc\n", ":(", ":(\n", True),
            ("impossible descending accepted", "cba\n", ":(\n", ":(", True),
            ("impossible rejects split", "abc\n", ":(", "a b c", False),
            ("impossible rejects trailing token", "abc\n", ":(", ":( extra", False),
            ("solvable rejects impossible", "petrvasiliyanna\n", "petr vasiliy anna", ":(", False),
            ("strictly increasing split rejected", "abcc\n", "ab c c", "a bc c", False),
            ("strictly decreasing split rejected", "cabba\n", "c a bba", "ca bb a", False),
            ("changed character rejected", "petrvasiliyanna\n", "petr vasiliy anna", "petr vasiliy anns", False),
            ("reordered pieces rejected", "petrvasiliyanna\n", "petr vasiliy anna", "anna vasiliy petr", False),
            ("missing character rejected", "petrvasiliyanna\n", "petr vasiliy anna", "petr vasiliy ann", False),
            ("two tokens output rejected", "petrvasiliyanna\n", "petr vasiliy anna", "petr vasiliyanna", False),
            ("four tokens output rejected", "petrvasiliyanna\n", "petr vasiliy anna", "petr vasiliy an na", False),
            ("empty output rejected", "petrvasiliyanna\n", "petr vasiliy anna", "", False),
            ("trailing token output rejected", "aaa\n", "a a a", "a a a extra", False),
            ("malformed empty input rejected", "", ":(", ":(", False),
            ("malformed short input rejected", "ab\n", ":(", ":(", False),
            ("malformed trailing input token rejected", "aaa bbb\n", "a a a", "a a a", False),
            ("malformed empty expected rejected", "aaa\n", "", "a a a", False),
            ("malformed two-token expected rejected", "aaa\n", "a aa", "a a a", False),
            ("malformed four-token expected rejected", "aaaa\n", "a a a a", "a a aa", False),
        ]
        for name, raw_in, want, got, ok in cases:
            with self.subTest(name=name):
                self.assertEqual(check(raw_in, want, got), ok)


class TestRo231CChecker(unittest.TestCase):
    """Verifies ro23-1c custom checker accepts any valid shortest gcd-graph path."""

    def test_check_ro23_1c(self) -> None:
        checker_path = CONTENT_DIR / "problems" / "ro23-1c" / "checker.py"
        self.assertTrue(checker_path.is_file(), f"missing {checker_path}")
        mod = _load_module(checker_path, "checker_ro23_1c")
        check = mod.check

        sample1_in = "7\n2 14 9 6 8 15 11\n5 6\n"
        sample1_want = "3\n5 4 6\n"
        sample2_in = "7\n2 14 9 6 8 15 11\n5 7\n"
        alt_in = "4\n2 6 10 15\n1 4\n"
        alt_want = "3\n1 2 4\n"
        coprime_in = "4\n2 6 7 15\n1 4\n"

        cases = [
            ("exact sample 1", sample1_in, sample1_want, "3\n5 4 6\n", True),
            ("exact sample 2 impossible", sample2_in, "-1\n", "-1\n", True),
            ("trivial single vertex s equals t", "1\n1\n1 1\n", "1\n1\n", "1\n1\n", True),
            ("canonical shortest path on alt graph", alt_in, alt_want, "3\n1 2 4\n", True),
            ("alternate shortest path 1 3 4 vs 1 2 4", alt_in, alt_want, "3\n1 3 4\n", True),
            ("single line whitespace formatting accepted", alt_in, alt_want, "3 1 3 4", True),
            ("impossible rejects path output", sample2_in, "-1\n", "2\n5 7\n", False),
            ("impossible rejects trailing token", sample2_in, "-1\n", "-1 0\n", False),
            ("impossible rejects empty output", sample2_in, "-1\n", "", False),
            ("solvable rejects minus one", alt_in, alt_want, "-1\n", False),
            ("non-shortest valid path rejected", alt_in, alt_want, "4\n1 2 3 4\n", False),
            ("too short claimed path rejected", alt_in, alt_want, "2\n1 4\n", False),
            ("repeated vertex rejected", alt_in, alt_want, "3\n1 1 4\n", False),
            ("coprime edge rejected", coprime_in, alt_want, "3\n1 3 4\n", False),
            ("wrong start vertex rejected", alt_in, alt_want, "3\n2 3 4\n", False),
            ("wrong end vertex rejected", alt_in, alt_want, "3\n1 2 3\n", False),
            ("reversed path rejected", alt_in, alt_want, "3\n4 2 1\n", False),
            ("zero vertex index rejected", alt_in, alt_want, "3\n1 0 4\n", False),
            ("high vertex index rejected", alt_in, alt_want, "3\n1 5 4\n", False),
            ("negative vertex index rejected", alt_in, alt_want, "3\n1 -2 4\n", False),
            ("truncated output rejected", alt_in, alt_want, "3\n1 2\n", False),
            ("empty output rejected", alt_in, alt_want, "", False),
            ("non-integer length rejected", alt_in, alt_want, "abc\n1 2 4\n", False),
            ("non-integer vertex rejected", alt_in, alt_want, "3\n1 x 4\n", False),
            ("trailing token in output rejected", alt_in, alt_want, "3\n1 2 4 99\n", False),
            ("malformed empty input rejected", "", "-1\n", "-1\n", False),
            ("malformed input n zero rejected", "0\n1 1\n", "-1\n", "-1\n", False),
            ("malformed input non-positive weight rejected", "2\n2 0\n1 2\n", "-1\n", "-1\n", False),
            ("malformed input truncated weights rejected", "3\n2 6\n", "-1\n", "-1\n", False),
            ("malformed input missing t rejected", "2\n2 6\n1\n", "-1\n", "-1\n", False),
            ("malformed input s out of bounds rejected", "2\n2 4\n0 2\n", "2\n1 2\n", "2\n1 2\n", False),
            ("malformed input t out of bounds rejected", "2\n2 4\n1 3\n", "2\n1 2\n", "2\n1 2\n", False),
            ("malformed input trailing token rejected", alt_in + "99\n", alt_want, alt_want, False),
            ("malformed expected empty rejected", alt_in, "", alt_want, False),
            ("malformed expected impossible trailing token rejected", sample2_in, "-1 2\n", "-1\n", False),
            ("malformed expected zero length rejected", alt_in, "0\n", "0\n", False),
            ("malformed expected length above n rejected", alt_in, "5\n1 2 3 4 1\n", alt_want, False),
            ("malformed expected truncated path rejected", alt_in, "3\n1 2\n", alt_want, False),
            ("malformed expected trailing token rejected", alt_in, alt_want + "99\n", alt_want, False),
        ]
        for name, raw_in, want, got, ok in cases:
            with self.subTest(name=name):
                self.assertEqual(check(raw_in, want, got), ok)


class TestRo231DChecker(unittest.TestCase):
    """Verifies ro23-1d custom checker validates optimal plans for u=1 and exact pairs for u=2."""

    def test_check_ro23_1d(self) -> None:
        checker_path = CONTENT_DIR / "problems" / "ro23-1d" / "checker.py"
        self.assertTrue(checker_path.is_file(), f"missing {checker_path}")
        mod = _load_module(checker_path, "checker_ro23_1d")
        check = mod.check

        sample1_in = "3 1\n1\n2\n7\n"
        sample1_want = "1 1\n#\n1 2\n##\n3 3\n.#.\n###\n###\n"
        sample2_in = "3 2\n1000000007\n1\n2\n7\n"
        sample2_want = "4 1\n6 2\n12 22\n"
        n7_in = "1 1\n7\n"
        n7_want = "3 3\n###\n###\n#..\n"
        n8_in = "1 1\n8\n"
        n8_want = "3 3\n###\n###\n##.\n"

        cases = [
            ("u=1 exact sample 1", sample1_in, sample1_want, sample1_want, True),
            (
                "u=1 rotated and shifted optimal sample 1",
                sample1_in,
                sample1_want,
                "1 1\n#\n2 1\n#\n#\n3 3\n###\n###\n#..\n",
                True,
            ),
            (
                "u=1 alternate bounding box 2x4 for n=7",
                n7_in,
                n7_want,
                "2 4\n####\n###.\n",
                True,
            ),
            (
                "u=1 rotated bounding box 4x2 for n=7",
                n7_in,
                n7_want,
                "4 2\n##\n##\n##\n.#\n",
                True,
            ),
            ("u=1 exact 3x3 for n=8", n8_in, n8_want, n8_want, True),
            ("u=1 alternate bounding box 2x4 for n=8", n8_in, n8_want, "2 4\n####\n####\n", True),
            ("u=1 rotated bounding box 4x2 for n=8", n8_in, n8_want, "4 2\n##\n##\n##\n##\n", True),
            ("u=1 shifted corner 3x3 for n=8", n8_in, n8_want, "3 3\n.##\n###\n###\n", True),
            ("u=1 perfect square n=4", "1 1\n4\n", "2 2\n##\n##\n", "2 2\n##\n##\n", True),
            ("u=1 h*(h+1) branch n=5 rotated", "1 1\n5\n", "2 3\n###\n##.\n", "3 2\n.#\n##\n##\n", True),
            ("u=1 non-minimal perimeter bounding box rejected", "1 1\n4\n", "2 2\n##\n##\n", "1 4\n####\n", False),
            ("u=1 bounding box area below n rejected", n7_in, n7_want, "1 5\n#####\n", False),
            ("u=1 notched plan with extra perimeter rejected", n7_in, n7_want, "2 4\n####\n#.##\n", False),
            ("u=1 disconnected plan rejected", n7_in, n7_want, "3 3\n#.#\n.##\n###\n", False),
            ("u=1 plan with interior hole rejected", n8_in, n8_want, "3 3\n###\n#.#\n###\n", False),
            ("u=1 wrong cell count too many rejected", n7_in, n7_want, "3 3\n###\n###\n##.\n", False),
            ("u=1 wrong cell count too few rejected", n7_in, n7_want, "3 3\n###\n###\n...\n", False),
            ("u=1 wrong row width rejected", n7_in, n7_want, "3 3\n###\n##\n##.\n", False),
            ("u=1 invalid grid character rejected", n7_in, n7_want, "3 3\n###\n###\n#x.\n", False),
            ("u=1 zero height rejected", n7_in, n7_want, "0 3\n", False),
            ("u=1 zero width rejected", n7_in, n7_want, "3 0\n", False),
            ("u=1 truncated rows rejected", n7_in, n7_want, "3 3\n###\n###\n", False),
            ("u=1 empty output rejected", n7_in, n7_want, "", False),
            ("u=1 trailing token in output rejected", "1 1\n1\n", "1 1\n#\n", "1 1\n#\nextra\n", False),
            ("u=2 exact sample 2", sample2_in, sample2_want, sample2_want, True),
            ("u=2 wrong perimeter rejected", sample2_in, sample2_want, "4 1\n6 2\n14 22\n", False),
            ("u=2 wrong count rejected", sample2_in, sample2_want, "4 1\n6 2\n12 21\n", False),
            ("u=2 truncated output rejected", sample2_in, sample2_want, "4 1\n6 2\n12\n", False),
            ("u=2 non-integer token rejected", sample2_in, sample2_want, "4 1\n6 2\n12 abc\n", False),
            ("u=2 trailing token in output rejected", sample2_in, sample2_want, sample2_want + "0\n", False),
            ("malformed empty input rejected", "", "", "", False),
            ("malformed input t zero rejected", "0 1\n", "", "", False),
            ("malformed input invalid u rejected", "1 3\n1\n", "1 1\n#\n", "1 1\n#\n", False),
            ("malformed u=1 input n zero rejected", "1 1\n0\n", "1 1\n#\n", "1 1\n#\n", False),
            ("malformed u=1 input trailing token rejected", "1 1\n1\n2\n", "1 1\n#\n", "1 1\n#\n", False),
            ("malformed u=1 expected bad dimensions rejected", n7_in, "0 3\n", n7_want, False),
            ("malformed u=1 expected truncated rows rejected", n7_in, "3 3\n###\n", n7_want, False),
            ("malformed u=1 expected trailing token rejected", "1 1\n1\n", "1 1\n#\nextra\n", "1 1\n#\n", False),
            ("malformed u=2 input mod <= 1 rejected", "1 2\n1\n1\n", "4 1\n", "4 1\n", False),
            ("malformed u=2 input n zero rejected", "1 2\n1000000007\n0\n", "4 1\n", "4 1\n", False),
            ("malformed u=2 input trailing token rejected", sample2_in + "9\n", sample2_want, sample2_want, False),
            ("malformed u=2 expected truncated rejected", sample2_in, "4 1\n6 2\n12\n", sample2_want, False),
            ("malformed u=2 expected trailing token rejected", sample2_in, sample2_want + "9\n", sample2_want, False),
        ]
        for name, raw_in, want, got, ok in cases:
            with self.subTest(name=name):
                self.assertEqual(check(raw_in, want, got), ok)


class TestRo241AChecker(unittest.TestCase):
    """Verifies ro24-1a custom checker accepts any optimal string with four distinct letter counts."""

    def test_check_ro24_1a(self) -> None:
        checker_path = CONTENT_DIR / "problems" / "ro24-1a" / "checker.py"
        self.assertTrue(checker_path.is_file(), f"missing {checker_path}")
        mod = _load_module(checker_path, "checker_ro24_1a")
        check = mod.check

        s1_in = "7\nabacaba\n"
        s2_in = "12\nabacababaddd\n"

        cases = [
            ("exact sample 1 zero edits", s1_in, "abacaba", "abacaba", True),
            ("exact sample 2 one edit", s2_in, "abacababadda", "abacababadda", True),
            ("alternate optimal sample 2 change c to d", s2_in, "abacababadda", "abadababaddd", True),
            ("alternate optimal sample 2 change d to b", s2_in, "abacababadda", "abacabababdd", True),
            ("alternate optimal n=6 all a", "6\naaaaaa\n", "cddaaa", "aaabbc", True),
            ("alternate optimal n=6 ties broken differently", "6\naabbcc\n", "cabbcc", "aaabcc", True),
            ("impossible n=1 accepted", "1\na\n", ":(", ":(\n", True),
            ("impossible n=5 boundary accepted", "5\naabbc\n", ":(", ":(", True),
            ("impossible n=5 rejects string", "5\naabbc\n", ":(", "aabbc", False),
            ("solvable n=6 rejects impossible", "6\naaabbc\n", "aaabbc", ":(", False),
            ("suboptimal edit cost 1 vs 0 rejected", s1_in, "abacaba", "abadaba", False),
            ("suboptimal edit cost 2 vs 1 rejected", s2_in, "abacababadda", "bbacababadda", False),
            ("tied counts zero edits rejected", s2_in, "abacababadda", "abacababaddd", False),
            ("tied counts one edit rejected", "6\naabbcc\n", "cabbcc", "aabbcd", False),
            ("output too short rejected", s1_in, "abacaba", "abacab", False),
            ("output too long rejected", s1_in, "abacaba", "abacabaa", False),
            ("invalid alphabet uppercase rejected", s1_in, "abacaba", "Abacaba", False),
            ("invalid alphabet letter e rejected", s1_in, "abacaba", "abaeaba", False),
            ("invalid alphabet digit rejected", s1_in, "abacaba", "aba1aba", False),
            ("empty output rejected", s1_in, "abacaba", "", False),
            ("trailing token in output rejected", s1_in, "abacaba", "abacaba extra", False),
            ("malformed empty input rejected", "", ":(", ":(", False),
            ("malformed input missing string rejected", "7\n", "abacaba", "abacaba", False),
            ("malformed input trailing token rejected", "7\nabacaba extra\n", "abacaba", "abacaba", False),
            ("malformed input non-integer n rejected", "abc\nabacaba\n", "abacaba", "abacaba", False),
            ("malformed input negative n rejected", "-7\nabacaba\n", "abacaba", "abacaba", False),
            ("malformed input zero n rejected", "0\na\n", ":(", ":(", False),
            ("malformed input length mismatch rejected", "8\nabacaba\n", "abacaba", "abacaba", False),
            ("malformed expected empty rejected", s1_in, "", "abacaba", False),
            ("malformed expected trailing token rejected", s1_in, "abacaba extra", "abacaba", False),
            ("malformed expected impossible on n>=6 rejected", "6\naaabbc\n", ":(", ":(", False),
            ("malformed expected non-sad on n<6 rejected", "5\naabbc\n", "aabbc", ":(", False),
            ("malformed expected wrong length rejected", s1_in, "abacab", "abacaba", False),
            ("malformed expected invalid alphabet rejected", s1_in, "abaeaba", "abacaba", False),
        ]
        for name, raw_in, want, got, ok in cases:
            with self.subTest(name=name):
                self.assertEqual(check(raw_in, want, got), ok)


class TestCourseScheduleIIChecker(unittest.TestCase):
    """Verifies course-schedule-ii custom checker accepts any valid topological order."""

    def test_check_course_schedule_ii(self) -> None:
        checker_path = CONTENT_DIR / "problems" / "course-schedule-ii" / "checker.py"
        self.assertTrue(checker_path.is_file(), f"missing {checker_path}")
        mod = _load_module(checker_path, "checker_course_schedule_ii")
        check = mod.check

        diamond_in = "[4,[[1,0],[2,0],[3,1],[3,2]]]"
        diamond_want = "[0, 1, 2, 3]"
        cycle_in = "[2,[[1,0],[0,1]]]"
        cycle_want = "[]"

        cases = [
            ("exact canonical order", diamond_in, diamond_want, "[0, 1, 2, 3]", True),
            ("alternate valid topological order", diamond_in, diamond_want, "[0, 2, 1, 3]", True),
            ("violates prerequisite order", diamond_in, diamond_want, "[0, 3, 1, 2]", False),
            ("reversed order rejected", diamond_in, diamond_want, "[3, 2, 1, 0]", False),
            ("duplicate course rejected", diamond_in, diamond_want, "[0, 1, 2, 2]", False),
            ("missing course rejected", diamond_in, diamond_want, "[0, 1, 2]", False),
            ("out of range course rejected", diamond_in, diamond_want, "[0, 1, 2, 4]", False),
            ("boolean item rejected", "[2,[[1,0]]]", "[0, 1]", "[False, True]", False),
            ("impossible returns empty list", cycle_in, cycle_want, "[]", True),
            ("impossible rejects non-empty list", cycle_in, cycle_want, "[0, 1]", False),
            ("solvable rejects empty list", diamond_in, diamond_want, "[]", False),
            ("malformed literal rejected", diamond_in, diamond_want, "not a list", False),
            ("malformed input non-list prerequisites", "[2, 99]", "[0, 1]", "[0, 1]", False),
            ("malformed input bad pair length", "[2, [[1]]]", "[0, 1]", "[0, 1]", False),
            ("malformed input out-of-range course in pair", "[2, [[5, 0]]]", "[0, 1]", "[0, 1]", False),
            ("malformed input bool course in pair", "[2, [[True, 0]]]", "[0, 1]", "[0, 1]", False),
        ]
        for name, raw_in, want, got, ok in cases:
            with self.subTest(name=name):
                self.assertEqual(check(raw_in, want, got), ok)


class TestLC1489Checker(unittest.TestCase):
    """Verifies LC 1489 custom checker compares critical and pseudo-critical sets accurately."""

    def test_check_lc1489(self) -> None:
        checker_path = (
            CONTENT_DIR
            / "problems"
            / "find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree"
            / "checker.py"
        )
        self.assertTrue(checker_path.is_file(), f"missing {checker_path}")
        mod = _load_module(checker_path, "checker_lc1489")
        check = mod.check

        raw_in = "[5,[[0,1,1],[1,2,1],[2,3,2],[0,3,2],[0,4,3],[3,4,3],[1,4,6]]]"
        want = "[[0, 1], [2, 3, 4, 5]]"
        cases = [
            ("exact match", want, "[[0, 1], [2, 3, 4, 5]]", True),
            ("reordered inner lists", want, "[[1, 0], [5, 3, 4, 2]]", True),
            ("swapped groups rejected", want, "[[2, 3, 4, 5], [0, 1]]", False),
            ("duplicate index rejected", want, "[[0, 0, 1], [2, 3, 4, 5]]", False),
            ("boolean index rejected", want, "[[False, True], [2, 3, 4, 5]]", False),
            ("negative index rejected", want, "[[-1, 1], [2, 3, 4, 5]]", False),
            ("wrong outer length rejected", want, "[[0, 1]]", False),
            ("malformed literal rejected", want, "not-a-list", False),
            ("missing edge rejected", want, "[[0, 1], [2, 3, 4]]", False),
        ]
        for name, exp, got, ok in cases:
            with self.subTest(name=name):
                self.assertEqual(check(raw_in, exp, got), ok)


class TestGraphHiddenPayloadBudget(unittest.TestCase):
    """Ensures generated hidden test suites stay below runner MAX_BODY_BYTES (2 MiB)."""

    RUNNER_MAX_BODY_BYTES = 2 * 1024 * 1024
    GRAPH_SLUGS = (
        "number-of-islands",
        "rotting-oranges",
        "shortest-path-in-binary-matrix",
        "word-ladder",
        "keys-and-rooms",
        "number-of-provinces",
        "course-schedule",
        "course-schedule-ii",
        "is-graph-bipartite",
        "find-eventual-safe-states",
        "dsu-basics-practice",
        "find-if-path-exists-in-graph",
        "redundant-connection",
        "cf-1167-c",
        "kruskal-mst-practice",
        "number-of-operations-to-make-network-connected",
        "min-cost-to-connect-all-points",
        "find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree",
        "cf-1095-f",
    )

    def test_graph_hidden_suites_fit_runner_body_limit(self) -> None:
        max_code = "x" * 100_000
        for slug in self.GRAPH_SLUGS:
            problem_dir = CONTENT_DIR / "problems" / slug
            problem = json.loads((problem_dir / "problem.json").read_text(encoding="utf-8"))
            spec = problem["spec"]
            mode = spec["mode"]
            self.assertIn(mode, ("call", "stdio"))
            checker_code = (
                (problem_dir / "checker.py").read_text(encoding="utf-8")
                if spec.get("checker")
                else None
            )
            mod = _load_module(
                problem_dir / "reference.py",
                f"payload_{slug.replace('-', '_')}",
            )
            for seed in (1, 0xFFFFFFFF):
                cases = mod.generate_hidden(seed)
                run_body = json.dumps(
                    {
                        "code": max_code,
                        "spec": spec,
                        "inputs": cases,
                        "timeoutSec": 3,
                        "stopOnError": True,
                    }
                ).encode("utf-8")
                items = []
                if mode == "call":
                    self.assertEqual(spec.get("check", "return"), "return")
                    method_name = spec["method"]
                    for raw in cases:
                        args = ast.literal_eval(raw)
                        expected = repr(getattr(mod.Solution(), method_name)(*args))
                        items.append({"input": raw, "expected": expected, "output": expected})
                else:
                    for raw in cases:
                        buf = io.StringIO()
                        old_stdin = sys.stdin
                        sys.stdin = io.TextIOWrapper(
                            io.BytesIO(raw.encode("utf-8")), encoding="utf-8"
                        )
                        try:
                            with contextlib.redirect_stdout(buf):
                                mod.solve()
                        finally:
                            sys.stdin = old_stdin
                        expected = buf.getvalue()
                        items.append({"input": raw, "expected": expected, "output": expected})
                check_payload: dict[str, object] = {"spec": spec, "items": items}
                if checker_code is not None:
                    check_payload["checkerCode"] = checker_code
                check_body = json.dumps(check_payload).encode("utf-8")
                with self.subTest(slug=slug, seed=seed):
                    self.assertLess(len(run_body), self.RUNNER_MAX_BODY_BYTES)
                    self.assertLess(len(check_body), self.RUNNER_MAX_BODY_BYTES)


class TestGenHelpers(unittest.TestCase):
    """Verifies Mulberry32 bit-for-bit parity with Go sets.Mulberry32 and gen.py helpers."""

    def test_mulberry32_matches_go(self) -> None:
        cases = [
            (
                "seed 1",
                1,
                [
                    "0.6270739405881613",
                    "0.002735721180215478",
                    "0.5274470399599522",
                    "0.9810509674716741",
                    "0.9683778982143849",
                ],
                [8, 9, 4, 3, 2, 6, 10, 5, 1, 7],
                [10, -1, 0, -8, -2],
            ),
            (
                "seed MaxUint32",
                0xFFFFFFFF,
                [
                    "0.8964226141106337",
                    "0.189478256739676",
                    "0.7156526781618595",
                    "0.9440599093213677",
                    "0.8452364315744489",
                ],
                [4, 1, 10, 5, 3, 8, 7, 6, 2, 9],
                [10, 8, -7, -3, 5],
            ),
        ]
        for name, seed, want_vals, want_perm, want_dist in cases:
            with self.subTest(name=name):
                rng = Mulberry32(seed)
                self.assertEqual([repr(rng()) for _ in range(5)], want_vals)
                rng2 = Mulberry32(seed)
                self.assertEqual(Permutation(rng2, 10), want_perm)
                self.assertEqual(Distinct(rng2, 5, -10, 10), want_dist)

    def test_gen_utilities(self) -> None:
        rng = Mulberry32(1)
        self.assertEqual(From(4, lambda i: i * 2), [0, 2, 4, 6])
        self.assertEqual(Span(2, 5), [2, 3, 4, 5])
        self.assertEqual(Join([1, -2, 3]), "1 -2 3")
        self.assertEqual(Lines(["a", "b"]), "a\nb\n")
        self.assertEqual(Tests(["1\n", "2\n"]), "2\n1\n2\n")
        self.assertEqual(Call([1, -2, 30], "ab"), '[[1,-2,30],"ab"]')
        self.assertEqual(Call(True, False, None), "[True,False,None]")
        self.assertEqual(Calls([[1], [2, 3]]), ["[1]", "[2,3]"])
        nums = List(rng, 6, 1, 10)
        self.assertEqual(len(nums), 6)
        self.assertTrue(all(1 <= x <= 10 for x in nums))
        sampled = Sample(rng, 4, 1, 10)
        self.assertEqual(len(sampled), 4)
        self.assertEqual(len(set(sampled)), 4)
        shuffled = Shuffle(rng, [1, 2, 3, 4])
        self.assertEqual(sorted(shuffled), [1, 2, 3, 4])
        self.assertEqual(len(RandomText(rng, 5, "abc")), 5)
        self.assertEqual(len(Repeat(3, lambda: Between(rng, 0, 9))), 3)
        self.assertEqual(PathShape(4), [-1, 0, 1, 2])
        self.assertEqual(StarShape(4), [-1, 0, 0, 0])
        self.assertEqual(ChainWithLeaves(5), [-1, 0, 1, 0, 1])
        self.assertEqual(HeapShape(5), [-1, 0, 0, 1, 1])
        self.assertEqual(len(RandomShape(rng, 6)), 6)
        self.assertEqual(len(RandomBinaryShape(rng, 6)), 6)
        lbl = Labels(rng, 4, 0, True)
        self.assertEqual(lbl[0], 0)
        self.assertEqual(sorted(lbl), [0, 1, 2, 3])
        self.assertEqual(len(ParentsOf(PathShape(4), lbl)), 4)
        self.assertEqual(len(TreeEdges(rng, PathShape(5), 1, False)), 4)
        self.assertEqual(len(StarEdges(rng, 5, 1)), 4)
        self.assertEqual(len(ShuffleEdges(rng, [[1, 2], [2, 3]], True)), 2)


class TestTopkaRangeAndChecker(unittest.TestCase):
    """Verifies topka-range-and-practice checker compares 60-bit integer lists exactly."""

    def test_check_exact_60_bit_int_list(self) -> None:
        checker_path = CONTENT_DIR / "problems" / "topka-range-and-practice" / "checker.py"
        self.assertTrue(checker_path.is_file(), f"missing {checker_path}")
        mod = _load_module(checker_path, "checker_topka_range_and_practice")
        check = mod.check

        hi = (1 << 60) - 1
        cases = [
            ("exact 60-bit max match", "", f"[{hi}]", f"[{hi}]", True),
            ("exact 2^60 match", "", f"[{1 << 60}]", f"[{1 << 60}]", True),
            ("60-bit off by one rejected", "", f"[{hi}]", f"[{hi - 1}]", False),
            ("2^53 off by one rejected", "", f"[{1 << 53}]", f"[{(1 << 53) + 1}]", False),
            ("bool element rejected", "", "[1]", "[True]", False),
            ("float element rejected", "", "[12]", "[12.0]", False),
            ("tuple rejected", "", "[12]", "(12,)", False),
            ("wrong list length rejected", "", "[1]", "[1, 2]", False),
            ("malformed text rejected", "", "[1]", "not a list", False),
            ("unhashable set literal rejected", "", "[0]", "{[1]}", False),
            ("unhashable dict literal rejected", "", "[0]", "{[1]: 2}", False),
            ("complex overflow literal rejected", "", "[0]", f"[{'1' + '0' * 309}+1j]", False),
        ]
        for name, raw_input, expected, output, want_ok in cases:
            with self.subTest(name=name):
                self.assertEqual(check(raw_input, expected, output), want_ok)


if __name__ == "__main__":
    unittest.main()
