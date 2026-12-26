# === SLUG: cf-1690-d ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        r.Int(1, n)
        s = r.Word(r"^[WB]+$")
        total += n
        Need(len(s) == n and total <= 200_000)
    r.End()


# === SLUG: contains-duplicate-ii ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 100_000, -1_000_000_000, 1_000_000_000)
    Int(args[1], 0, 100_000)


# === SLUG: find-all-anagrams-in-a-string ===
def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    s = Str(args[0], r"^[a-z]+$")
    p = Str(args[1], r"^[a-z]+$")
    Need(len(s) <= 30_000 and len(p) <= 30_000)


# === SLUG: maximum-sum-of-distinct-subarrays-with-length-k ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 100_000, 1, 100_000)
    Int(args[1], 1, len(nums))


# === SLUG: cf-961-b ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    r.Int(1, n)
    for _ in range(n):
        r.Int(1, 10_000)
    for _ in range(n):
        r.Int(0, 1)
    r.End()


# === SLUG: max-consecutive-ones ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 0, 1)


# === SLUG: max-consecutive-ones-iii ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 100_000, 0, 1)
    Int(args[1], 0, len(nums))


# === SLUG: fruit-into-baskets ===
def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    fruits = Ints(args[0], 1, 100_000, 0, 99_999)
    Need(max(fruits) < len(fruits))


# === SLUG: cf-1692-e ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        r.Int(1, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(0, 1)
    r.End()


# === SLUG: minimum-window-substring ===
def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    s = Str(args[0], r"^[A-Za-z]+$")
    t = Str(args[1], r"^[A-Za-z]+$")
    Need(len(s) <= 100_000 and len(t) <= 100_000)
    # Verify that the shortest valid window text is unique.
    need = [0] * 128
    for ch in t:
        need[ord(ch)] += 1
    missing = len(t)
    left = 0
    start = 0
    length = 0
    count = 0
    for right, ch in enumerate(s):
        code = ord(ch)
        if need[code] > 0:
            missing -= 1
        need[code] -= 1
        while missing == 0:
            size = right - left + 1
            if length == 0 or size < length:
                start, length, count = left, size, 1
            elif size == length and s[left : right + 1] != s[start : start + length]:
                count += 1
            lcode = ord(s[left])
            need[lcode] += 1
            if need[lcode] > 0:
                missing += 1
            left += 1
    Need(count <= 1)


# === SLUG: cf-1840-c ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        r.Int(1, n)
        r.Signed(-1_000_000_000, 1_000_000_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Signed(-1_000_000_000, 1_000_000_000)
    r.End()


# === SLUG: subarray-product-less-than-k ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 30_000, 1, 1_000)
    Int(args[1], 0, 1_000_000)


# === SLUG: number-of-substrings-containing-all-three-characters ===
def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 1)
    s = Str(args[0], r"^[abc]+$")
    Need(3 <= len(s) <= 50_000)


# === SLUG: cf-1736-c1 ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 200_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, n)
    r.End()


# === SLUG: subarrays-with-k-different-integers ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 20_000, 1, 20_000)
    Need(max(nums) <= len(nums))
    Int(args[1], 1, len(nums))
