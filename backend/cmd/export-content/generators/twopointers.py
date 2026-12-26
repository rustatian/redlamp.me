# === SLUG: two-sum-ii-input-array-is-sorted ===
def generate_hidden(seed: int) -> list[str]:
    import math
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    # Keep x + y = t as the unique answer pair.
    # For every other pair that sums to t, keep one value in pool.
    # Keep values near t / 2 using spread so small spread creates duplicates.
    def make_input(n: int, t: int, spread: int) -> list[object]:
        lo = max(-1000, t - 1000, math.ceil((t - spread) / 2))
        hi = math.floor(t / 2)
        x = Between(random, lo, hi)
        y = t - x
        pool: list[int] = []
        for v in range(-1000, 1001):
            w = t - v
            if v == x or v == y or 2 * v == t or max(2 * v - t, t - 2 * v) > spread:
                continue
            if w < -1000 or w > 1000:
                pool.append(v)
            elif v < w:
                if random() < 0.5:
                    pool.append(v)
                else:
                    pool.append(w)
        nums = [x, y]
        for _ in range(n - 2):
            nums.append(pool[Between(random, 0, len(pool) - 1)])
        return [sorted(nums), t]

    cases: list[list[object]] = [
        [[-1000, 1000], 0],
        [[-500, -500], -1000],
        [[500, 500], 1000],
        [[0, 0, 3, 4], 0],
        [[1, 3, 5, 7, 100], 101],
        [[-3, -1, 0, 2, 2, 2, 5], 5],
    ]
    for _ in range(5):
        cases.append(
            make_input(
                Between(random, 3, 60),
                Between(random, -1000, 1000),
                Between(random, 10, 4000),
            )
        )
    cases.append(make_input(30_000, Between(random, -1000, 1000), 4000))
    cases.append(make_input(30_000, Between(random, -1000, 1000), 40))
    return Calls(cases)


# === SLUG: valid-palindrome ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, RandomText

    random = Mulberry32(seed)
    lower = "abcdefghijklmnopqrstuvwxyz"
    printable = "".join(chr(c) for c in range(32, 127))
    alnums = lower + lower.upper() + "0123456789"
    alnum_set = set(alnums)
    other = "".join(c for c in printable if c not in alnum_set)

    def char_of(chars: str) -> str:
        return chars[Between(random, 0, len(chars) - 1)]

    # Mirror letters and digits of the left half in random case, with non-alphanumeric characters between them.
    def make_input(n: int, palindrome: bool) -> list[object]:
        half = n >> 1
        left = [
            char_of(alnums if random() < 0.7 else other) for _ in range(half)
        ]
        right: list[str] = []
        for c in left:
            if c not in alnum_set:
                right.append(char_of(other))
            elif random() < 0.5:
                right.append(c.upper())
            else:
                right.append(c.lower())
        right.reverse()
        if not palindrome:
            i = Between(random, 0, len(right) - 1)
            right[i] = "b" if right[i].lower() == "a" else "a"
        middle = char_of(printable) if n % 2 != 0 else ""
        return ["".join(left) + middle + "".join(right)]

    cases: list[list[object]] = [
        [" "],
        ["a"],
        [".,"],
        ["0P"],
        ["Aa"],
        ["ab@#BA"],
        ["\\'\""],
        ["1a2"],
    ]
    for _ in range(4):
        cases.append(make_input(Between(random, 2, 60), random() < 0.5))
    cases.append([RandomText(random, Between(random, 1, 60), printable)])
    cases.append(make_input(200_000, True))
    cases.append(make_input(200_000, False))
    return Calls(cases)


# === SLUG: max-number-of-k-sum-pairs ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)

    # Set most values to x or k - x for a few random values x, and fill the rest with random noise up to hi.
    def make_input(n: int, k: int, kinds: int, hi: int) -> list[object]:
        xs = List(random, kinds, 1, k - 1)
        nums: list[int] = []
        for _ in range(n):
            x = xs[Between(random, 0, kinds - 1)]
            if random() < 0.2:
                nums.append(Between(random, 1, hi))
            elif random() < 0.5:
                nums.append(x)
            else:
                nums.append(k - x)
        return [nums, k]

    cases: list[list[object]] = [
        [[5], 10],
        [[1, 1], 2],
        [[1, 1, 1], 2],
        [[2, 2, 2, 2], 4],
        [[1, 1], 1],
        [[1_000_000_000, 1_000_000_000], 1_000_000_000],
        [[1, 999_999_999], 1_000_000_000],
    ]
    for _ in range(5):
        cases.append(
            make_input(
                Between(random, 2, 60),
                Between(random, 2, 20),
                Between(random, 1, 4),
                30,
            )
        )
    cases.append(
        make_input(100_000, Between(random, 2, 1_000_000_000), 50, 1_000_000_000)
    )
    cases.append(make_input(100_000, 1000, 500, 1000))
    return Calls(cases)


# === SLUG: container-with-most-water ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1, 1]],
        [[0, 0]],
        [[0, 10_000]],
        [[10_000, 10_000]],
        [[1, 2, 3, 4, 5]],
        [[5, 4, 3, 2, 1]],
        [[2, 2, 2, 2]],
        [[10_000, 0, 0, 0, 10_000]],
    ]
    for _ in range(4):
        cases.append(
            [List(random, Between(random, 3, 60), 0, Between(random, 1, 10_000))]
        )
    cases.append([List(random, 100_000, 0, 10_000)])
    cases.append([[10_000] * 100_000])
    return Calls(cases)


# === SLUG: boats-to-save-people ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1],
        [[1, 1], 2],
        [[1, 1], 1],
        [[30_000, 30_000], 30_000],
        [[1, 29_999], 30_000],
        [[2, 2, 2, 2], 4],
        [[5, 1, 4, 2], 6],
    ]
    for _ in range(4):
        limit = Between(random, 1, 100)
        cases.append([List(random, Between(random, 2, 60), 1, limit), limit])
    cases.append([List(random, 50_000, 1, 30_000), 30_000])
    cases.append([List(random, 50_000, 15_000, 30_000), 30_000])
    return Calls(cases)


# === SLUG: remove-duplicates-from-sorted-array ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    all_vals = list(range(-100, 101))
    cases: list[list[object]] = [
        [[7]],
        [[-100]],
        [[100, 100]],
        [[-100, 100]],
        [[1, 1, 1, 1]],
        [all_vals],
    ]
    for _ in range(4):
        lo = Between(random, -100, 100)
        hi = min(100, lo + Between(random, 0, 20))
        cases.append([sorted(List(random, Between(random, 2, 60), lo, hi))])
    cases.append([sorted(List(random, 30_000, -100, 100))])
    cases.append([[100] * 30_000])
    return Calls(cases)


# === SLUG: remove-element ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)

    # Pick val from nums in most inputs.
    def make_input(n: int, hi: int) -> list[object]:
        nums = List(random, n, 0, hi)
        if random() < 0.8:
            return [nums, nums[Between(random, 0, n - 1)]]
        return [nums, Between(random, 0, 100)]

    cases: list[list[object]] = [
        [[], 0],
        [[], 100],
        [[1], 1],
        [[1], 2],
        [[50, 50, 50], 50],
        [[0, 1, 2], 100],
        [[0, 0, 1], 0],
    ]
    for _ in range(4):
        cases.append(make_input(Between(random, 1, 30), Between(random, 0, 50)))
    cases.append(make_input(100, 50))
    cases.append([[37] * 100, 37])
    return Calls(cases)


# === SLUG: move-zeroes ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    min_int32 = -2_147_483_648
    max_int32 = 2_147_483_647

    def make_input(n: int, zeros: float, lo: int, hi: int) -> list[object]:
        nums = [
            Between(random, lo, hi) if random() >= zeros else 0 for _ in range(n)
        ]
        return [nums]

    cases: list[list[object]] = [
        [[0]],
        [[1]],
        [[0, 0, 0]],
        [[1, 2, 3]],
        [[min_int32, 0, max_int32]],
        [[0, 0, 1]],
        [[1, 0, 0]],
        [[0, -1, 0, -2]],
    ]
    for _ in range(4):
        cases.append(make_input(Between(random, 1, 60), random(), -1000, 1000))
    cases.append(make_input(10_000, 0.3, min_int32, max_int32))
    cases.append([[0] * 5000 + List(random, 5000, 1, max_int32)])
    return Calls(cases)


# === SLUG: remove-duplicates-from-sorted-array-ii ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[5]],
        [[5, 5]],
        [[5, 5, 5]],
        [[-10_000, -10_000, -10_000, 10_000, 10_000, 10_000]],
        [[1, 2, 3]],
        [[0, 0, 0, 0, 0, 0]],
        [[1, 1, 2, 2, 2, 3, 3, 3, 3]],
    ]
    for _ in range(4):
        lo = Between(random, -10_000, 9990)
        hi = lo + Between(random, 0, 10)
        cases.append([sorted(List(random, Between(random, 2, 60), lo, hi))])
    cases.append([sorted(List(random, 30_000, -10_000, 10_000))])
    cases.append([sorted(List(random, 30_000, -5, 5))])
    return Calls(cases)


# === SLUG: sort-colors ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[0]],
        [[1]],
        [[2]],
        [[2, 1, 0]],
        [[2, 2, 2]],
        [[0, 0, 1, 1]],
        [[1, 0]],
        [[2, 0, 2, 0]],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 2, 60), 0, 2)])
    cases.append([List(random, 300, 0, 2)])
    cases.append([[2] * 100 + [1] * 100 + [0] * 100])
    return Calls(cases)


# === SLUG: merge-sorted-array ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)

    # Put m sorted values and n trailing zeros in nums1.
    def make_input(m: int, n: int, hi: int) -> list[object]:
        nums1 = sorted(List(random, m, -hi, hi)) + [0] * n
        return [nums1, m, sorted(List(random, n, -hi, hi)), n]

    cases: list[list[object]] = [
        [[1], 1, [], 0],
        [[0], 0, [1], 1],
        [[4, 5, 6, 0, 0, 0], 3, [1, 2, 3], 3],
        [[1, 2, 3, 0, 0, 0], 3, [4, 5, 6], 3],
        [[2, 2, 0, 0], 2, [2, 2], 2],
        [[-1_000_000_000, 1_000_000_000, 0], 2, [0], 1],
        [[0, 0, 0], 0, [-5, -5, -5], 3],
    ]
    for _ in range(4):
        m = Between(random, 0, 30)
        least = 1 if m == 0 else 0
        n = Between(random, least, 30)
        hi = 20 if random() < 0.5 else 1_000_000_000
        cases.append(make_input(m, n, hi))
    cases.append(make_input(100, 100, 1_000_000_000))
    cases.append(make_input(1, 199, 1_000_000_000))
    return Calls(cases)


# === SLUG: is-subsequence ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, RandomText

    random = Mulberry32(seed)
    lower = "abcdefghijklmnopqrstuvwxyz"

    # Select size letters from t in order. A changed letter can break the subsequence.
    def sample_subseq(t: str, size: int) -> str:
        s: list[str] = []
        n = len(t)
        for j in range(n):
            if len(s) >= size:
                break
            if random() * (n - j) < (size - len(s)):
                s.append(t[j])
        return "".join(s)

    def make_input(t: str, size: int, change: bool) -> list[object]:
        s = sample_subseq(t, size)
        i = Between(random, 0, len(s) - 1)
        if change and s != "":
            s = s[:i] + "abc"[Between(random, 0, 2)] + s[i + 1 :]
        return [s, t]

    big = RandomText(random, 10_000, lower)
    no_z = RandomText(random, 10_000, lower[:25])
    cases: list[list[object]] = [
        ["", ""],
        ["", "abc"],
        ["a", ""],
        ["abc", "abc"],
        ["aaaa", "aaa"],
        ["b", "abc"],
        ["abc", "cba"],
        ["z", "aaaaz"],
    ]
    for _ in range(4):
        n = Between(random, 0, 200)
        chars = "abc" if random() < 0.5 else lower
        t = RandomText(random, n, chars)
        cases.append(make_input(t, Between(random, 0, min(10, len(t))), random() < 0.5))
    cases.append([sample_subseq(big, 100), big])
    cases.append([sample_subseq(no_z, 99) + "z", no_z])
    return Calls(cases)


# === SLUG: merge-strings-alternately ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, RandomText

    random = Mulberry32(seed)
    lower = "abcdefghijklmnopqrstuvwxyz"
    cases: list[list[object]] = [
        ["a", "b"],
        ["a", "bcdef"],
        ["abcde", "f"],
        ["ab", "ab"],
        ["a" * 100, "b"],
        ["x", "y" * 100],
    ]
    for _ in range(4):
        cases.append(
            [
                RandomText(random, Between(random, 1, 30), lower),
                RandomText(random, Between(random, 1, 30), lower),
            ]
        )
    cases.append([RandomText(random, 100, lower), RandomText(random, 100, lower)])
    cases.append([RandomText(random, 100, lower), RandomText(random, 100, lower)])
    return Calls(cases)


# === SLUG: intersection-of-two-arrays ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[0], [0]],
        [[1000], [0]],
        [[1, 1, 1], [1]],
        [[1, 2, 3], [4, 5, 6]],
        [[5, 4, 3], [3, 4, 5]],
        [[0, 1000], [1000, 0, 0]],
    ]
    for _ in range(4):
        hi = Between(random, 0, 30)
        cases.append(
            [
                List(random, Between(random, 1, 40), 0, hi),
                List(random, Between(random, 1, 40), 0, hi),
            ]
        )
    cases.append([List(random, 1000, 0, 1000), List(random, 1000, 0, 1000)])
    cases.append([List(random, 1000, 0, 30), List(random, 1000, 0, 30)])
    return Calls(cases)


# === SLUG: cf-1538-c ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    # Build one test block with line "n l r" and line a. Keep l and r near sums of two values.
    def block(n: int, hi: int) -> str:
        top = min(2 * hi, 1_000_000_000)
        lo = Between(random, 1, top)
        r = Between(random, lo, top)
        return f"{n} {lo} {r}\n{Join(List(random, n, 1, hi))}\n"

    inputs = [
        "1\n1 1 1\n1\n",
        "1\n2 2 2\n1 1\n",
        "1\n2 1 1000000000\n1000000000 1000000000\n",
        "1\n4 2 1000000000\n1 1 1 1\n",
        "1\n5 1 1\n1 1 1 1 1\n",
        "3\n3 4 7\n5 1 2\n1 1 1\n7\n2 1000000000 1000000000\n500000000 500000000\n",
    ]
    for _ in range(4):
        count = Between(random, 1, 5)
        blocks = [
            block(Between(random, 1, 30), Between(random, 1, 20))
            for _ in range(count)
        ]
        inputs.append(Tests(blocks))
    inputs.append(Tests([block(200_000, 1_000_000_000)]))
    inputs.append(Tests([block(20, 1_000_000_000) for _ in range(10_000)]))
    return inputs


# === SLUG: 3sum ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[0, 0, 0]],
        [[0, 1, 1]],
        [[0, 0, 0, 0]],
        [[1, 2, 3]],
        [[-100_000, 50_000, 50_000]],
        [[-100_000, 0, 100_000]],
        [[-2, 0, 1, 1, 2]],
        [[-1, -1, -1, 2, 2, 2]],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 3, 60), -10, 10)])
    cases.append([List(random, 3000, -100_000, 100_000)])
    steps = [v * 50_000 for v in List(random, 3000, -2, 2)]
    cases.append([steps])
    return Calls(cases)


# === SLUG: string-compression ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    printable = "".join(chr(c) for c in range(32, 127))

    # Build groups of one random character with random lengths up to most.
    def make_input(n: int, chars: str, most: int) -> list[object]:
        out: list[str] = []
        while len(out) < n:
            size = min(Between(random, 1, most), n - len(out))
            ch = chars[Between(random, 0, len(chars) - 1)]
            out.extend([ch] * size)
        return [out]

    cases: list[list[object]] = [
        [["a"]],
        [["a", "a"]],
        [["a"] * 10],
        [["a", "b", "c"]],
        [["1", "1", "1"]],
        [["'", "'", "\\"]],
        [["a", "A", "a"]],
        [[" "] * 100],
    ]
    for _ in range(4):
        cases.append(make_input(Between(random, 1, 60), "aAb1 '", 12))
    cases.append([["z"] * 2000])
    cases.append(make_input(2000, printable, 150))
    return Calls(cases)
