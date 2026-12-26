# === SLUG: two-sum-ii-input-array-is-sorted ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    a = Ints(args[0], 2, 30_000, -1000, 1000)
    Need(all(a[i] <= a[i + 1] for i in range(len(a) - 1)))
    t = Int(args[1], -1000, 1000)
    seen: dict[int, int] = {}
    pairs = 0
    for x in a:
        pairs += seen.get(t - x, 0)
        seen[x] = seen.get(x, 0) + 1
    Need(pairs == 1)


# === SLUG: valid-palindrome ===
def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 1)
    t = Str(args[0], r"^[\x20-\x7e]*$")
    Need(1 <= len(t) <= 200_000)


# === SLUG: max-number-of-k-sum-pairs ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 100_000, 1, 1_000_000_000)
    Int(args[1], 1, 1_000_000_000)


# === SLUG: container-with-most-water ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 2, 100_000, 0, 10_000)


# === SLUG: boats-to-save-people ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    lim = Int(args[1], 1, 30_000)
    Ints(args[0], 1, 50_000, 1, lim)


# === SLUG: remove-duplicates-from-sorted-array ===
def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    a = Ints(args[0], 1, 30_000, -100, 100)
    Need(all(a[i] <= a[i + 1] for i in range(len(a) - 1)))


# === SLUG: remove-element ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 0, 100, 0, 50)
    Int(args[1], 0, 100)


# === SLUG: move-zeroes ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 10_000, -2_147_483_648, 2_147_483_647)


# === SLUG: remove-duplicates-from-sorted-array-ii ===
def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    a = Ints(args[0], 1, 30_000, -10_000, 10_000)
    Need(all(a[i] <= a[i + 1] for i in range(len(a) - 1)))


# === SLUG: sort-colors ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 300, 0, 2)


# === SLUG: merge-sorted-array ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 4)
    mm = Int(args[1], 0, 200)
    nn = Int(args[3], 0, 200)
    Need(1 <= mm + nn <= 200)
    a = Ints(args[0], mm + nn, mm + nn, -1_000_000_000, 1_000_000_000)
    b = Ints(args[2], nn, nn, -1_000_000_000, 1_000_000_000)
    Need(all(b[i] <= b[i + 1] for i in range(len(b) - 1)))
    Need(all(a[i] <= a[i + 1] for i in range(mm - 1)))
    # The statement puts zeros into the last n places of nums1.
    Need(all(x == 0 for x in a[mm:]))


# === SLUG: is-subsequence ===
def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    sub = Str(args[0], r"^[a-z]*$")
    Need(len(sub) <= 100)
    full = Str(args[1], r"^[a-z]*$")
    Need(len(full) <= 10_000)


# === SLUG: merge-strings-alternately ===
def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    a = Str(args[0], r"^[a-z]*$")
    Need(1 <= len(a) <= 100)
    b = Str(args[1], r"^[a-z]*$")
    Need(1 <= len(b) <= 100)


# === SLUG: intersection-of-two-arrays ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 1000, 0, 1000)
    Ints(args[1], 1, 1000, 0, 1000)


# === SLUG: cf-1538-c ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(1, 200_000)
        lo = r.Int(1, 1_000_000_000)
        r.Int(lo, 1_000_000_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


# === SLUG: 3sum ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 3, 3000, -100_000, 100_000)


# === SLUG: string-compression ===
def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 1)
    chars = args[0]
    Need(isinstance(chars, (list, tuple)) and 1 <= len(chars) <= 2000)
    for char in chars:
        Str(char, r"^[\x20-\x7e]$")
