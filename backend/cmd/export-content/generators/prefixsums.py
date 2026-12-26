# === SLUG: find-pivot-index ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, List, Mulberry32

    random = Mulberry32(seed)
    # Only index 9998 is a pivot: 4999 pairs (v, -v) with v > 0, then x < 0, then 0.
    late: list[int] = []
    for _ in range(4999):
        v = Between(random, 1, 1000)
        late.extend([v, -v])
    late.extend([Between(random, -1000, -1), 0])

    cases: list[list[object]] = [
        [[0]],
        [[1000]],
        [[-1000, 1000]],
        [[0, 0]],
        [[1, -1, 3]],
        [[1] * 9999],
        [[1] * 10_000],
        *From(4, lambda _: [List(random, Between(random, 2, 60), -3, 3)]),
        [List(random, 10_000, -1000, 1000)],
        [late],
    ]
    return Calls(cases)


# === SLUG: cf-1807-d ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    def odd_queries(n: int, q: int, hi: int, whole: bool) -> str:
        rows = [f"{n} {q}", Join(List(random, n, 1, hi))]
        for _ in range(q):
            if whole:
                lo, r = 1, n
            else:
                lo = Between(random, 1, n)
                r = Between(random, lo, n)
            rows.append(f"{lo} {r} {Between(random, 1, hi)}")
        return "\n".join(rows) + "\n"

    def make_medium(i: int) -> str:
        hi = 10 if i % 2 == 0 else 1_000_000_000
        return Tests(
            From(
                Between(random, 1, 5),
                lambda _: odd_queries(
                    Between(random, 1, 30), Between(random, 1, 30), hi, False
                ),
            )
        )

    # 5 * 10^4 queries over the whole array make a naive sum per query perform 2.5 * 10^9 additions.
    return [
        "1\n1 1\n1\n1 1 1\n",
        "1\n1 1\n1000000000\n1 1 1000000000\n",
        "1\n2 2\n1 2\n1 2 1\n2 2 1\n",
        Tests(From(10_000, lambda _: odd_queries(1, 1, 1_000_000_000, False))),
        *From(4, make_medium),
        Tests([odd_queries(50_000, 50_000, 1_000_000_000, False)]),
        Tests([odd_queries(50_000, 50_000, 1_000_000_000, True)]),
        Tests(From(2, lambda _: odd_queries(25_000, 25_000, 1_000_000_000, False))),
    ]


# === SLUG: product-of-array-except-self ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, List, Mulberry32

    random = Mulberry32(seed)

    # Return n values of 1 or -1 and place each element of big at a distinct random index.
    def signs(n: int, big: list[int]) -> list[int]:
        a = [2 * Between(random, 0, 1) - 1 for _ in range(n)]
        places = list(range(n))
        for i, x in enumerate(big):
            j = Between(random, i, n - 1)
            places[i], places[j] = places[j], places[i]
            a[places[i]] = x
        return a

    def make_medium(_: int) -> list[object]:
        n = Between(random, 2, 60)
        return [signs(n, List(random, Between(random, 0, min(n, 6)), -30, 30))]

    # Keep the product of absolute values of nonzero elements at most 2^31 - 1 so all prefixes, suffixes, and answers fit in 32 bits.
    cases: list[list[object]] = [
        [[0, 0]],
        [[2, 3]],
        [[30, -30]],
        [[0, 5]],
        [[1] * 100_000],
        [[-1] * 100_000],
        *From(4, make_medium),
        [signs(100_000, List(random, 3, 2, 21))],
        [signs(100_000, [0, *List(random, 6, 2, 30)])],
        [signs(100_000, [0, 0])],
    ]
    return Calls(cases)


# === SLUG: cf-433-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Join, List, Mulberry32

    random = Mulberry32(seed)

    def stones(v: list[int], m: int, whole: bool) -> str:
        n = len(v)
        rows = [str(n), Join(v), str(m)]
        for _ in range(m):
            if whole:
                lo, r = 1, n
            else:
                lo = Between(random, 1, n)
                r = Between(random, lo, n)
            rows.append(f"{Between(random, 1, 2)} {lo} {r}")
        return "\n".join(rows) + "\n"

    pairs = [
        f"{kind} {lo} {r}\n"
        for kind in (1, 2)
        for lo in range(1, 6)
        for r in range(lo, 6)
    ]
    # A naive sum per question on the first largest input adds 10^9 numbers.
    return [
        "1\n1\n2\n1 1 1\n2 1 1\n",
        "1\n1000000000\n2\n2 1 1\n1 1 1\n",
        f"5\n5 4 3 2 1\n{len(pairs)}\n{''.join(pairs)}",
        stones([7] * 6, 10, False),
        *From(
            4,
            lambda i: stones(
                List(
                    random,
                    Between(random, 1, 30),
                    1,
                    10 if i % 2 == 0 else 1_000_000_000,
                ),
                Between(random, 1, 30),
                False,
            ),
        ),
        stones(List(random, 40_000, 1, 1_000_000_000), 25_000, True),
        stones(List(random, 40_000, 1, 10), 40_000, False),
    ]


# === SLUG: contains-duplicate ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, From, List, Mulberry32

    random = Mulberry32(seed)

    def repeat_at_end() -> list[int]:
        a = Distinct(random, 100_000, -1_000_000_000, 1_000_000_000)
        a[-1] = a[0]
        return a

    def make_medium(i: int) -> list[object]:
        hi = 5 if i % 2 == 0 else 1_000_000_000
        return [List(random, Between(random, 1, 60), -hi, hi)]

    # Distinct values force a set solution to scan the whole input.
    cases: list[list[object]] = [
        [[0]],
        [[1_000_000_000, -1_000_000_000]],
        [[-1_000_000_000, -1_000_000_000]],
        [[1, 2, 1]],
        [[3, 1, 2]],
        *From(4, make_medium),
        [Distinct(random, 100_000, -1_000_000_000, 1_000_000_000)],
        [repeat_at_end()],
        [[1_000_000_000 - i for i in range(100_000)]],
    ]
    return Calls(cases)


# === SLUG: subarray-sum-equals-k ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, List, Mulberry32

    random = Mulberry32(seed)
    # Brute force over all start indices performs n(n + 1) / 2 = 2 * 10^8 additions at n = 20,000.
    cases: list[list[object]] = [
        [[1], 1],
        [[-1000], -1000],
        [[1000], 0],
        [[0] * 20_000, 0],
        [[1000] * 20_000, 10_000_000],
        [[-1000, 1000] * 10_000, 0],
        *From(
            4,
            lambda _: [
                List(random, Between(random, 1, 60), -3, 3),
                Between(random, -5, 5),
            ],
        ),
        [List(random, 20_000, -1000, 1000), Between(random, -3000, 3000)],
        [List(random, 20_000, -2, 2), 1],
    ]
    return Calls(cases)


# === SLUG: contiguous-array ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, List, Mulberry32

    random = Mulberry32(seed)
    # Brute force over all subarrays performs n(n + 1) / 2 = 5 * 10^9 steps at n = 100,000.
    cases: list[list[object]] = [
        [[0]],
        [[1]],
        [[0, 1]],
        [[1, 1, 0, 0]],
        [[0] * 100_000],
        [[0, 1] * 50_000],
        [[1] * 50_000 + [0] * 50_000],
        *From(3, lambda _: [List(random, Between(random, 1, 60), 0, 1)]),
        [List(random, 100_000, 0, 1)],
        [From(100_000, lambda _: min(1, Between(random, 0, 4) // 2))],
    ]
    return Calls(cases)


# === SLUG: cf-1915-e ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    def glasses(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    def increasing(n: int) -> list[int]:
        out: list[int] = []
        last = 0
        for _ in range(n):
            last += Between(random, 1, 5000)
            out.append(last)
        return out

    # Strictly increasing amounts avoid repeated prefixes so the answer is NO after a full scan.
    # Setting the last amount equal to the previous amount places the first repeat at the end.
    def late() -> list[int]:
        a = increasing(200_000)
        a[-1] = a[-2]
        return a

    def make_medium(i: int) -> str:
        hi = 5 if i % 2 == 0 else 1_000_000_000
        return Tests(
            From(
                Between(random, 1, 5),
                lambda _: glasses(List(random, Between(random, 1, 30), 1, hi)),
            )
        )

    return [
        "1\n1\n1\n",
        "1\n2\n1 1\n",
        "1\n2\n1000000000 1\n",
        "1\n3\n2 4 2\n",
        Tests(From(10_000, lambda _: glasses(List(random, 20, 1, 3)))),
        *From(4, make_medium),
        Tests([glasses(increasing(200_000))]),
        Tests([glasses(late())]),
        Tests(From(2, lambda _: glasses(List(random, 100_000, 1, 3)))),
    ]


# === SLUG: cf-1398-c ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Mulberry32, RandomText, Tests

    random = Mulberry32(seed)

    def digits(n: int, hi: int) -> str:
        return f"{n}\n{RandomText(random, n, '0123456789'[: hi + 1])}\n"

    def make_medium(i: int) -> str:
        hi = 9 if i % 2 == 0 else 2
        return Tests(
            From(
                Between(random, 1, 5),
                lambda _: digits(Between(random, 1, 30), hi),
            )
        )

    # 10^5 ones produce the largest answer 5,000,050,000.
    return [
        "1\n1\n1\n",
        "1\n1\n0\n",
        "1\n1\n9\n",
        "1\n100000\n" + ("1" * 100_000) + "\n",
        "1\n100000\n" + ("0" * 100_000) + "\n",
        Tests(From(1000, lambda _: digits(100, 2))),
        *From(4, make_medium),
        Tests([digits(100_000, 2)]),
        Tests([digits(100_000, 9)]),
    ]


# === SLUG: maximum-population-year ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, Mulberry32

    random = Mulberry32(seed)

    def people(n: int, lo: int) -> list[list[int]]:
        out: list[list[int]] = []
        for _ in range(n):
            birth = Between(random, lo, 2049)
            out.append([birth, Between(random, birth + 1, 2050)])
        return out

    cases: list[list[object]] = [
        [[[1950, 2050]]],
        [[[2049, 2050]]],
        [[[1950, 1951], [2049, 2050]]],
        [[[1950, 2050] for _ in range(100)]],
        *From(4, lambda _: [people(Between(random, 2, 60), 1950)]),
        [people(100, 1950)],
        [people(100, 2030)],
    ]
    return Calls(cases)


# === SLUG: corporate-flight-bookings ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, Mulberry32

    random = Mulberry32(seed)

    def segment(size: int, length: int) -> tuple[int, int]:
        lo = Between(random, 1, size)
        return lo, Between(random, lo, min(size, lo + length - 1))

    def bookings(count: int, n: int, length: int, seats: int) -> list[list[int]]:
        out: list[list[int]] = []
        for _ in range(count):
            first, last = segment(n, length)
            out.append([first, last, Between(random, 1, seats)])
        return out

    def make_medium(_: int) -> list[object]:
        n = Between(random, 1, 60)
        return [bookings(Between(random, 1, 60), n, n, 10_000), n]

    # A direct loop over each booking performs 4 * 10^8 additions on the first largest input.
    cases: list[list[object]] = [
        [[[1, 1, 1]], 1],
        [[[1, 1, 10_000]], 1],
        [[[1, 20_000, 10_000]], 20_000],
        [[[20_000, 20_000, 1]], 20_000],
        *From(4, make_medium),
        [[[1, 20_000, 10_000] for _ in range(20_000)], 20_000],
        [bookings(20_000, 20_000, 20_000, 10_000), 20_000],
        [bookings(20_000, 20_000, 1, 10_000), 20_000],
    ]
    return Calls(cases)


# === SLUG: cf-816-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Mulberry32

    random = Mulberry32(seed)

    def segment(size: int, length: int) -> tuple[int, int]:
        lo = Between(random, 1, size)
        return lo, Between(random, lo, min(size, lo + length - 1))

    def coffee(n: int, k: int, q: int, hi: int, length: int, whole: bool) -> str:
        rows = [f"{n} {k} {q}"]
        for _ in range(n):
            lo, r = segment(hi, length)
            rows.append(f"{lo} {r}")
        for _ in range(q):
            a, b = (1, 200_000) if whole else segment(hi, hi)
            rows.append(f"{a} {b}")
        return "\n".join(rows) + "\n"

    def make_medium(_: int) -> str:
        n = Between(random, 1, 30)
        return coffee(
            n, Between(random, 1, n), Between(random, 1, 30), 100, 100, False
        )

    # Recipes of at most 40 temperatures cover each temperature about 5 times, so k = 5 makes half admissible.
    return [
        "1 1 1\n1 1\n1 1\n",
        "1 1 1\n1 200000\n1 200000\n",
        "2 2 1\n1 1\n2 2\n1 2\n",
        "3 1 2\n5 5\n5 5\n5 5\n5 5\n4 6\n",
        *From(4, make_medium),
        coffee(50_000, 2, 40_000, 200_000, 200_000, True),
        coffee(50_000, 1, 40_000, 200_000, 200_000, False),
        coffee(50_000, 5, 40_000, 200_000, 40, False),
    ]


# === SLUG: cf-295-a ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Join, List, Mulberry32

    random = Mulberry32(seed)

    def segment(size: int, length: int) -> tuple[int, int]:
        lo = Between(random, 1, size)
        return lo, Between(random, lo, min(size, lo + length - 1))

    def operations_input(
        a: list[int],
        m: int,
        k: int,
        op_length: int,
        hi_d: int,
        query_length: int,
        whole: bool,
    ) -> str:
        n = len(a)
        rows = [f"{n} {m} {k}", Join(a)]
        for _ in range(m):
            lo, r = segment(n, op_length)
            rows.append(f"{lo} {r} {Between(random, 0, hi_d)}")
        for _ in range(k):
            x, y = (1, m) if whole else segment(m, query_length)
            rows.append(f"{x} {y}")
        return "\n".join(rows) + "\n"

    def make_medium(i: int) -> str:
        hi = 10 if i % 2 == 0 else 100_000
        n = Between(random, 1, 30)
        m = Between(random, 1, 30)
        return operations_input(
            List(random, n, 0, hi), m, Between(random, 1, 30), n, hi, m, False
        )

    # A loop over operations for each query performs k * m = 9 * 10^8 steps on the second largest input.
    return [
        "1 1 1\n0\n1 1 0\n1 1\n",
        "1 1 1\n100000\n1 1 100000\n1 1\n",
        "3 2 1\n0 0 0\n1 3 5\n2 2 7\n1 2\n",
        *From(4, make_medium),
        operations_input(
            List(random, 30_000, 0, 100_000),
            30_000,
            30_000,
            30_000,
            100_000,
            30_000,
            False,
        ),
        operations_input(
            List(random, 30_000, 0, 100_000),
            30_000,
            30_000,
            10,
            100_000,
            0,
            True,
        ),
        operations_input(
            List(random, 30_000, 0, 100_000),
            30_000,
            30_000,
            10,
            9,
            10,
            False,
        ),
    ]


# === SLUG: image-smoother ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, List, Mulberry32

    random = Mulberry32(seed)

    def matrix(m: int, n: int, lo: int, hi: int) -> list[list[int]]:
        return From(m, lambda _: List(random, n, lo, hi))

    def filled(m: int, n: int, x: int) -> list[list[int]]:
        return [[x] * n for _ in range(m)]

    cases: list[list[object]] = [
        [[[0]]],
        [[[255]]],
        [filled(1, 200, 255)],
        [matrix(200, 1, 0, 255)],
        [[[0, 255]]],
        [filled(200, 200, 255)],
        *From(
            4,
            lambda _: [
                matrix(Between(random, 1, 20), Between(random, 1, 20), 0, 255)
            ],
        ),
        [matrix(200, 200, 0, 255)],
        [matrix(200, 1, 0, 255)],
    ]
    return Calls(cases)


# === SLUG: matrix-block-sum ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, List, Mulberry32

    random = Mulberry32(seed)

    def matrix(m: int, n: int, lo: int, hi: int) -> list[list[int]]:
        return From(m, lambda _: List(random, n, lo, hi))

    def filled(m: int, n: int, x: int) -> list[list[int]]:
        return [[x] * n for _ in range(m)]

    cases: list[list[object]] = [
        [[[1]], 1],
        [[[100]], 100],
        [filled(1, 100, 100), 1],
        [matrix(100, 1, 1, 100), 50],
        [filled(100, 100, 1), 1],
        *From(
            4,
            lambda _: [
                matrix(Between(random, 1, 20), Between(random, 1, 20), 1, 100),
                Between(random, 1, 5),
            ],
        ),
        [matrix(100, 100, 1, 100), 100],
        [filled(100, 100, 100), 50],
        [matrix(100, 100, 1, 100), 1],
    ]
    return Calls(cases)


# === SLUG: increment-submatrices-by-one ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, Mulberry32

    random = Mulberry32(seed)

    def segment(size: int, length: int) -> tuple[int, int]:
        lo = Between(random, 1, size)
        return lo, Between(random, lo, min(size, lo + length - 1))

    def submatrices(count: int, n: int, length: int) -> list[list[int]]:
        out: list[list[int]] = []
        for _ in range(count):
            r1, r2 = segment(n, length)
            c1, c2 = segment(n, n)
            out.append([r1 - 1, c1 - 1, r2 - 1, c2 - 1])
        return out

    def make_medium(_: int) -> list[object]:
        n = Between(random, 1, 20)
        return [n, submatrices(Between(random, 1, 30), n, n)]

    # A direct loop over cells in each query performs q * n^2 = 9 * 10^8 additions on the second largest input.
    cases: list[list[object]] = [
        [1, [[0, 0, 0, 0]]],
        [500, [[0, 0, 499, 499]]],
        [2, [[0, 1, 1, 1], [1, 0, 1, 1]]],
        [5, [[2, 2, 2, 2] for _ in range(10_000)]],
        *From(4, make_medium),
        [350, submatrices(10_000, 350, 350)],
        [300, [[0, 0, 299, 299] for _ in range(10_000)]],
        [350, submatrices(10_000, 350, 1)],
    ]
    return Calls(cases)


# === SLUG: cf-1722-e ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Mulberry32, Tests

    random = Mulberry32(seed)

    def rectangles(n: int, q: int, hi: int, whole: bool) -> str:
        rows = [f"{n} {q}"]
        for _ in range(n):
            rows.append(f"{Between(random, 1, hi)} {Between(random, 1, hi)}")
        top = min(hi + 1, 1000)
        for _ in range(q):
            if whole:
                rows.append("1 1 1000 1000")
            else:
                hs = Between(random, 1, top - 1)
                ws = Between(random, 1, top - 1)
                hb = Between(random, hs + 1, top)
                wb = Between(random, ws + 1, top)
                rows.append(f"{hs} {ws} {hb} {wb}")
        return "\n".join(rows) + "\n"

    # Every input has t <= 3 so a Python solution can build a 1001 x 1001 table per test.
    return [
        "1\n1 1\n1 1\n1 1 2 2\n",
        "1\n1 1\n2 2\n1 1 3 3\n",
        "1\n1 1\n1000 1000\n999 999 1000 1000\n",
        "1\n2 2\n500 500\n500 501\n499 499 501 501\n499 499 501 502\n",
        *From(
            4,
            lambda _: Tests(
                From(
                    Between(random, 1, 3),
                    lambda _: rectangles(
                        Between(random, 1, 50), Between(random, 1, 50), 20, False
                    ),
                )
            ),
        ),
        Tests([rectangles(30_000, 20_000, 1000, False)]),
        Tests([rectangles(30_000, 20_000, 1000, True)]),
        Tests(From(2, lambda _: rectangles(10_000, 10_000, 1000, False))),
    ]
