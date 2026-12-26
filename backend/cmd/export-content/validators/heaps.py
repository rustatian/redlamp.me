# === SLUG: time-needed-to-buy-tickets ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    tickets = Ints(args[0], 1, 100, 1, 100)
    Int(args[1], 0, len(tickets) - 1)


# === SLUG: number-of-students-unable-to-eat-lunch ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    students = Ints(args[0], 1, 100, 0, 1)
    Ints(args[1], len(students), len(students), 0, 1)


# === SLUG: cf-1579-e1 ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 1_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        total += n
        Need(total <= 200_000)
        seen = [False] * (n + 1)
        for _ in range(n):
            x = r.Int(1, n)
            Need(not seen[x])
            seen[x] = True
    r.End()


# === SLUG: find-the-winner-of-the-circular-game ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    m = Int(args[0], 1, 500)
    Int(args[1], 1, m)


# === SLUG: reveal-cards-in-increasing-order ===
def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    deck = Ints(args[0], 1, 1_000, 1, 1_000_000)
    Need(len(set(deck)) == len(deck))


# === SLUG: last-stone-weight ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 30, 1, 1_000)


# === SLUG: final-array-state-after-k-multiplication-operations-i ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 3)
    Ints(args[0], 1, 100, 1, 100)
    Int(args[1], 1, 10)
    Int(args[2], 1, 5)


# === SLUG: cf-1800-c2 ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(0, 1_000_000_000)
    r.End()


# === SLUG: kth-largest-element-in-an-array ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 100_000, -10_000, 10_000)
    Int(args[1], 1, len(nums))


# === SLUG: top-k-frequent-words ===
def validate(raw_input: str) -> None:
    from constraints import Int, Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    words = args[0]
    Need(isinstance(words, (list, tuple)) and 1 <= len(words) <= 500)
    unique: set[str] = set()
    for w in words:
        unique.add(Str(w, "abcdefghijklmnopqrstuvwxyz", 1, 10))
    Int(args[1], 1, len(unique))


# === SLUG: sliding-window-maximum ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 100_000, -10_000, 10_000)
    Int(args[1], 1, len(nums))


# === SLUG: longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 100_000, 1, 1_000_000_000)
    Int(args[1], 0, 1_000_000_000)


# === SLUG: continuous-subarrays ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 1, 1_000_000_000)


# === SLUG: maximum-number-of-robots-within-budget ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 3)
    charge = Ints(args[0], 1, 50_000, 1, 100_000)
    Ints(args[1], len(charge), len(charge), 1, 100_000)
    Int(args[2], 1, 1_000_000_000_000_000)


# === SLUG: kth-smallest-element-in-a-sorted-matrix ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    matrix = args[0]
    Need(isinstance(matrix, (list, tuple)) and 1 <= len(matrix) <= 300)
    n = len(matrix)
    grid = [Ints(row, n, n, -1_000_000_000, 1_000_000_000) for row in matrix]
    for i, row in enumerate(grid):
        for j, x in enumerate(row):
            Need((j == 0 or row[j - 1] <= x) and (i == 0 or grid[i - 1][j] <= x))
    Int(args[1], 1, n * n)


# === SLUG: maximum-subsequence-score ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 3)
    a = Ints(args[0], 1, 100_000, 0, 100_000)
    Ints(args[1], len(a), len(a), 0, 100_000)
    Int(args[2], 1, len(a))


# === SLUG: cf-1526-c2 ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 200_000)
    for _ in range(n):
        r.Signed(-1_000_000_000, 1_000_000_000)
    r.End()


# === SLUG: single-threaded-cpu ===
def validate(raw_input: str) -> None:
    from constraints import Pairs, parse_call_args

    args = parse_call_args(raw_input, 1)
    Pairs(args[0], 1, 100_000, 1, 1_000_000_000)


# === SLUG: total-cost-to-hire-k-workers ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 3)
    costs = Ints(args[0], 1, 100_000, 1, 100_000)
    Int(args[1], 1, len(costs))
    Int(args[2], 1, len(costs))


# === SLUG: cf-1744-c ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        c = r.Word("ryg", 1, 1)
        s = r.Word("ryg", 1)
        total += n
        Need(len(s) == n and total <= 200_000 and "g" in s and c in s)
    r.End()


# === SLUG: maximum-sum-circular-subarray ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 30_000, -30_000, 30_000)


# === SLUG: jump-game-vi ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 100_000, -10_000, 10_000)
    Int(args[1], 1, 100_000)


# === SLUG: cf-1941-e ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 1_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 100)
        m = r.Int(3, 200_000)
        r.Int(1, n)
        r.Int(1, m)
        total += n * m
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(0, 0)
            for _ in range(m - 2):
                r.Int(0, 1_000_000)
            r.Int(0, 0)
    r.End()


# === SLUG: shortest-subarray-with-sum-at-least-k ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 100_000, -100_000, 100_000)
    Int(args[1], 1, 1_000_000_000)
