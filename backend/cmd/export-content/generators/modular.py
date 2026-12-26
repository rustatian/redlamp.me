# === SLUG: binary-prefix-divisible-by-5 ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Calls, List, Mulberry32
    random = Mulberry32(seed)
    return Calls([
        [[0]],
        [[1]],
        [[1, 0, 1, 0]],
        [[1] * 20],
        [[0] * 50],
        [[1 - i % 2 for i in range(31)]],
        *([List(random, n, 0, 1)] for n in (100, 1000, 10000, 50000)),
        [List(random, 100000, 0, 1)],
        [[1] * 100000],
    ])


# === SLUG: cf-1490-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests
    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    return [
        "4\n6\n0 2 5 5 4 8\n6\n2 0 2 1 0 0\n9\n7 1 3 4 2 10 3 9 6\n6\n0 1 2 3 4 5\n",
        Tests([block([0, 0, 0]), block([1, 1, 1]), block([2, 2, 2])]),
        Tests([block([100, 100, 99])]),
        Tests([block([100, 100, 100])]),
        Tests([block([0, 1, 2, 3, 4, 5, 6, 7, 8])]),
        Tests([block(List(random, 3 * Between(random, 1, 10), 0, 100)) for _ in range(10)]),
        Tests([block(List(random, 3 * Between(random, 1, 100), 0, 100)) for _ in range(100)]),
        Tests([block([3 * Between(random, 0, 33) + 1 for _ in range(300)])]),
        Tests([block(List(random, 15, 0, 100)) for _ in range(10000)]),
        Tests([block([3 * Between(random, 0, 33) for _ in range(30000)]) for _ in range(5)]),
        Tests([block(List(random, 30000, 0, 100)) for _ in range(5)]),
        Tests([block([3 * Between(random, 0, 32) + 2 for _ in range(30000)])]),
    ]


# === SLUG: check-if-array-pairs-are-divisible-by-k ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32, Shuffle
    random = Mulberry32(seed)

    def pairs(n: int, k: int) -> list[int]:
        a: list[int] = []
        for _ in range(n // 2):
            x = Between(random, -1_000_000_000, 1_000_000_000)
            r = (-x) % k
            partner = k * Between(random, -((1_000_000_000 + r) // k), (1_000_000_000 - r) // k) + r
            a.append(x)
            a.append(partner)
        Shuffle(random, a)
        return a

    def broken(a: list[int]) -> list[int]:
        b = list(a)
        i = Between(random, 0, len(b) - 1)
        if b[i] == 1_000_000_000:
            b[i] -= 1
        else:
            b[i] += 1
        return b

    k = Between(random, 2, 100)
    medium = pairs(1000, k)
    return Calls([
        [[1, 2, 3, 4, 5, 10, 6, 7, 8, 9], 5],
        [[1, 2, 3, 4, 5, 6], 7],
        [[1, 2, 3, 4, 5, 6], 10],
        [[-7, 5], 1],
        [[0] * 6, 7],
        [[3, 3, 3, 0, 1, 5], 6],
        [[-1, -9, -2, -8, -3, -7, -5, -10], 5],
        [medium, k],
        [broken(medium), k],
        [pairs(100000, 100000), 100000],
        [List(random, 100000, -1_000_000_000, 1_000_000_000), 2],
        [broken(pairs(100000, 99999)), 99999],
    ])


# === SLUG: subarray-sums-divisible-by-k ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32
    random = Mulberry32(seed)
    return Calls([
        [[4, 5, 0, -2, -3, 1], 5],
        [[5], 9],
        [[0, 0, 0], 2],
        [[7] * 5, 7],
        [[(1 - 2 * (i % 2)) * Between(random, 1, 10000) for i in range(20)], Between(random, 2, 20)],
        [[Between(random, -10000, 10000)], 10000],
        *(
            [List(random, n, -10000, 10000), Between(random, 2, max_k)]
            for n, max_k in ((100, 20), (1000, 200), (10000, 10000))
        ),
        [[2 * Between(random, -5000, 5000) for _ in range(30000)], 2],
        [List(random, 30000, -10000, 10000), 10000],
        [[-10000] * 30000, 9999],
    ])


# === SLUG: cf-1931-d ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests
    random = Mulberry32(seed)

    def divisible(x: int, y: int, a: list[int]) -> str:
        return f"{len(a)} {x} {y}\n{Join(a)}\n"

    return [
        "7\n6 5 2\n1 2 7 4 9 6\n7 9 5\n1 10 15 3 8 12 15\n9 4 10\n14 10 2 2 11 11 13 5 6\n9 5 6\n10 7 6 7 9 7 7 10 10\n9 6 2\n4 9 7 1 2 2 13 3 15\n9 2 3\n14 6 1 15 12 15 8 2 15\n10 5 7\n13 3 3 2 12 11 3 7 13 14\n",
        Tests([divisible(1, 1, [1, 1])]),
        Tests([divisible(2, 3, [Between(random, 1, 1_000_000_000)] * 6)]),
        Tests([divisible(1_000_000_000, 1_000_000_000, [1_000_000_000, 1, 1_000_000_000, 999_999_999, 1_000_000_000])]),
        Tests([divisible(3, 1, [3, 6, 9, 12])]),
        Tests([
            divisible(Between(random, 1, 10), Between(random, 1, 10), List(random, Between(random, 2, 20), 1, 100))
            for _ in range(100)
        ]),
        Tests([
            divisible(
                Between(random, 1, 100),
                Between(random, 1, 100),
                List(random, Between(random, 2, 2000), 1, 1_000_000_000),
            )
            for _ in range(10)
        ]),
        Tests([
            divisible(Between(random, 1, 20), Between(random, 1, 20), List(random, 20, 1, 1_000_000_000))
            for _ in range(10000)
        ]),
        Tests([divisible(1_000_000_000, 999_999_999, List(random, 200000, 1, 1_000_000_000))]),
        Tests([divisible(5, 7, List(random, 200000, 1, 1_000_000_000))]),
        Tests([divisible(2, 3, List(random, 100000, 1, 1_000_000_000)) for _ in range(2)]),
    ]


# === SLUG: cf-1594-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Mulberry32, Tests
    random = Mulberry32(seed)

    def line(*values: int) -> str:
        return Join(values) + "\n"

    return [
        "3\n3 4\n2 12\n105 564\n",
        Tests([line(2, 1)]),
        Tests([line(2, 1_000_000_000)]),
        Tests([line(10, 7)]),
        Tests([line(10, 8)]),
        Tests([line(1_000_000_000, 1_000_000_000)]),
        Tests([line(1_000_000_000, 1 << 29)]),
        Tests([line(1_000_000_000, 999_999_999)]),
        Tests([line(Between(random, 2, 10), Between(random, 1, 1000)) for _ in range(100)]),
        Tests([line(Between(random, 2, 1_000_000_000), Between(random, 1, 1_000_000_000)) for _ in range(10000)]),
        Tests([line(2, Between(random, 1, 1_000_000_000)) for _ in range(10000)]),
        Tests([line(Between(random, 2, 1_000_000_000), (1 << 29) - 1) for _ in range(10000)]),
    ]


# === SLUG: double-modular-exponentiation ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32
    random = Mulberry32(seed)

    def four(n: int, fixed: dict[int, int] | None = None) -> list[list[int]]:
        out: list[list[int]] = []
        for _ in range(n):
            v = List(random, 4, 1, 1000)
            if fixed:
                for i, x in fixed.items():
                    v[i] = x
            out.append(v)
        return out

    last_digits = (0, 1, 5, 6)
    return Calls([
        [[[2, 3, 3, 10], [3, 3, 3, 1], [6, 1, 1, 4]], 2],
        [[[39, 3, 1000, 1000]], 17],
        [four(5, {3: 1}), 0],
        [four(5), 1000],
        [[[1000, 1000, 1000, 1000] for _ in range(3)], 0],
        [
            [
                [
                    10 * Between(random, 1, 99) + last_digits[i % 4],
                    Between(random, 1, 1000),
                    Between(random, 1, 1000),
                    Between(random, 1, 10),
                ]
                for i in range(20)
            ],
            Between(random, 0, 9),
        ],
        [four(10), Between(random, 0, 9)],
        [four(30), 1],
        [four(50, {3: 10}), Between(random, 0, 9)],
        [[[1000, 1000, 1000, 1000] for _ in range(100)], 0],
        [four(100), 1000],
        [four(100, {0: 2}), Between(random, 0, 9)],
    ])


# === SLUG: count-good-numbers ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)
    return Calls([
        [1],
        [2],
        [3],
        [4],
        [50],
        *([Between(random, 1_000_000, 1_000_000_000_000_000)] for _ in range(4)),
        [1 << 49],
        [1_000_000_000_000_000 - 1],
        [1_000_000_000_000_000],
    ])


# === SLUG: super-pow ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32
    random = Mulberry32(seed)
    max_int32 = 2_147_483_647

    def digits(n: int) -> list[int]:
        d = List(random, n, 0, 9)
        d[0] = Between(random, 1, 9)
        return d

    return Calls([
        [2, [3]],
        [2, [1, 0]],
        [1, [4, 3, 3, 8, 5, 2]],
        [1337, digits(5)],
        [1338, digits(5)],
        [2674, digits(5)],
        *([Between(random, 1, max_int32), digits(n)] for n in (10, 100, 1000)),
        [Between(random, 1, max_int32), digits(2000)],
        [max_int32, [9] * 2000],
        [2, [1] + [0] * 1999],
    ])


# === SLUG: cf-1236-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Mulberry32
    random = Mulberry32(seed)

    def line(*values: int) -> str:
        return Join(values) + "\n"

    return [
        line(1, 3),
        line(2, 2),
        line(1, 1),
        line(5, 2),
        line(1, 500_000_003),
        *(line(Between(random, 1, 1_000_000_000), Between(random, 1, 1_000_000_000)) for _ in range(4)),
        line(1_000_000_000, 1),
        line(1, 1_000_000_000),
        line(1_000_000_000, 1_000_000_000),
    ]


# === SLUG: prime-arrangements ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)
    return Calls([
        [1],
        [2],
        [3],
        [4],
        [5],
        [10],
        [23],
        [97],
        *([Between(random, 11, 96)] for _ in range(3)),
        [98],
        [99],
        [100],
    ])


# === SLUG: cf-2008-f ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Shuffle, Tests
    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    def half_zeros() -> str:
        a = [0] * 500 + List(random, 500, 1, 1_000_000_000)
        Shuffle(random, a)
        return block(a)

    return [
        "3\n3\n3 2 3\n4\n2 2 2 4\n5\n1 2 3 4 5\n",
        Tests([block([0, 0])]),
        Tests([block([1_000_000_000, 1_000_000_000])]),
        Tests([block([1, 1, 2])]),
        Tests([block([0, 1_000_000_000, 0, 1_000_000_000])]),
        Tests([block(List(random, Between(random, 2, 20), 0, 10)) for _ in range(100)]),
        Tests([block(List(random, Between(random, 2, 2000), 0, 1_000_000_000)) for _ in range(10)]),
        Tests([half_zeros() for _ in range(2)]),
        Tests([block(List(random, 20, 0, 1_000_000_000)) for _ in range(10000)]),
        Tests([block(List(random, 200000, 0, 1_000_000_000))]),
        Tests([block(List(random, 200000, 1_000_000_000 - 10, 1_000_000_000))]),
        Tests([block([1_000_000_000] * 200000)]),
    ]


# === SLUG: cf-1569-c ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Shuffle, Tests
    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    def unique_max(n: int, top: int, k: int) -> str:
        a = [top] + [top - 1] * k + List(random, n - k - 1, 1, top - 2)
        Shuffle(random, a)
        return block(a)

    return [
        "4\n2\n1 2\n3\n5 5 5\n4\n1 3 3 7\n6\n3 4 2 1 3 3\n",
        Tests([block([7, 7])]),
        Tests([block([1, 1, 3])]),
        Tests([block([2, 2, 3])]),
        Tests([block([1_000_000_000, 999_999_999, 1, 1, 1])]),
        Tests([block([5, 4, 4, 4] + [1] * 9)]),
        Tests([block(List(random, Between(random, 2, 8), 1, 5)) for _ in range(100)]),
        Tests([block(List(random, 20, 1, 4)) for _ in range(10000)]),
        Tests([block(List(random, 100000, 1, 1_000_000_000)) for _ in range(2)]),
        Tests([unique_max(200000, 1_000_000_000, 5)]),
        Tests([block([1_000_000_000, 1_000_000_000] + List(random, 199998, 1, 1_000_000_000))]),
        Tests([unique_max(200000, 1_000_000_000, 199999)]),
    ]


# === SLUG: count-anagrams ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Shuffle
    random = Mulberry32(seed)
    alphabet = "abcdefghijklmnopqrstuvwxyz"

    def word(n: int, letters_count: int) -> str:
        return "".join(alphabet[Between(random, 0, letters_count - 1)] for _ in range(n))

    def words(n: int, longest: int, letters_count: int) -> str:
        parts: list[str] = []
        size = 0
        while True:
            w = word(Between(random, 1, longest), letters_count)
            if size + len(w) + len(parts) > n:
                return " ".join(parts)
            size += len(w)
            parts.append(w)

    letters = list(alphabet)
    Shuffle(random, letters)
    return Calls([
        ["too hot"],
        ["aa"],
        ["a"],
        ["abc def"],
        ["aab bba ccc"],
        ["a" * 15 + "b" * 15],
        ["".join(letters)],
        [words(9999, 1, 26)],
        [words(10000, 10, 3)],
        [words(30000, 100, 26)],
        [word(100000, 2)],
        [word(100000, 26)],
        [" ".join(word(19999, 26) for _ in range(5))],
    ])


# === SLUG: cf-2025-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32
    random = Mulberry32(seed)

    def pairs(t: int, lo: int, hi: int, top: int) -> str:
        n = List(random, t, lo, hi)
        k = [Between(random, 1, min(x - 1, top)) for x in n]
        return f"{t}\n{Join(n)}\n{Join(k)}\n"

    last = List(random, 80000, 2, 100000)
    before = [x - 1 for x in last]
    return [
        "7\n2 5 5 100000 100000 100000 100000\n1 2 3 1 33333 66666 99999\n",
        "1\n2\n1\n",
        "3\n3 4 4\n2 1 3\n",
        "2\n31 31\n30 29\n",
        "3\n6 6 6\n3 4 5\n",
        "1\n100000\n99999\n",
        pairs(100, 2, 100000, 100000),
        pairs(1000, 2, 100000, 100000),
        pairs(10000, 2, 50, 50),
        # Keep output under 1_000_000 characters by capping general tests at 80_000 and large counts at k <= 16.
        pairs(80000, 2, 100000, 100000),
        f"80000\n{Join(last)}\n{Join(before)}\n",
        pairs(100000, 2, 100000, 16),
    ]


# === SLUG: find-the-n-th-value-after-k-seconds ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32
    random = Mulberry32(seed)
    return [
        Call(4, 5),
        Call(5, 3),
        Call(1, 1),
        Call(1, 1000),
        Call(1000, 1),
        Call(2, 2),
        *(Call(Between(random, 2, 1000), Between(random, 2, 1000)) for _ in range(4)),
        Call(999, 1000),
        Call(1000, 1000),
    ]


# === SLUG: number-of-ways-to-reach-a-position-after-exactly-k-steps ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32
    random = Mulberry32(seed)

    def reachable() -> str:
        start = Between(random, 1, 1000)
        end = Between(random, 1, 1000)
        d = abs(start - end)
        return Call(start, end, d + 2 * Between(random, max(0, 1 - d), (1000 - d) // 2))

    return [
        Call(1, 2, 3),
        Call(2, 5, 10),
        Call(5, 5, 2),
        Call(1, 1000, 999),
        Call(7, 3, 6),
        Call(1000, 1, 1),
        Call(1, 1, 1),
        *(reachable() for _ in range(3)),
        Call(500, 500, 1000),
        Call(1, 1000, 1000),
        Call(400, 600, 1000),
    ]


# === SLUG: number-of-sets-of-k-non-overlapping-line-segments ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32
    random = Mulberry32(seed)

    def random_case() -> str:
        n = Between(random, 2, 1000)
        return Call(n, Between(random, 1, n - 1))

    return [
        Call(4, 2),
        Call(3, 1),
        Call(30, 7),
        Call(2, 1),
        Call(5, 4),
        Call(1000, 1),
        Call(1000, 999),
        *(random_case() for _ in range(3)),
        Call(1000, 500),
        Call(1000, 333),
    ]


# === SLUG: cf-1081-c ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Mulberry32
    random = Mulberry32(seed)

    def random_line() -> str:
        n = Between(random, 1, 2000)
        return Join((n, Between(random, 1, 2000), Between(random, 0, n - 1))) + "\n"

    return [
        "3 3 0\n",
        "3 2 1\n",
        "1 1 0\n",
        "2000 1 0\n",
        "2000 1 1\n",
        "4 3 2\n",
        *(random_line() for _ in range(3)),
        "2000 2 1999\n",
        "2000 2000 1000\n",
        "2000 2000 1999\n",
    ]
