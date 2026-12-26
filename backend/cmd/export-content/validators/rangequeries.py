# === SLUG: fruits-into-baskets-iii ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 2)
    fruits = Ints(args[0], 1, 100_000, 1, 1_000_000_000)
    n = len(fruits)
    Ints(args[1], n, n, 1, 1_000_000_000)


# === SLUG: peaks-in-array ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 3, 100_000, 1, 100_000)
    n = len(nums)
    raw_queries = args[1]
    Need(isinstance(raw_queries, (list, tuple)) and 1 <= len(raw_queries) <= 100_000)
    for item in raw_queries:
        Need(isinstance(item, (list, tuple)) and len(item) == 3)
        tp = Int(item[0], 1, 2)
        if tp == 1:
            lo = Int(item[1], 0, n - 1)
            Int(item[2], lo, n - 1)
        else:
            Int(item[1], 0, n - 1)
            Int(item[2], 1, 100_000)


# === SLUG: count-of-smaller-numbers-after-self ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, -10_000, 10_000)


# === SLUG: cf-1234-d ===
def validate(raw_input: str) -> None:
    from constraints import LOWER, Need, Reader
    r = Reader(raw_input)
    s = r.Word(LOWER, 1)
    n = len(s)
    Need(1 <= n <= 100_000)
    q = r.Int(1, 100_000)
    queries2 = 0
    for _ in range(q):
        tp = r.Int(1, 2)
        if tp == 1:
            r.Int(1, n)
            r.Word(LOWER, 1, 1)
        else:
            lo = r.Int(1, n)
            r.Int(lo, n)
            queries2 += 1
    Need(queries2 >= 1)
    r.End()


# === SLUG: cf-339-d ===
def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    n = r.Int(1, 17)
    m = r.Int(1, 100_000)
    size = 1 << n
    max_val = (1 << 30) - 1
    for _ in range(size):
        r.Int(0, max_val)
    for _ in range(m):
        r.Int(1, size)
        r.Int(0, max_val)
    r.End()


# === SLUG: longest-increasing-subsequence-ii ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args
    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 100_000, 1, 100_000)
    Int(args[1], 1, 100_000)


# === SLUG: create-sorted-array-through-instructions ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 1, 100_000)


# === SLUG: cf-380-c ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    s = r.Word("()", 1)
    n = len(s)
    Need(1 <= n <= 1_000_000)
    m = r.Int(1, 100_000)
    for _ in range(m):
        lo = r.Int(1, n)
        r.Int(lo, n)
    r.End()


# === SLUG: handling-sum-queries-after-update ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 3)
    nums1 = Ints(args[0], 1, 100_000, 0, 1)
    n = len(nums1)
    Ints(args[1], n, n, 0, 1_000_000_000)
    raw_queries = args[2]
    Need(isinstance(raw_queries, (list, tuple)) and 1 <= len(raw_queries) <= 100_000)
    for item in raw_queries:
        Need(isinstance(item, (list, tuple)) and len(item) == 3)
        tp = Int(item[0], 1, 3)
        if tp == 1:
            lo = Int(item[1], 0, n - 1)
            Int(item[2], lo, n - 1)
        elif tp == 2:
            Int(item[1], 0, 1_000_000)
            Int(item[2], 0, 0)
        else:
            Int(item[1], 0, 0)
            Int(item[2], 0, 0)


# === SLUG: cf-356-a ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    n = r.Int(2, 300_000)
    m = r.Int(1, 300_000)
    next_alive = list(range(n + 2))
    defeated_by = [0] * (n + 1)
    alive = n

    def find(x: int) -> int:
        while next_alive[x] != x:
            next_alive[x] = next_alive[next_alive[x]]
            x = next_alive[x]
        return x

    for _ in range(m):
        lo = r.Int(1, n - 1)
        hi = r.Int(lo + 1, n)
        x = r.Int(lo, hi)
        Need(defeated_by[x] == 0)
        defeated = 0
        cur = find(lo)
        while cur <= hi:
            if cur == x:
                cur = find(cur + 1)
                if cur > hi:
                    break
            defeated_by[cur] = x
            next_alive[cur] = find(cur + 1)
            defeated += 1
            alive -= 1
            cur = find(cur)
        Need(defeated >= 1)
    Need(alive == 1)
    r.End()


# === SLUG: cf-52-c ===
def validate(raw_input: str) -> None:
    from constraints import Need, parse_int_token

    def parse_ints(line: str) -> list[int]:
        res = []
        for tok in line.split():
            Need(len(tok) <= 20)
            Need(tok == "0" or (not tok.startswith("0") and not tok.startswith("-0")))
            val = parse_int_token(tok, signed=True)
            Need(val is not None)
            assert val is not None
            res.append(val)
        return res

    raw_lines = raw_input.strip().split("\n")
    Need(len(raw_lines) >= 3)
    first = parse_ints(raw_lines[0])
    Need(len(first) == 1 and 1 <= first[0] <= 200_000)
    n = first[0]
    arr = parse_ints(raw_lines[1])
    Need(len(arr) == n)
    for x in arr:
        Need(-1_000_000 <= x <= 1_000_000)
    third = parse_ints(raw_lines[2])
    Need(len(third) == 1 and 0 <= third[0] <= 200_000)
    m = third[0]
    Need(len(raw_lines) == 3 + m)
    for i in range(m):
        toks = parse_ints(raw_lines[3 + i])
        if len(toks) == 2:
            lf, rg = toks
            Need(0 <= lf < n and 0 <= rg < n)
        elif len(toks) == 3:
            lf, rg, v = toks
            Need(0 <= lf < n and 0 <= rg < n and -1_000_000 <= v <= 1_000_000)
        else:
            Need(False)
