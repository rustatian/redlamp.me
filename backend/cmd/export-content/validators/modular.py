# === SLUG: binary-prefix-divisible-by-5 ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 0, 1)


# === SLUG: cf-1490-b ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(3, 30_000)
        Need(n % 3 == 0)
        total += n
        Need(total <= 150_000)
        for _ in range(n):
            r.Int(0, 100)
    r.End()


# === SLUG: check-if-array-pairs-are-divisible-by-k ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    arr = Ints(args[0], 1, 100_000, -1_000_000_000, 1_000_000_000)
    Need(len(arr) % 2 == 0)
    Int(args[1], 1, 100_000)


# === SLUG: subarray-sums-divisible-by-k ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args
    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 30_000, -10_000, 10_000)
    Int(args[1], 2, 10_000)


# === SLUG: cf-1931-d ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 200_000)
        r.Int(1, 1_000_000_000)
        r.Int(1, 1_000_000_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


# === SLUG: cf-1594-b ===
def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    for _ in range(r.Int(1, 10_000)):
        r.Int(2, 1_000_000_000)
        r.Int(1, 1_000_000_000)
    r.End()


# === SLUG: double-modular-exponentiation ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    variables = args[0]
    Need(isinstance(variables, (list, tuple)) and 1 <= len(variables) <= 100)
    Int(args[1], 0, 1_000)
    for item in variables:
        Ints(item, 4, 4, 1, 1_000)


# === SLUG: count-good-numbers ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 1_000_000_000_000_000)


# === SLUG: super-pow ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    Int(args[0], 1, 2_147_483_647)
    b = Ints(args[1], 1, 2_000, 0, 9)
    Need(b[0] != 0)


# === SLUG: cf-1236-b ===
def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    r.Int(1, 1_000_000_000)
    r.Int(1, 1_000_000_000)
    r.End()


# === SLUG: prime-arrangements ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 100)


# === SLUG: cf-2008-f ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(0, 1_000_000_000)
    r.End()


# === SLUG: cf-1569-c ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


# === SLUG: count-anagrams ===
def validate(raw_input: str) -> None:
    from constraints import LOWER, Need, Str, parse_call_args
    args = parse_call_args(raw_input, 1)
    s = args[0]
    Need(isinstance(s, str) and 1 <= len(s) <= 100_000)
    for word in s.split(" "):
        Str(word, LOWER, 1)


# === SLUG: cf-2025-b ===
def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    t = r.Int(1, 100_000)
    ns = [r.Int(2, 100_000) for _ in range(t)]
    for ni in ns:
        r.Int(1, ni - 1)
    r.End()


# === SLUG: find-the-n-th-value-after-k-seconds ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 2)
    Int(args[0], 1, 1_000)
    Int(args[1], 1, 1_000)


# === SLUG: number-of-ways-to-reach-a-position-after-exactly-k-steps ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 3)
    Int(args[0], 1, 1_000)
    Int(args[1], 1, 1_000)
    Int(args[2], 1, 1_000)


# === SLUG: number-of-sets-of-k-non-overlapping-line-segments ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 2, 1_000)
    Int(args[1], 1, n - 1)


# === SLUG: cf-1081-c ===
def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    n = r.Int(1, 2_000)
    r.Int(1, 2_000)
    r.Int(0, n - 1)
    r.End()
