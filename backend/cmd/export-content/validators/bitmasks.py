# === SLUG: number-of-even-and-odd-bits ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 1000)


# === SLUG: cf-61-a ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    a = r.Word(r"^[01]{1,100}$")
    b = r.Word(r"^[01]{1,100}$")
    r.End()
    Need(len(a) == len(b))


# === SLUG: number-complement ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 2_147_483_647)


# === SLUG: number-of-1-bits ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 2_147_483_647)


# === SLUG: power-of-two ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], -2_147_483_648, 2_147_483_647)


# === SLUG: minimum-bit-flips-to-convert-number ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    Int(args[0], 0, 1_000_000_000)
    Int(args[1], 0, 1_000_000_000)


# === SLUG: single-number ===
def validate(raw_input: str) -> None:
    from collections import Counter
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    counts = Counter(Ints(args[0], 1, 30_000, -30_000, 30_000))
    singles = 0
    for count in counts.values():
        Need(count <= 2)
        if count == 1:
            singles += 1
    Need(singles == 1)


# === SLUG: count-the-number-of-consistent-strings ===
def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    allowed = Str(args[0], r"^[a-z]{1,26}$")
    Need(len(set(allowed)) == len(allowed))
    words = args[1]
    Need(isinstance(words, (list, tuple)) and 1 <= len(words) <= 10_000)
    for value in words:
        Str(value, r"^[a-z]{1,10}$")


# === SLUG: cf-1494-a ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 1000)):
        s = r.Word(r"^[ABC]{2,50}$")
        Need(len(s) % 2 == 0)
    r.End()


# === SLUG: count-number-of-maximum-bitwise-or-subsets ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 16, 1, 100_000)


# === SLUG: split-array-with-same-average ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 30, 0, 10_000)


# === SLUG: cf-1006-f ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 20)
    m = r.Int(1, 20)
    for _ in range(1 + n * m):
        v = int(r.Word(r"^[0-9]{1,19}$"))
        Need(0 <= v <= 1_000_000_000_000_000_000)
    r.End()


# === SLUG: maximum-xor-of-subsequences ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 2, 100_000, 0, 1_000_000_000)


# === SLUG: cf-1101-g ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 200_000)):
        r.Int(0, 1_000_000_000)
    r.End()
