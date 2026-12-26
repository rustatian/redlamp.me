# === SLUG: cf-1821-a ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32, RandomText, Repeat

    random = Mulberry32(seed)

    def cases(t: int, lo: int, hi: int) -> str:
        return Lines(
            [
                str(t),
                *Repeat(
                    t,
                    lambda: RandomText(random, Between(random, lo, hi), "???0123456789"),
                ),
            ]
        )

    return [
        "1\n?\n",
        "1\n0\n",
        "1\n?????\n",
        "1\n99999\n",
        "4\n0????\n00000\n0\n0?\n",
        "3\n10000\n?0000\n9\n",
        *Repeat(6, lambda: cases(Between(random, 2, 30), 1, 5)),
        cases(20_000, 5, 5),
        cases(20_000, 1, 5),
    ]


# === SLUG: cf-1743-a ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Lines, Mulberry32, Repeat, Sample

    random = Mulberry32(seed)

    def one_case(lo: int, hi: int) -> str:
        n = Between(random, lo, hi)
        digits = sorted(Sample(random, n, 0, 9))
        return f"{n}\n{Join(digits)}"

    def cases(t: int, lo: int, hi: int) -> str:
        return Lines([str(t), *Repeat(t, lambda: one_case(lo, hi))])

    return [
        "1\n1\n0\n",
        "1\n1\n9\n",
        "1\n8\n0 1 2 3 4 5 6 7\n",
        "1\n8\n2 3 4 5 6 7 8 9\n",
        "2\n2\n0 9\n7\n1 2 3 4 5 6 7\n",
        *Repeat(6, lambda: cases(Between(random, 2, 20), 1, 8)),
        cases(200, 8, 8),
        cases(200, 1, 8),
    ]


# === SLUG: cf-629-a ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32, Repeat

    random = Mulberry32(seed)

    # Build an n x n cake where each cell holds a chocolate with probability p.
    def cake(n: int, p: float) -> str:
        return Lines(
            [
                str(n),
                *Repeat(
                    n,
                    lambda: "".join(
                        Repeat(n, lambda: "C" if random() < p else ".")
                    ),
                ),
            ]
        )

    return [
        "1\n.\n",
        "1\nC\n",
        "2\nCC\nCC\n",
        "3\n...\n...\n...\n",
        "4\nCCCC\n....\n....\n....\n",
        "4\nC...\n.C..\n..C.\n...C\n",
        *Repeat(6, lambda: cake(Between(random, 2, 30), random())),
        cake(100, 1.0),
        cake(100, random()),
    ]


# === SLUG: cf-1674-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32, Repeat, Shuffle

    random = Mulberry32(seed)
    alphabet = "abcdefghijklmnopqrstuvwxyz"
    words = [a + b for a in alphabet for b in alphabet if b != a]

    def cases(items: list[str]) -> str:
        return Lines([str(len(items)), *items])

    def word() -> str:
        return words[Between(random, 0, 649)]

    return [
        "1\nab\n",
        "1\nzy\n",
        "1\naz\n",
        "1\nba\n",
        "1\nza\n",
        "2\nyz\nmn\n",
        *Repeat(6, lambda: cases(Repeat(Between(random, 2, 30), word))),
        cases(Shuffle(random, list(words))),
        cases(Repeat(650, word)),
    ]


# === SLUG: number-of-good-pairs ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, List, Mulberry32, Repeat, Span

    random = Mulberry32(seed)
    return [
        Call([1]),
        Call([100]),
        Call([7, 7]),
        Call([1, 2]),
        Call([100, 1, 100, 1, 100]),
        Call(Span(1, 100)),
        *Repeat(
            6,
            lambda: Call(
                List(random, Between(random, 2, 60), 1, Between(random, 2, 100))
            ),
        ),
        Call([100] * 100),
        Call(List(random, 100, 1, 100)),
    ]


# === SLUG: letter-case-permutation ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, RandomText, Repeat

    random = Mulberry32(seed)
    letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
    return [
        Call("a"),
        Call("Z"),
        Call("7"),
        Call("012345678901"),
        Call("aB3"),
        *Repeat(
            6,
            lambda: Call(
                RandomText(random, Between(random, 2, 9), letters + "0123456789")
            ),
        ),
        Call(RandomText(random, 12, letters)),
        Call(RandomText(random, 12, letters)),
    ]


# === SLUG: subsets ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, Repeat, Sample

    random = Mulberry32(seed)
    return [
        Call([0]),
        Call([-10]),
        Call([10]),
        Call([-10, 10]),
        Call([1, 2, 3, 4]),
        Call([5, 4, 3, 2, 1]),
        *Repeat(6, lambda: Call(Sample(random, Between(random, 2, 8), -10, 10))),
        Call(Sample(random, 10, -10, 10)),
        Call(Sample(random, 10, -10, 10)),
    ]


# === SLUG: permutations ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, Repeat, Sample

    random = Mulberry32(seed)
    return [
        Call([0]),
        Call([-10]),
        Call([10, -10]),
        Call([1, 2, 3]),
        Call([3, 2, 1]),
        *Repeat(6, lambda: Call(Sample(random, Between(random, 2, 5), -10, 10))),
        Call(Sample(random, 6, -10, 10)),
        Call(Sample(random, 6, -10, 10)),
    ]


# === SLUG: combinations ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, Repeat

    random = Mulberry32(seed)

    def random_pair() -> str:
        n = Between(random, 3, 12)
        return Call(n, Between(random, 1, n))

    # The answer for k from 6 to 15 exceeds the output limit of the judge (1,000,000 characters).
    return [
        Call(1, 1),
        Call(2, 1),
        Call(2, 2),
        Call(20, 1),
        Call(20, 20),
        Call(6, 6),
        *Repeat(6, random_pair),
        Call(20, 5),
        Call(20, 16),
    ]


# === SLUG: letter-combinations-of-a-phone-number ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, RandomText, Repeat

    random = Mulberry32(seed)
    return [
        Call("2"),
        Call("7"),
        Call("9"),
        Call("22"),
        Call("79"),
        *Repeat(
            6,
            lambda: Call(RandomText(random, Between(random, 2, 3), "23456789")),
        ),
        Call(RandomText(random, 4, "23456789")),
        Call(RandomText(random, 4, "79")),
    ]


# === SLUG: subsets-ii ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, List, Mulberry32, Repeat, Sample

    random = Mulberry32(seed)
    return [
        Call([0]),
        Call([5, 5]),
        Call([-10, -10, -10]),
        Call([1, 2, 2]),
        Call([3, 1, 2]),
        Call([2, 1, 2, 1]),
        Call([10] * 10),
        *Repeat(6, lambda: Call(List(random, Between(random, 3, 8), -3, 3))),
        Call(Sample(random, 10, -10, 10)),
        Call(List(random, 10, -10, 10)),
    ]


# === SLUG: permutations-ii ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, List, Mulberry32, Repeat, Sample

    random = Mulberry32(seed)
    tests = [
        Call([0]),
        Call([1, 1]),
        Call([2, 2, 2]),
        Call([1, 1, 2]),
        Call([-10, 10]),
        Call([-3] * 8),
        *Repeat(6, lambda: Call(List(random, Between(random, 3, 6), -2, 2))),
    ]
    # 8 different values produce 40,320 permutations, which exceeds the 1,000,000-character output limit.
    # One repeated value halves the count. 8 values in [-3, 3] always repeat a value.
    values = Sample(random, 7, -10, 10)
    return [
        *tests,
        Call([values[0], *values]),
        Call(List(random, 8, -3, 3)),
    ]


# === SLUG: combination-sum ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, Repeat, Sample

    random = Mulberry32(seed)

    # Count combinations that sum to target. The statement allows fewer than 150.
    def count(candidates: list[int], target: int) -> int:
        ways = [0] * (target + 1)
        ways[0] = 1
        for c in candidates:
            for s in range(c, target + 1):
                ways[s] += ways[s - c]
        return ways[target]

    # Pick the largest target up to top with fewer than 150 combinations.
    # Target 1 always fits because each candidate is at least 2.
    def fit(candidates: list[int], top: int) -> str:
        target = top
        while count(candidates, target) >= 150:
            target -= 1
        return Call(candidates, target)

    # Candidates 11 to 40 give 19 combinations for target 40.
    return [
        Call([2], 1),
        Call([40], 40),
        Call([2], 40),
        Call([3], 40),
        Call([39, 40], 1),
        Call([2, 3], 7),
        *Repeat(
            6,
            lambda: fit(
                Sample(random, Between(random, 2, 10), 2, 20),
                Between(random, 1, 40),
            ),
        ),
        Call(Sample(random, 30, 11, 40), 40),
        fit(Sample(random, 30, 2, 40), 40),
    ]


# === SLUG: generate-parentheses ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, Shuffle

    random = Mulberry32(seed)
    tests = [Call(1), Call(2)]
    for n in Shuffle(random, [3, 4, 5, 6, 7]):
        tests.append(Call(n))
    tests.extend([Call(Between(random, 3, 7)), Call(8), Call(8)])
    return tests


# === SLUG: cf-1097-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, List, Mulberry32, Repeat

    random = Mulberry32(seed)

    def turns(angles: list[int]) -> str:
        return Lines([str(len(angles)), *(str(a) for a in angles)])

    tests = [
        "1\n1\n",
        "1\n180\n",
        "2\n180\n180\n",
        "2\n90\n90\n",
        "4\n90\n90\n90\n90\n",
        "3\n120\n120\n120\n",
        "2\n1\n179\n",
        *Repeat(6, lambda: turns(List(random, Between(random, 2, 10), 1, 180))),
    ]
    # 15 odd angles always give an odd sum, so the answer is NO after full search.
    odd = [2 * a + 1 for a in List(random, 15, 0, 89)]
    return [*tests, turns(odd), turns(List(random, 15, 1, 180))]


# === SLUG: next-permutation ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, List, Mulberry32, Repeat

    random = Mulberry32(seed)
    tests = [
        Call([0]),
        Call([100]),
        Call([1, 2]),
        Call([2, 1]),
        Call([5, 5, 5]),
        Call([3, 2, 1]),
        Call([1, 2, 3, 4, 5]),
        Call([0, 100, 100, 0]),
        *Repeat(
            6,
            lambda: Call(
                List(random, Between(random, 3, 20), 0, Between(random, 1, 100))
            ),
        ),
        Call(List(random, 100, 0, 100)),
    ]
    descending = sorted(List(random, 100, 0, 100), reverse=True)
    return [*tests, Call(descending)]


# === SLUG: unique-paths ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, Repeat

    random = Mulberry32(seed)
    limit = 2_000_000_000

    # Compute C(m + n - 2, m - 1). The statement allows at most 2 * 10^9 paths.
    def paths(m: int, n: int) -> int:
        out = 1
        i = 1
        while i < m and out <= limit:
            out = out * (n - 1 + i) // i
            i += 1
        return out

    # Pick a random n in [1, 100] with at most 2 * 10^9 paths for m.
    def fit(m: int) -> str:
        top = 100
        while paths(m, top) > limit:
            top -= 1
        return Call(m, Between(random, 1, top))

    # C(105, 6) = 1609344100.
    return [
        Call(1, 1),
        Call(1, 100),
        Call(100, 1),
        Call(2, 2),
        Call(2, 100),
        Call(100, 2),
        Call(17, 18),
        Call(18, 17),
        *Repeat(6, lambda: fit(Between(random, 1, 100))),
        Call(100, 7),
        Call(7, 100),
    ]


# === SLUG: permutation-sequence ===
def generate_hidden(seed: int) -> list[str]:
    import math
    from gen import Between, Call, Mulberry32, Repeat

    random = Mulberry32(seed)

    def pick(n: int) -> str:
        return Call(n, Between(random, 1, math.factorial(n)))

    return [
        Call(1, 1),
        Call(2, 1),
        Call(2, 2),
        Call(3, 6),
        Call(4, 24),
        Call(9, 1),
        Call(9, 362_880),
        *Repeat(6, lambda: pick(Between(random, 3, 8))),
        pick(9),
        pick(9),
    ]


# === SLUG: n-queens ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Mulberry32, Shuffle

    random = Mulberry32(seed)
    tests = [Call(1), Call(2), Call(3)]
    for n in Shuffle(random, [4, 5, 6, 7, 8]):
        tests.append(Call(n))
    tests.extend([Call(9), Call(9)])
    return tests
