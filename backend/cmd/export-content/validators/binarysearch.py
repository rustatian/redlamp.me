# === SLUG: binary-search ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 10_000, -9999, 9999)
    for i in range(1, len(nums)):
        Need(nums[i - 1] < nums[i])
    Int(args[1], -9999, 9999)


# === SLUG: valid-perfect-square ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 2_147_483_647)


# === SLUG: minimum-common-value ===
def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    a = Ints(args[0], 1, 100_000, 1, 1_000_000_000)
    b = Ints(args[1], 1, 100_000, 1, 1_000_000_000)
    Need(all(a[i - 1] <= a[i] for i in range(1, len(a))))
    Need(all(b[i - 1] <= b[i] for i in range(1, len(b))))


# === SLUG: cf-192-a ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    r.Int(1, 1_000_000_000)
    r.End()


# === SLUG: search-insert-position ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 10_000, -10_000, 10_000)
    for i in range(1, len(nums)):
        Need(nums[i - 1] < nums[i])
    Int(args[1], -10_000, 10_000)


# === SLUG: cf-706-b ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    for _ in range(n):
        r.Int(1, 100_000)
    q = r.Int(1, 100_000)
    for _ in range(q):
        r.Int(1, 1_000_000_000)
    r.End()


# === SLUG: find-first-and-last-position-of-element-in-sorted-array ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 0, 100_000, -1_000_000_000, 1_000_000_000)
    Need(all(nums[i - 1] <= nums[i] for i in range(1, len(nums))))
    Int(args[1], -1_000_000_000, 1_000_000_000)


# === SLUG: successful-pairs-of-spells-and-potions ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 3)
    Ints(args[0], 1, 100_000, 1, 100_000)
    Ints(args[1], 1, 100_000, 1, 100_000)
    Int(args[2], 1, 10_000_000_000)


# === SLUG: cf-474-b ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    total = 0
    for _ in range(n):
        total += r.Int(1, 1_000)
    Need(total <= 1_000_000)
    m = r.Int(1, 100_000)
    for _ in range(m):
        r.Int(1, total)
    r.End()


# === SLUG: arranging-coins ===
def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 2_147_483_647)


# === SLUG: cf-1873-e ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        r.Int(1, 1_000_000_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


# === SLUG: koko-eating-bananas ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    piles = Ints(args[0], 1, 10_000, 1, 1_000_000_000)
    Int(args[1], len(piles), 1_000_000_000)


# === SLUG: capacity-to-ship-packages-within-d-days ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    weights = Ints(args[0], 1, 50_000, 1, 500)
    Int(args[1], 1, len(weights))


# === SLUG: cf-1201-c ===
def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 200_000)
    Need(n % 2 == 1)
    r.Int(1, 1_000_000_000)
    for _ in range(n):
        r.Int(1, 1_000_000_000)
    r.End()


# === SLUG: count-negative-numbers-in-a-sorted-matrix ===
def validate(raw_input: str) -> None:
    from constraints import Grid, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    grid = Grid(args[0], 100, 100, -100, 100)
    for i, row in enumerate(grid):
        for j, x in enumerate(row):
            Need((j == 0 or row[j - 1] >= x) and (i == 0 or grid[i - 1][j] >= x))


# === SLUG: peak-index-in-a-mountain-array ===
def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    arr = Ints(args[0], 3, 100_000, 0, 1_000_000)
    peak = len(arr) - 1
    for i in range(len(arr) - 1):
        if arr[i] > arr[i + 1]:
            peak = i
            break
    # A mountain increases strictly up to the peak and decreases strictly after it.
    Need(0 < peak < len(arr) - 1)
    for i in range(1, len(arr)):
        Need(arr[i - 1] != arr[i] and (arr[i - 1] < arr[i]) == (i <= peak))


# === SLUG: cf-2009-e ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    for _ in range(t):
        r.Int(2, 1_000_000_000)
        r.Int(2, 1_000_000_000)
    r.End()


# === SLUG: find-minimum-in-rotated-sorted-array ===
def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    nums = Ints(args[0], 1, 5_000, -5_000, 5_000)
    descents = 0
    for i in range(len(nums) - 1):
        Need(nums[i] != nums[i + 1])
        if nums[i] > nums[i + 1]:
            descents += 1
    # A rotated strictly increasing array drops at most once and ends below nums[0].
    Need(descents == 0 or (descents == 1 and nums[-1] < nums[0]))


# === SLUG: search-in-rotated-sorted-array ===
def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 5_000, -10_000, 10_000)
    Int(args[1], -10_000, 10_000)
    descents = 0
    for i in range(len(nums) - 1):
        Need(nums[i] != nums[i + 1])
        if nums[i] > nums[i + 1]:
            descents += 1
    # A rotated strictly increasing array drops at most once and ends below nums[0].
    Need(descents == 0 or (descents == 1 and nums[-1] < nums[0]))


# === SLUG: minimum-moves-to-equal-array-elements-ii ===
def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, -1_000_000_000, 1_000_000_000)


# === SLUG: minimum-cost-to-make-array-equal ===
def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 100_000, 1, 1_000_000)
    cost = Ints(args[1], len(nums), len(nums), 1, 1_000_000)
    pairs = sorted(zip(nums, cost))
    half = (sum(cost) + 1) // 2
    acc = 0
    target = pairs[0][0]
    for v, c in pairs:
        acc += c
        if acc >= half:
            target = v
            break
    ans = sum(abs(v - target) * c for v, c in pairs)
    # Match the float64 exact integer ceiling from the Go reference.
    Need(ans <= (1 << 53) - 1)


# === SLUG: cf-439-d ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    m = r.Int(1, 100_000)
    for _ in range(n):
        r.Int(1, 1_000_000_000)
    for _ in range(m):
        r.Int(1, 1_000_000_000)
    r.End()


# === SLUG: cf-1355-e ===
def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    r.Int(0, 10_000)
    r.Int(0, 10_000)
    r.Int(0, 10_000)
    for _ in range(n):
        r.Int(0, 1_000_000_000)
    r.End()
