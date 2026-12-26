# === SLUG: binary-search ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, Mulberry32

    random = Mulberry32(seed)

    def sorted_distinct(n: int, lo: int, hi: int) -> list[int]:
        return sorted(Distinct(random, n, lo, hi))

    def absent(nums: list[int], lo: int, hi: int) -> int:
        present = set(nums)
        while True:
            x = Between(random, lo, hi)
            if x not in present:
                return x

    def member_or_any(nums: list[int], lo: int, hi: int) -> int:
        if random() < 0.5:
            return nums[Between(random, 0, len(nums) - 1)]
        return Between(random, lo, hi)

    first = sorted_distinct(10_000, -9999, 9999)
    last = sorted_distinct(10_000, -9999, 9999)
    missing = sorted_distinct(10_000, -9999, 9999)
    cases: list[list[object]] = [
        [[5], 5],
        [[5], -9999],
        [[-9999], 9999],
        [[1, 3], 0],
        [[1, 3], 3],
        [[1, 3], 2],
    ]
    for _ in range(5):
        nums = sorted_distinct(Between(random, 2, 2000), -9999, 9999)
        cases.append([nums, member_or_any(nums, -9999, 9999)])
    cases.extend([
        [first, first[0]],
        [last, last[-1]],
        [missing, absent(missing, -9999, 9999)],
    ])
    return Calls(cases)


# === SLUG: valid-perfect-square ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    max_int32 = 2_147_483_647
    cases: list[list[object]] = [
        [1],
        [2],
        [3],
        [4],
        [2_147_395_600],
        [2_147_395_599],
        [2_147_395_601],
        [max_int32],
    ]
    offsets = (0, -1, 1)
    for i in range(4):
        if i == 3:
            cases.append([Between(random, 1, max_int32)])
        else:
            x = Between(random, 2, 46_340)
            cases.append([x * x + offsets[i]])
    cases.extend([
        [46_339 * 46_339],
        [46_340 * 46_340 + 46_340],
    ])
    return Calls(cases)


# === SLUG: minimum-common-value ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, List, Mulberry32

    random = Mulberry32(seed)

    def sorted_values(n: int, lo: int, hi: int) -> list[int]:
        return sorted(List(random, n, lo, hi))

    # 2*v + 1 in nums1 and 2*v + 2 in nums2 are odd and even, so 10^9 at the end is the only common value.
    def halves(n: int, add: int) -> list[int]:
        values = sorted(Distinct(random, n, 0, 500_000_000 - add))
        return [2 * v + add for v in values] + [1_000_000_000]

    odd = halves(99_999, 1)
    even = halves(99_999, 2)
    one = sorted_values(100_000, 1, 1_000_000_000)
    cases: list[list[object]] = [
        [[1], [1]],
        [[1], [2]],
        [[2], [1]],
        [[1, 1, 1], [1]],
        [[1, 2, 3], [4, 5, 6]],
        [[1_000_000_000], [1_000_000_000]],
    ]
    for _ in range(5):
        hi = Between(random, 10, 1_000_000_000)
        cases.append([
            sorted_values(Between(random, 1, 5000), 1, hi),
            sorted_values(Between(random, 1, 5000), 1, hi),
        ])
    cases.extend([
        [[2 * i + 1 for i in range(100_000)], [2 * i + 2 for i in range(100_000)]],
        [odd, even],
        [[one[Between(random, 0, len(one) - 1)]], one],
    ])
    return Calls(cases)


# === SLUG: cf-192-a ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32

    random = Mulberry32(seed)

    def triangular(k: int) -> int:
        return k * (k + 1) // 2

    out = ["1\n", "2\n", "3\n", "4\n", "5\n", "6\n", "256\n", "512\n"]
    for _ in range(2):
        out.append(f"{Between(random, 1, 1_000_000)}\n")
    out.append(f"{triangular(Between(random, 1, 1000)) + triangular(Between(random, 1, 1000))}\n")
    # A NO answer forces a solution to check every triangular number below n.
    out.extend(["1000000000\n", "999950883\n", "999999999\n"])
    return out


# === SLUG: search-insert-position ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, Mulberry32

    random = Mulberry32(seed)

    def sorted_distinct(n: int, lo: int, hi: int) -> list[int]:
        return sorted(Distinct(random, n, lo, hi))

    def absent(nums: list[int], lo: int, hi: int) -> int:
        present = set(nums)
        while True:
            x = Between(random, lo, hi)
            if x not in present:
                return x

    def member_or_any(nums: list[int], lo: int, hi: int) -> int:
        if random() < 0.5:
            return nums[Between(random, 0, len(nums) - 1)]
        return Between(random, lo, hi)

    low = sorted_distinct(10_000, -9999, 10_000)
    high = sorted_distinct(10_000, -10_000, 9999)
    middle = sorted_distinct(10_000, -10_000, 10_000)
    cases: list[list[object]] = [
        [[7], 7],
        [[7], -10_000],
        [[7], 10_000],
        [[-10_000, 10_000], 0],
        [[-10_000, 10_000], -10_000],
        [[-10_000, 10_000], 10_000],
    ]
    for _ in range(5):
        nums = sorted_distinct(Between(random, 2, 2000), -10_000, 10_000)
        cases.append([nums, member_or_any(nums, -10_000, 10_000)])
    cases.extend([
        [low, -10_000],
        [high, 10_000],
        [middle, absent(middle, -1000, 1000)],
    ])
    return Calls(cases)


# === SLUG: cf-706-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)

    def drink(x: list[int], m: list[int]) -> str:
        lines = "".join(f"{v}\n" for v in m)
        return f"{len(x)}\n{Join(x)}\n{len(m)}\n{lines}"

    same = [100_000] * 100_000
    out = [
        "5\n3 10 8 6 11\n4\n1\n10\n3\n11\n",
        "1\n5\n3\n4\n5\n6\n",
        "4\n2 2 2 2\n3\n1\n2\n1000000000\n",
        "1\n100000\n1\n1\n",
        "1\n1\n1\n1000000000\n",
        "5\n100000 100000 100000 100000 100000\n2\n99999\n100000\n",
    ]
    for _ in range(4):
        x = List(random, Between(random, 1, 3000), 1, Between(random, 1, 100_000))
        q = Between(random, 1, 3000)
        m = [
            Between(random, 1, 1_000_000_000) if random() < 0.1 else Between(random, 1, 100_010)
            for _ in range(q)
        ]
        out.append(drink(x, m))
    # A linear scan of the prices for each day takes n * q = 10^10 comparisons.
    out.extend([
        drink(List(random, 100_000, 1, 100_000), List(random, 100_000, 1, 100_000)),
        drink(same, [100_000 - 1 + i % 2 for i in range(100_000)]),
        drink(List(random, 100_000, 1, 100_000), List(random, 100_000, 1, 1_000_000_000)),
    ])
    return out


# === SLUG: find-first-and-last-position-of-element-in-sorted-array ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)

    def sorted_values(n: int, lo: int, hi: int) -> list[int]:
        return sorted(List(random, n, lo, hi))

    def absent(nums: list[int], lo: int, hi: int) -> int:
        present = set(nums)
        while True:
            x = Between(random, lo, hi)
            if x not in present:
                return x

    wide = sorted_values(100_000, -1_000_000_000, 1_000_000_000)
    cases: list[list[object]] = [
        [[], 0],
        [[], -1_000_000_000],
        [[1], 1],
        [[1], 0],
        [[2, 2, 2, 2, 2], 2],
        [[1, 2, 3], 4],
    ]
    for _ in range(5):
        cases.append([sorted_values(Between(random, 1, 3000), -20, 20), Between(random, -22, 22)])
    cases.extend([
        [[7] * 100_000, 7],
        [wide, wide[Between(random, 0, len(wide) - 1)]],
        [wide, absent(wide, -1_000_000_000, 1_000_000_000)],
    ])
    return Calls(cases)


# === SLUG: successful-pairs-of-spells-and-potions ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], [1], 1],
        [[1], [1], 2],
        [[100_000], [100_000], 10_000_000_000],
        [[99_999], [100_000], 10_000_000_000],
        [[1, 2, 3], [1, 2, 3], 1],
    ]
    for i in range(5):
        spells = List(random, Between(random, 1, 3000), 1, 100_000)
        potions = List(random, Between(random, 1, 3000), 1, 100_000)
        success = Between(random, 1, 10_000_000_000)
        if i % 2 == 1:
            success = spells[Between(random, 0, len(spells) - 1)] * potions[Between(random, 0, len(potions) - 1)]
        cases.append([spells, potions, success])
    cases.extend([
        [List(random, 100_000, 1, 100_000), List(random, 100_000, 1, 100_000), Between(random, 1, 10_000_000_000)],
        [List(random, 100_000, 1, 100_000), List(random, 100_000, 1, 100_000), 10_000_000_000],
        [List(random, 100_000, 1, 100_000), List(random, 100_000, 1, 100_000), 1],
    ])
    return Calls(cases)


# === SLUG: cf-474-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    # Generate random labels for worms across piles a.
    def labels(a: list[int], m: int) -> list[int]:
        return List(random, m, 1, sum(a))

    heavy = [1000] * 1000
    out = [
        "5\n2 7 3 4 9\n3\n1 25 11\n",
        "1\n1\n1\n1\n",
        "3\n1 1 1\n3\n3 2 1\n",
        "1\n1000\n2\n1 1000\n",
        "4\n3 1 4 2\n5\n3 4 5 8 9\n",
    ]
    for _ in range(5):
        a = List(random, Between(random, 1, 1000), 1, Between(random, 1, 1000))
        out.append(block(a) + block(labels(a, Between(random, 1, 2000))))
    # A linear walk over piles for each label takes up to n * m = 10^10 steps.
    a_large = List(random, 100_000, 1, 10)
    out.extend([
        block(a_large) + block(labels(a_large, 100_000)),
        block(heavy) + block(labels(heavy, 100_000)),
        block([1] * 100_000) + block([100_000 - i for i in range(100_000)]),
    ])
    return out


# === SLUG: arranging-coins ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    max_int32 = 2_147_483_647

    def triangular(k: int) -> int:
        return k * (k + 1) // 2

    cases: list[list[object]] = [
        [1],
        [2],
        [3],
        [5],
        [6],
        [8],
        [max_int32],
        [2_147_450_880],
        [2_147_450_879],
        [Between(random, 1, 1_000_000)],
        [triangular(Between(random, 2, 1400)) - 1],
        [Between(random, 2_000_000_000, max_int32)],
        [triangular(65_000)],
    ]
    return Calls(cases)


# === SLUG: cf-1873-e ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)

    def block_with(v: int, a: list[int]) -> str:
        return f"{len(a)} {v}\n{Join(a)}\n"

    def tests(t: int, fixed_n: int | None) -> str:
        parts: list[str] = []
        for _ in range(t):
            x = Between(random, 1, 1_000_000_000)
            n = Between(random, 1, 200) if fixed_n is None else fixed_n
            hi = Between(random, 1, 1_000_000_000)
            parts.append(block_with(x, List(random, n, 1, hi)))
        return f"{t}\n" + "".join(parts)

    out = [
        "1\n1 1\n1\n",
        "1\n1 1000000000\n1\n",
        "1\n1 1\n1000000000\n",
        "1\n3 1\n2 2 2\n",
        "1\n2 1000000000\n1000000000 1000000000\n",
        "1\n" + block_with(1, [1_000_000_000] * 200_000),
    ]
    for _ in range(4):
        out.append(tests(Between(random, 1, 50), None))
    # A linear scan over h = 1, 2, ... with a check of all columns takes more than 10^11 steps.
    out.extend([
        "1\n" + block_with(1_000_000_000, List(random, 200_000, 1, 1_000_000_000)),
        tests(10_000, 20),
        "1\n" + block_with(1_000_000_000, List(random, 200_000, 100_000_000, 1_000_000_000)),
    ])
    return out


# === SLUG: koko-eating-bananas ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1],
        [[1_000_000_000], 1],
        [[1_000_000_000], 1_000_000_000],
        [[1_000_000_000], 2],
        [[3, 6, 7, 11], 4],
        [[2, 2, 2], 1_000_000_000],
    ]
    for _ in range(4):
        n = Between(random, 1, 500)
        cases.append([
            List(random, n, 1, Between(random, 1, 1_000_000_000)),
            Between(random, n, 1_000_000_000),
        ])
    cases.extend([
        [List(random, 10_000, 1, 1_000_000_000), 10_000],
        [List(random, 10_000, 1, 1_000_000_000), 20_000],
        [List(random, 10_000, 1, 1_000_000_000), Between(random, 10_000, 1_000_000_000)],
    ])
    return Calls(cases)


# === SLUG: capacity-to-ship-packages-within-d-days ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[7], 1],
        [[500], 1],
        [[1, 2, 3, 4], 4],
        [[5, 5, 5, 5], 1],
        [[1, 500, 1], 2],
        [[3, 2, 2, 4, 1, 4], 3],
    ]
    for _ in range(4):
        n = Between(random, 1, 1000)
        cases.append([List(random, n, 1, 500), Between(random, 1, n)])
    cases.extend([
        [List(random, 50_000, 1, 500), 1],
        [List(random, 50_000, 1, 500), 50],
        [List(random, 50_000, 1, 500), 50_000],
    ])
    return Calls(cases)


# === SLUG: cf-1201-c ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)

    def block_with(v: int, a: list[int]) -> str:
        return f"{len(a)} {v}\n{Join(a)}\n"

    out = [
        "1 1\n1\n",
        "1 1000000000\n1000000000\n",
        "3 1\n5 5 5\n",
        "3 1000000000\n1 1 1\n",
        "5 3\n1 1 9 9 9\n",
    ]
    for _ in range(5):
        k = Between(random, 1, 1_000_000_000)
        n = 2 * Between(random, 0, 1500) + 1
        hi = Between(random, 1, 1_000_000_000)
        out.append(block_with(k, List(random, n, 1, hi)))
    # Raising the median by 1 at a time with a scan of 10^5 numbers takes at least 10^9 steps.
    out.extend([
        block_with(1_000_000_000, List(random, 199_999, 1, 1_000_000_000)),
        block_with(1_000_000_000, [1] * 199_999),
        block_with(1_000_000_000, [1_000_000_000] * 199_999),
    ])
    return out


# === SLUG: count-negative-numbers-in-a-sorted-matrix ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    # Return an m by n matrix where rows and columns do not increase.
    def non_increasing_matrix(m: int, n: int, first: int, step: int) -> list[list[int]]:
        grid = [[0] * n for _ in range(m)]
        for i in range(m):
            for j in range(n):
                if i == 0 and j == 0:
                    grid[i][j] = first
                elif i == 0:
                    grid[i][j] = grid[i][j - 1]
                elif j == 0:
                    grid[i][j] = grid[i - 1][j]
                else:
                    grid[i][j] = min(grid[i - 1][j], grid[i][j - 1])
                if i + j > 0:
                    grid[i][j] = max(-100, grid[i][j] - Between(random, 0, step))
        return grid

    cases: list[list[object]] = [
        [[[-1]]],
        [[[100]]],
        [[[0]]],
        [[[5, 1, 0]]],
        [[[3], [0], [-2], [-5]]],
        [[[-100] * 100 for _ in range(100)]],
    ]
    for _ in range(4):
        cases.append([
            non_increasing_matrix(
                Between(random, 1, 40),
                Between(random, 1, 40),
                Between(random, -100, 100),
                Between(random, 0, 10),
            )
        ])
    cases.extend([
        [non_increasing_matrix(100, 100, 100, 1)],
        [non_increasing_matrix(100, 100, 100, 2)],
    ])
    return Calls(cases)


# === SLUG: peak-index-in-a-mountain-array ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    # Return n numbers that rise strictly up to peak and fall strictly after peak.
    def mountain(n: int, peak: int) -> list[int]:
        arr = [0] * n
        arr[peak] = Between(random, 5 * n, 1_000_000)
        for i in range(peak - 1, -1, -1):
            arr[i] = arr[i + 1] - Between(random, 1, 5)
        for i in range(peak + 1, n):
            arr[i] = arr[i - 1] - Between(random, 1, 5)
        return arr

    cases: list[list[object]] = [
        [[0, 1, 0]],
        [[0, 1_000_000, 0]],
        [[0, 1, 2, 3, 1]],
        [[0, 5, 4, 3, 2, 1]],
        [[0, 1, 2, 3, 4, 0]],
    ]
    for _ in range(4):
        n = Between(random, 3, 2000)
        cases.append([mountain(n, Between(random, 1, n - 2))])
    cases.extend([
        [mountain(100_000, 1)],
        [mountain(100_000, 100_000 - 2)],
        [mountain(100_000, Between(random, 1, 100_000 - 2))],
    ])
    return Calls(cases)


# === SLUG: cf-2009-e ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32

    random = Mulberry32(seed)

    def small() -> int:
        return Between(random, 2, 1000)

    def large() -> int:
        return Between(random, 2, 1_000_000_000)

    def max_n() -> int:
        return 1_000_000_000

    def tests(t: int, n_fn, k_fn) -> str:
        return f"{t}\n" + "".join(f"{n_fn()} {k_fn()}\n" for _ in range(t))

    out = [
        "6\n2 2\n2 1000000000\n1000000000 2\n1000000000 1000000000\n3 2\n4 10\n",
        "1\n2 2\n",
        "1\n1000000000 2\n",
        "1\n2 1000000000\n",
    ]
    for _ in range(4):
        out.append(tests(Between(random, 1, 100), small, small))
    out.extend([
        tests(1000, large, large),
        tests(1000, large, large),
        # A loop over i takes up to 10^9 steps for one test with n = 10^9.
        tests(10_000, large, large),
        tests(10_000, max_n, large),
    ])
    return out


# === SLUG: find-minimum-in-rotated-sorted-array ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, Mulberry32

    random = Mulberry32(seed)

    def sorted_distinct(n: int, lo: int, hi: int) -> list[int]:
        return sorted(Distinct(random, n, lo, hi))

    def rotate(a: list[int], r: int) -> list[int]:
        return a[r:] + a[:r]

    cases: list[list[object]] = [
        [[7]],
        [[2, 1]],
        [[1, 2]],
        [[-5000, 5000]],
        [[5000, -5000]],
    ]
    for _ in range(4):
        n = Between(random, 3, 2000)
        cases.append([rotate(sorted_distinct(n, -5000, 5000), Between(random, 0, n - 1))])
    cases.extend([
        [sorted_distinct(5000, -5000, 5000)],
        [rotate(sorted_distinct(5000, -5000, 5000), 1)],
        [rotate(sorted_distinct(5000, -5000, 5000), 4999)],
    ])
    return Calls(cases)


# === SLUG: search-in-rotated-sorted-array ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, Mulberry32

    random = Mulberry32(seed)

    def sorted_distinct(n: int, lo: int, hi: int) -> list[int]:
        return sorted(Distinct(random, n, lo, hi))

    def rotate(a: list[int], r: int) -> list[int]:
        return a[r:] + a[:r]

    def absent(nums: list[int], lo: int, hi: int) -> int:
        present = set(nums)
        while True:
            x = Between(random, lo, hi)
            if x not in present:
                return x

    def member_or_any(nums: list[int], lo: int, hi: int) -> int:
        if random() < 0.5:
            return nums[Between(random, 0, len(nums) - 1)]
        return Between(random, lo, hi)

    # Return a rotated array of n different numbers and the index of its minimum.
    def rotated(n: int, r: int) -> tuple[list[int], int]:
        return rotate(sorted_distinct(n, -10_000, 10_000), r), (n - r) % n

    at_min, p = rotated(5000, Between(random, 0, 4999))
    before_min, q = rotated(5000, Between(random, 1, 4999))
    missing, _ = rotated(5000, Between(random, 0, 4999))
    cases: list[list[object]] = [
        [[1], 0],
        [[1], 1],
        [[1, 3], 3],
        [[3, 1], 1],
        [[3, 1], 2],
        [[5, 1, 3], 5],
    ]
    for _ in range(4):
        n = Between(random, 3, 2000)
        nums, _ = rotated(n, Between(random, 0, n - 1))
        cases.append([nums, member_or_any(nums, -10_000, 10_000)])
    cases.extend([
        [at_min, at_min[p]],
        [before_min, before_min[q - 1]],
        [missing, absent(missing, -10_000, 10_000)],
    ])
    return Calls(cases)


# === SLUG: minimum-moves-to-equal-array-elements-ii ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "[[0]]",
        "[[-1000000000,1000000000]]",
        "[[0,0,0,12]]",
        "[[7,7,7,7,7]]",
        "[[-5,-1,3,100]]",
    ]
    for n in (5, 30, 200, 1500, 10_000, 25_000):
        out.append(Call(List(random, n, -1_000_000_000, 1_000_000_000)))
    return out


# === SLUG: minimum-cost-to-make-array-equal ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "[[5],[10]]",
        "[[1,1000000],[1,1]]",
        "[[1,1000000],[1000000,1]]",
        "[[1,2,3,4],[5,5,5,5]]",
        "[[1,100,200],[1,1000,1]]",
    ]
    for n in (6, 30, 200, 1000, 5000, 12_000):
        out.append(Call(List(random, n, 1, 1_000_000), List(random, n, 1, 100_000)))
    return out


# === SLUG: cf-439-d ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Join, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "1 1\n5\n3\n",
        "1 1\n1\n1000000000\n",
        "2 2\n1 1\n10 10\n",
        "3 3\n1 5 9\n2 6 10\n",
        "2 3\n10 20\n5 10 10\n",
    ]
    configs = (
        (5, 5, 20),
        (30, 40, 1000),
        (300, 250, 100_000),
        (2000, 2000, 1_000_000_000),
        (6000, 6000, 1_000_000_000),
        (10_000, 10_000, 1_000_000_000),
    )
    for n, m, lim in configs:
        a = Join(List(random, n, 1, lim))
        b = Join(List(random, m, 1, lim))
        out.append(f"{n} {m}\n{a}\n{b}\n")
    return out


# === SLUG: cf-1355-e ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "1 10 10 10\n5\n",
        "3 0 5 10\n1 5 10\n",
        "3 5 0 10\n1 5 10\n",
        "3 5 5 0\n1 5 10\n",
        "4 10000 10000 10000\n0 0 1000000000 1000000000\n",
    ]
    configs = (
        (6, 20),
        (40, 1000),
        (300, 100_000),
        (2000, 1_000_000_000),
        (6000, 1_000_000_000),
        (10_000, 1_000_000_000),
    )
    for n, lim in configs:
        a_cost = Between(random, 0, 10_000)
        r_cost = Between(random, 0, 10_000)
        m_cost = Between(random, 0, 10_000)
        heights = Join(List(random, n, 0, lim))
        out.append(f"{n} {a_cost} {r_cost} {m_cost}\n{heights}\n")
    return out
