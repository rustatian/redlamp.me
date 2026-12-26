# === SLUG: find-pivot-index ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 10_000, -1000, 1000)


# === SLUG: cf-1807-d ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    sum_n = 0
    sum_q = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(1, 200_000)
        q = r.Int(1, 200_000)
        sum_n += n
        sum_q += q
        Need(sum_n <= 200_000 and sum_q <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
        for _ in range(q):
            lo = r.Int(1, n)
            r.Int(lo, n)
            r.Int(1, 1_000_000_000)
    r.End()


# === SLUG: product-of-array-except-self ===
def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    nums = Ints(args[0], 2, 100_000, -30, 30)
    lo, hi = -2_147_483_648, 2_147_483_647
    ans = [0] * len(nums)
    left = 1
    for i, x in enumerate(nums):
        ans[i] = left
        left *= x
        Need(lo <= left <= hi)
    right = 1
    for i in range(len(nums) - 1, -1, -1):
        ans[i] *= right
        right *= nums[i]
        Need(lo <= ans[i] <= hi and lo <= right <= hi)


# === SLUG: cf-433-b ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    for _ in range(n):
        r.Int(1, 1_000_000_000)
    for _ in range(r.Int(1, 100_000)):
        r.Int(1, 2)
        lo = r.Int(1, n)
        r.Int(lo, n)
    r.End()


# === SLUG: contains-duplicate ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, -1_000_000_000, 1_000_000_000)


# === SLUG: subarray-sum-equals-k ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 20_000, -1000, 1000)
    Int(args[1], -10_000_000, 10_000_000)


# === SLUG: contiguous-array ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 0, 1)


# === SLUG: cf-1915-e ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    sum_n = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(1, 200_000)
        sum_n += n
        Need(sum_n <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


# === SLUG: cf-1398-c ===
def validate(raw_input: str) -> None:
    from constraints import DIGITS, Need, Reader

    r = Reader(raw_input)
    sum_n = 0
    for _ in range(r.Int(1, 1000)):
        n = r.Int(1, 100_000)
        sum_n += n
        Need(sum_n <= 100_000)
        a = r.Word(DIGITS, 1)
        Need(len(a) == n)
    r.End()


# === SLUG: maximum-population-year ===
def validate(raw_input: str) -> None:
    from constraints import Need, Pairs, parse_call_args

    args = parse_call_args(raw_input, 1)
    for birth, death in Pairs(args[0], 1, 100, 1950, 2050):
        Need(birth < death)


# === SLUG: corporate-flight-bookings ===
def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    bookings = args[0]
    Need(isinstance(bookings, (list, tuple)) and 1 <= len(bookings) <= 20_000)
    n = Int(args[1], 1, 20_000)
    for booking in bookings:
        Need(isinstance(booking, (list, tuple)) and len(booking) == 3)
        first = Int(booking[0], 1, n)
        Int(booking[1], first, n)
        Int(booking[2], 1, 10_000)


# === SLUG: cf-816-b ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 200_000)
    r.Int(1, n)
    q = r.Int(1, 200_000)
    top = 200_000
    for _ in range(n):
        lo = r.Int(1, top)
        r.Int(lo, top)
    for _ in range(q):
        a = r.Int(1, top)
        r.Int(a, top)
    r.End()


# === SLUG: cf-295-a ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    m = r.Int(1, 100_000)
    k = r.Int(1, 100_000)
    for _ in range(n):
        r.Int(0, 100_000)
    for _ in range(m):
        lo = r.Int(1, n)
        r.Int(lo, n)
        r.Int(0, 100_000)
    for _ in range(k):
        x = r.Int(1, m)
        r.Int(x, m)
    r.End()


# === SLUG: image-smoother ===
def validate(raw_input: str) -> None:
    from constraints import Grid, parse_call_args

    args = parse_call_args(raw_input, 1)
    Grid(args[0], 200, 200, 0, 255)


# === SLUG: matrix-block-sum ===
def validate(raw_input: str) -> None:
    from constraints import Grid, Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    Grid(args[0], 100, 100, 1, 100)
    Int(args[1], 1, 100)


# === SLUG: increment-submatrices-by-one ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 1, 500)
    queries = args[1]
    Need(isinstance(queries, (list, tuple)) and 1 <= len(queries) <= 10_000)
    for item in queries:
        r1, c1, r2, c2 = Ints(item, 4, 4, 0, n - 1)
        Need(r1 <= r2 and c1 <= c2)


# === SLUG: cf-1722-e ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    side = 1000
    sum_n = 0
    sum_q = 0
    for _ in range(r.Int(1, 100)):
        n = r.Int(1, 100_000)
        q = r.Int(1, 100_000)
        sum_n += n
        sum_q += q
        Need(sum_n <= 100_000 and sum_q <= 100_000)
        for _ in range(n):
            r.Int(1, side)
            r.Int(1, side)
        for _ in range(q):
            hs = r.Int(1, side - 1)
            ws = r.Int(1, side - 1)
            r.Int(hs + 1, side)
            r.Int(ws + 1, side)
    r.End()
