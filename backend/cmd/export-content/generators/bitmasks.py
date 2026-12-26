# === SLUG: number-of-even-and-odd-bits ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32

    random = Mulberry32(seed)
    edges = [1, 2, 3, 16, 341, 512, 682, 1000]
    tests = [Call(value) for value in edges]
    for _ in range(5):
        tests.append(Call(Between(random, 1, 1000)))
    return tests


# === SLUG: cf-61-a ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Mulberry32, RandomText

    random = Mulberry32(seed)
    zeros = "0" * 100
    ones = "1" * 100
    inputs = [
        "0\n0\n",
        "0\n1\n",
        "1\n0\n",
        "1\n1\n",
        "00001\n00000\n",
        f"{ones}\n{ones}\n",
        f"{zeros}\n{ones}\n",
    ]
    for n in (2, 7, 31, 65, 99, 100):
        inputs.append(f"{RandomText(random, n, '01')}\n{RandomText(random, n, '01')}\n")
    return inputs


# === SLUG: number-complement ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32

    random = Mulberry32(seed)
    max_int32 = 2_147_483_647
    edges = [1, 2, 3, 8, 15, 42, 1 << 30, max_int32]
    tests = [Call(value) for value in edges]
    for _ in range(5):
        tests.append(Call(Between(random, 1, max_int32)))
    return tests


# === SLUG: number-of-1-bits ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32

    random = Mulberry32(seed)
    max_int32 = 2_147_483_647
    edges = [1, 3, 16, 31, 0x55555555, 1 << 30, max_int32]
    tests = [Call(value) for value in edges]
    for _ in range(5):
        tests.append(Call(Between(random, 1, max_int32)))
    return tests


# === SLUG: power-of-two ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32

    random = Mulberry32(seed)
    min_int32 = -2_147_483_648
    max_int32 = 2_147_483_647
    edges = [
        min_int32,
        -8,
        -1,
        0,
        1,
        2,
        3,
        1 << 15,
        1 << 30,
        (1 << 30) + 1,
        max_int32,
    ]
    tests = [Call(value) for value in edges]
    for _ in range(5):
        tests.append(Call(Between(random, min_int32, max_int32)))
    return tests


# === SLUG: minimum-bit-flips-to-convert-number ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32

    random = Mulberry32(seed)
    inputs = Calls(
        [
            [0, 0],
            [0, 1],
            [1, 0],
            [1, 2],
            [42, 42],
            [(1 << 29) - 1, 1 << 29],
            [1_000_000_000, 0],
        ]
    )
    for _ in range(5):
        inputs.append(
            Call(
                Between(random, 0, 1_000_000_000),
                Between(random, 0, 1_000_000_000),
            )
        )
    return inputs


# === SLUG: single-number ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Distinct, Mulberry32, Permutation

    random = Mulberry32(seed)
    inputs = [
        Call([0]),
        Call([-30_000]),
        Call([1, 0, 1]),
        Call([0, -1, 0]),
        Call([30_000, -30_000, -30_000]),
    ]
    for pairs in (2, 3, 7, 20, 200, 14_999):
        values = Distinct(random, pairs + 1, -30_000, 30_000)
        # Position 1 selects the single value. Positions 2 and 3 select the first pair, and so on.
        nums = [values[position // 2] for position in Permutation(random, 2 * pairs + 1)]
        inputs.append(Call(nums))
    return inputs


# === SLUG: count-the-number-of-consistent-strings ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, From, Mulberry32, RandomText

    random = Mulberry32(seed)
    alphabet = "abcdefghijklmnopqrstuvwxyz"
    inputs = Calls(
        [
            ["z", ["z"]],
            ["a", ["b"]],
            ["za", ["az", "za", "zzz", "zazb"]],
            ["a", ["a", "a", "aaaaaaaaaa"]],
            [alphabet, ["z", "az", "redlamp"]],
        ]
    )
    for n in (2, 5, 10, 30, 100, 10_000):
        allowed = alphabet[: Between(random, 1, 25)]
        words = From(
            n,
            lambda i, allow=allowed: RandomText(random, 10, allow)
            if i % 2 == 0
            else RandomText(random, Between(random, 1, 10), alphabet),
        )
        inputs.append(Call(allowed, words))
    return inputs


# === SLUG: cf-1494-a ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Mulberry32, RandomText, Tests

    random = Mulberry32(seed)
    inputs = [
        "1\nAA\n",
        "1\nAB\n",
        "2\nAABC\nABCC\n",
        "1\nABBA\n",
        "1\nABBBAC\n",
        "1\n" + ("CA" * 25) + "\n",
    ]
    for n in (1, 2, 5, 12, 1000):
        inputs.append(
            Tests(
                From(
                    n,
                    lambda _: RandomText(random, 2 * Between(random, 1, 25), "ABC")
                    + "\n",
                )
            )
        )
    return inputs


# === SLUG: count-number-of-maximum-bitwise-or-subsets ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32

    random = Mulberry32(seed)
    inputs = [
        Call([1]),
        Call([100_000]),
        Call([1, 1]),
        Call([2, 1, 2]),
        Call([1, 2, 4, 8]),
        Call([7] * 16),
        Call([1 << i for i in range(16)]),
    ]
    for n in (2, 5, 8, 12, 16):
        inputs.append(Call(List(random, n, 1, 100_000)))
    return inputs


# === SLUG: split-array-with-same-average ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "[[0]]",
        "[[5,5]]",
        "[[1,3]]",
        "[[0,0,0,0]]",
        "[[1,2,3,4]]",
        "[[6,8,18,3,1]]",
    ]
    for n in (6, 12, 18, 22, 26):
        out.append(Call(List(random, n, 0, 10_000)))
    # Build a guaranteed solvable 26-element case from two identical halves.
    half = List(random, 13, 1, 500)
    out.append(Call(half + half))
    return out


# === SLUG: cf-1006-f ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "1 1 5\n5\n",
        "1 1 5\n4\n",
        "1 4 7\n1 2 4 0\n",
        "4 1 3\n1\n2\n0\n0\n",
        "2 2 1000000000000000000\n1000000000000000000 0\n0 0\n",
    ]
    for n, m, lim in (
        (3, 3, 15),
        (4, 5, 31),
        (6, 6, 7),
        (8, 8, 3),
        (10, 10, 15),
        (12, 12, 3),
    ):
        rows = [f"{n} {m} {Between(random, 0, lim)}"]
        for _ in range(n):
            rows.append(Join(List(random, m, 0, lim)))
        out.append("\n".join(rows) + "\n")
    return out


# === SLUG: maximum-xor-of-subsequences ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "[[0,0]]",
        "[[0,1000000000]]",
        "[[1,2,4,8,16]]",
        "[[7,7,7,7]]",
        "[[5,2,3]]",
    ]
    for n in (5, 25, 200, 1500, 8000, 20_000):
        out.append(Call(List(random, n, 0, 1_000_000_000)))
    return out


# === SLUG: cf-1101-g ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Join, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "1\n0\n",
        "1\n1000000000\n",
        "2\n5 5\n",
        "4\n1 2 4 8\n",
        "5\n0 0 0 0 0\n",
    ]
    for n, lim in (
        (10, 15),
        (50, 63),
        (400, 1023),
        (2000, 1_000_000),
        (10_000, 1_000_000_000),
        (25_000, 1_000_000_000),
    ):
        out.append(f"{n}\n{Join(List(random, n, 0, lim))}\n")
    return out
