# === SLUG: cf-1821-a ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 20_000)):
        r.Word("0123456789?", 1, 5)
    r.End()


# === SLUG: cf-1743-a ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 200)):
        n = r.Int(1, 8)
        # The statement gives the digits in increasing order.
        last = -1
        for _ in range(n):
            last = r.Int(last + 1, 9)
    r.End()


# === SLUG: cf-629-a ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 100)
    for _ in range(n):
        line = r.Word(".C", 1)
        Need(len(line) == n)
    r.End()


# === SLUG: cf-1674-b ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 650)):
        s = r.Word("abcdefghijklmnopqrstuvwxyz", 2, 2)
        Need(s[0] != s[1])
    r.End()


# === SLUG: number-of-good-pairs ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100, 1, 100)


# === SLUG: letter-case-permutation ===
def validate(raw_input: str) -> None:
    from constraints import ALNUM, Str, parse_call_args

    args = parse_call_args(raw_input, 1)
    Str(args[0], ALNUM, 1, 12)


# === SLUG: subsets ===
def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    nums = Ints(args[0], 1, 10, -10, 10)
    Need(len(set(nums)) == len(nums))


# === SLUG: permutations ===
def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    nums = Ints(args[0], 1, 6, -10, 10)
    Need(len(set(nums)) == len(nums))


# === SLUG: combinations ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    top = Int(args[0], 1, 20)
    Int(args[1], 1, top)


# === SLUG: letter-combinations-of-a-phone-number ===
def validate(raw_input: str) -> None:
    from constraints import Str, parse_call_args

    args = parse_call_args(raw_input, 1)
    Str(args[0], "23456789", 1, 4)


# === SLUG: subsets-ii ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 10, -10, 10)


# === SLUG: permutations-ii ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 8, -10, 10)


# === SLUG: combination-sum ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    a = Ints(args[0], 1, 30, 2, 40)
    Need(len(set(a)) == len(a))
    goal = Int(args[1], 1, 40)
    # The statement guarantees fewer than 150 combinations.
    dp = [0] * (goal + 1)
    dp[0] = 1
    for x in a:
        for s in range(x, goal + 1):
            dp[s] += dp[s - x]
    Need(dp[goal] < 150)


# === SLUG: generate-parentheses ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 8)


# === SLUG: cf-1097-b ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 15)):
        r.Int(1, 180)
    r.End()


# === SLUG: next-permutation ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100, 0, 100)


# === SLUG: unique-paths ===
def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    rows = Int(args[0], 1, 100)
    cols = Int(args[1], 1, 100)
    k = min(rows, cols) - 1
    rest = rows + cols - 2 - k
    paths = 1
    # The statement guarantees at most 2 * 10^9 paths.
    for i in range(1, k + 1):
        paths = paths * (rest + i) // i
        Need(paths <= 2_000_000_000)


# === SLUG: permutation-sequence ===
def validate(raw_input: str) -> None:
    import math
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    size = Int(args[0], 1, 9)
    Int(args[1], 1, math.factorial(size))


# === SLUG: n-queens ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 9)
