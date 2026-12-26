# === SLUG: time-needed-to-buy-tickets ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 0],
        [[100], 0],
        [[1, 100], 0],
        [[100, 1], 1],
        [[2, 3, 2], 2],
        [[5, 1, 1, 1], 0],
        [[1] * 100, 99],
        [[100] * 100, 0],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([List(random, n, 1, Between(random, 1, 100)), Between(random, 0, n - 1)])
    cases.extend([
        [List(random, 100, 1, 100), Between(random, 0, 99)],
        [[100] * 100, 99],
    ])
    return Calls(cases)


# === SLUG: number-of-students-unable-to-eat-lunch ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[0], [0]],
        [[0], [1]],
        [[1], [1]],
        [[1], [0]],
        [[0, 1], [1, 0]],
        [[1, 1, 0, 0], [0, 1, 0, 1]],
        [[1, 0, 0, 0], [0, 0, 1, 1]],
        [[1, 1, 1, 0, 0, 1], [1, 0, 0, 0, 1, 1]],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([List(random, n, 0, 1), List(random, n, 0, 1)])
    cases.extend([
        [List(random, 100, 0, 1), List(random, 100, 0, 1)],
        [[1] * 100, [0] * 100],
    ])
    return Calls(cases)


# === SLUG: cf-1579-e1 ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Mulberry32, Permutation, Tests

    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    # Use n = 150_000 so output stays within the judge route size limit.
    # In the decreasing permutation each number moves to the front, causing about 1.1 * 10^10 shifts for list.insert(0, x).
    out = [
        "1\n1\n1\n",
        "1\n2\n1 2\n",
        "1\n2\n2 1\n",
        "1\n5\n1 2 3 4 5\n",
        "1\n5\n5 4 3 2 1\n",
        "3\n4\n3 1 2 4\n1\n1\n6\n4 6 2 5 1 3\n",
    ]
    for _ in range(4):
        count = Between(random, 1, 5)
        out.append(Tests([block(Permutation(random, Between(random, 1, 30))) for _ in range(count)]))
    out.extend([
        Tests([block(Permutation(random, 200)) for _ in range(1000)]),
        Tests([block(Permutation(random, 150_000))]),
        Tests([block([150_000 - i for i in range(150_000)])]),
    ])
    return out


# === SLUG: find-the-winner-of-the-circular-game ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [1, 1],
        [2, 1],
        [2, 2],
        [5, 2],
        [6, 5],
        [500, 1],
        [500, 500],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([n, Between(random, 1, n)])
    cases.extend([
        [500, Between(random, 2, 499)],
        [500, 499],
    ])
    return Calls(cases)


# === SLUG: reveal-cards-in-increasing-order ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, Mulberry32, Permutation

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1]],
        [[1_000_000]],
        [[1, 1_000_000]],
        [[1_000_000, 1]],
        [[1, 2, 3, 4]],
        [[17, 13, 11, 2, 3, 5, 7]],
    ]
    for _ in range(4):
        cases.append([Distinct(random, Between(random, 2, 60), 1, Between(random, 60, 1_000_000))])
    cases.extend([
        [Distinct(random, 1000, 1, 1_000_000)],
        [Permutation(random, 1000)],
    ])
    return Calls(cases)


# === SLUG: last-stone-weight ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1]],
        [[1000]],
        [[1, 1]],
        [[1000, 1]],
        [[2, 2, 2]],
        [[5, 3, 2]],
        [[1000] * 30],
        [[i + 1 for i in range(30)]],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 2, 20), 1, Between(random, 2, 1000))])
    cases.extend([
        [List(random, 30, 1, 1000)],
        [List(random, 30, 990, 1000)],
    ])
    return Calls(cases)


# === SLUG: final-array-state-after-k-multiplication-operations-i ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1, 1],
        [[100], 10, 5],
        [[1, 1], 10, 2],
        [[7, 7, 7], 2, 3],
        [[2, 1, 3], 10, 1],
        [[100, 1], 10, 5],
        [[1] * 100, 10, 5],
    ]
    for _ in range(4):
        cases.append([
            List(random, Between(random, 2, 60), 1, Between(random, 2, 100)),
            Between(random, 1, 10),
            Between(random, 1, 5),
        ])
    cases.extend([
        [List(random, 100, 1, 100), 10, Between(random, 2, 5)],
        [[100] * 100, 10, 5],
    ])
    return Calls(cases)


# === SLUG: cf-1800-c2 ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    # Generate a hero card with probability 0.5 or a bonus card up to hi.
    def deck(n: int, hi: int) -> list[int]:
        return [0 if random() < 0.5 else Between(random, 1, hi) for _ in range(n)]

    out = [
        "1\n1\n0\n",
        "1\n1\n1000000000\n",
        "1\n2\n0 5\n",
        "1\n2\n5 0\n",
        "1\n5\n0 0 0 0 0\n",
        "1\n6\n1000000000 1000000000 1000000000 0 0 0\n",
    ]
    for _ in range(4):
        count = Between(random, 1, 5)
        out.append(Tests([block(deck(Between(random, 1, 30), Between(random, 1, 1_000_000_000))) for _ in range(count)]))
    out.extend([
        Tests([block(deck(20, 1_000_000_000)) for _ in range(10_000)]),
        Tests([block(deck(200_000, 1_000_000_000))]),
        Tests([block(List(random, 100_000, 1, 1_000_000_000) + [0] * 100_000)]),
    ])
    return out


# === SLUG: kth-largest-element-in-an-array ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1],
        [[-10_000], 1],
        [[10_000, -10_000], 1],
        [[10_000, -10_000], 2],
        [[5, 5, 5], 2],
        [[1, 2, 3, 4, 5], 5],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([List(random, n, -Between(random, 0, 20), Between(random, 0, 20)), Between(random, 1, n)])
    cases.extend([
        [List(random, 100_000, -10_000, 10_000), Between(random, 1, 100_000)],
        [List(random, 100_000, -3, 3), Between(random, 1, 100_000)],
    ])
    return Calls(cases)


# === SLUG: top-k-frequent-words ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, RandomText

    random = Mulberry32(seed)

    def word() -> str:
        return RandomText(random, Between(random, 1, 10), "abcdefghijklmnopqrstuvwxyz")

    def words(n: int, size: int) -> list[object]:
        vocabulary = [word() for _ in range(size)]
        picked = [vocabulary[Between(random, 0, size - 1)] for _ in range(n)]
        return [picked, Between(random, 1, len(set(picked)))]

    cases: list[list[object]] = [
        [["a"], 1],
        [["abcdefghij"], 1],
        [["b", "a"], 2],
        [["a", "aa", "a", "aa", "b"], 2],
        [["z", "y", "x", "y"], 3],
        [["word"] * 500, 1],
    ]
    for _ in range(4):
        cases.append(words(Between(random, 2, 60), Between(random, 1, 15)))
    cases.extend([
        words(500, 50),
        words(500, 500),
    ])
    return Calls(cases)


# === SLUG: sliding-window-maximum ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1],
        [[-10_000], 1],
        [[10_000, -10_000], 1],
        [[10_000, -10_000], 2],
        [[5, 5, 5, 5], 2],
        [[1, 2, 3, 4, 5], 3],
        [[5, 4, 3, 2, 1], 3],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([List(random, n, -Between(random, 0, 20), Between(random, 0, 20)), Between(random, 1, n)])
    cases.extend([
        [sorted(List(random, 100_000, -10_000, 10_000), reverse=True), 50_000],
        [List(random, 100_000, -10_000, 10_000), Between(random, 1, 100_000)],
    ])
    return Calls(cases)


# === SLUG: longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 0],
        [[1_000_000_000], 1_000_000_000],
        [[1, 1_000_000_000], 999_999_999],
        [[1, 1_000_000_000], 999_999_998],
        [[7, 7, 7, 7], 0],
        [[1, 2, 1, 2], 0],
        [[5, 1, 5, 1], 4],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 2, 60), 1, Between(random, 2, 30)), Between(random, 0, 10)])
    cases.extend([
        [List(random, 100_000, 1, 1_000_000_000), Between(random, 0, 1_000_000_000)],
        [List(random, 100_000, 1, 10), 9],
    ])
    return Calls(cases)


# === SLUG: continuous-subarrays ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1]],
        [[1_000_000_000]],
        [[1, 3]],
        [[1, 4]],
        [[2, 2, 2, 2]],
        [[1, 1_000_000_000, 1]],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 2, 60), 1, Between(random, 3, 8))])
    cases.extend([
        [List(random, 100_000, 1, 1_000_000_000)],
        [List(random, 100_000, 999_999_998, 1_000_000_000)],
    ])
    return Calls(cases)


# === SLUG: maximum-number-of-robots-within-budget ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], [1], 1],
        [[1], [1], 2],
        [[100_000], [100_000], 1_000_000_000_000_000],
        [[3, 1], [1, 1], 4],
        [[1, 1, 1, 1], [1, 1, 1, 1], 17],
        [[10, 1, 1, 1], [1, 1, 1, 1], 13],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([
            List(random, n, 1, 100_000),
            List(random, n, 1, 100_000),
            Between(random, 1, 100_000 + n * n * 100_000),
        ])
    cases.extend([
        [
            List(random, 50_000, 1, 100_000),
            List(random, 50_000, 1, 100_000),
            Between(random, 1_000_000_000, 1_000_000_000_000),
        ],
        [[100_000] * 50_000, [100_000] * 50_000, 1_000_000_000_000_000],
    ])
    return Calls(cases)


# === SLUG: kth-smallest-element-in-a-sorted-matrix ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    # Return an n by n matrix with non-decreasing rows and columns.
    def sorted_matrix(n: int, start: int, step: int) -> list[list[int]]:
        m = [[0] * n for _ in range(n)]
        for i in range(n):
            for j in range(n):
                up = m[i - 1][j] if i > 0 else start
                left = m[i][j - 1] if j > 0 else start
                m[i][j] = max(up, left) + Between(random, 0, step)
        return m

    cases: list[list[object]] = [
        [[[-5]], 1],
        [[[1_000_000_000]], 1],
        [[[-1_000_000_000]], 1],
        [[[1, 1], [1, 1]], 3],
        [[[1, 2], [3, 4]], 4],
        [[[-1_000_000_000, 1_000_000_000], [1_000_000_000, 1_000_000_000]], 1],
    ]
    for _ in range(4):
        n = Between(random, 2, 40)
        cases.append([
            sorted_matrix(n, Between(random, -50, 50), Between(random, 0, 3)),
            Between(random, 1, n * n),
        ])
    cases.extend([
        [sorted_matrix(300, -1_000_000_000, 3_338_898), Between(random, 1, 90_000)],
        [sorted_matrix(300, 0, 1), 45_000],
    ])
    return Calls(cases)


# === SLUG: maximum-subsequence-score ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[0], [0], 1],
        [[100_000], [100_000], 1],
        [[1, 2], [2, 1], 2],
        [[0, 0, 0], [1, 2, 3], 2],
        [[3, 3, 3], [3, 3, 3], 3],
        [[9, 1, 1], [1, 9, 9], 2],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        hi = Between(random, 1, 100_000)
        cases.append([List(random, n, 0, hi), List(random, n, 0, hi), Between(random, 1, n)])
    cases.extend([
        [List(random, 100_000, 0, 100_000), List(random, 100_000, 0, 100_000), 50_000],
        [List(random, 100_000, 0, 100_000), List(random, 100_000, 1, 10), 70_000],
    ])
    return Calls(cases)


# === SLUG: cf-1526-c2 ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    out = [
        "1\n0\n",
        "1\n-1000000000\n",
        "1\n1000000000\n",
        "2\n-1 1\n",
        "2\n1 -1\n",
        "5\n-1 -2 -3 -4 -5\n",
        "3\n1000000000 -1000000000 -1000000000\n",
    ]
    for _ in range(4):
        out.append(block(List(random, Between(random, 2, 60), -20, 20)))
    # Repeating 2, -2, -2 drops one potion in each three so scanning for the worst potion reads about 4 * 10^9 values.
    out.extend([
        block(List(random, 200_000, -1_000_000_000, 1_000_000_000)),
        block([2 if i % 3 == 0 else -2 for i in range(200_000)]),
    ])
    return out


# === SLUG: single-threaded-cpu ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def cpu_tasks(n: int, last: int, longest: int) -> list[list[int]]:
        return [[Between(random, 1, last), Between(random, 1, longest)] for _ in range(n)]

    cases: list[list[object]] = [
        [[[1, 1]]],
        [[[1_000_000_000, 1_000_000_000]]],
        [[[1, 5], [1, 5], [1, 5]]],
        [[[5, 1], [1, 10]]],
        [[[1, 1], [1_000_000_000, 1]]],
        [[[2, 3], [1, 3], [2, 1]]],
    ]
    for _ in range(2):
        cases.append([cpu_tasks(Between(random, 2, 60), 30, 10)])
    for _ in range(2):
        cases.append([cpu_tasks(Between(random, 2, 60), 1000, 20)])
    cases.extend([
        [cpu_tasks(100_000, 1, 10)],
        [cpu_tasks(100_000, 1_000_000_000, 10_000)],
    ])
    return Calls(cases)


# === SLUG: total-cost-to-hire-k-workers ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1, 1],
        [[100_000], 1, 1],
        [[1, 2], 2, 1],
        [[2, 1], 1, 1],
        [[3, 2, 7, 7, 1, 2], 2, 2],
        [[1, 1, 1, 1], 4, 4],
        [[5, 4, 3, 2, 1], 5, 1],
        [[1, 2], 2, 2],
        [[3, 1, 2, 3], 2, 1],
        [[2, 2, 1, 3, 3, 2], 2, 2],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([List(random, n, 1, 20), Between(random, 1, n), Between(random, 1, n)])
    cases.extend([
        [List(random, 100_000, 1, 100_000), 100_000, 25_000],
        [List(random, 100_000, 1, 10), 50_000, 50_000],
    ])
    return Calls(cases)


# === SLUG: cf-1744-c ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, Tests

    random = Mulberry32(seed)

    def traffic_light(c: str, s: str) -> str:
        return f"{len(s)} {c}\n{s}\n"

    def random_light(n: int) -> str:
        s = ["ryg"[Between(random, 0, 2)] for _ in range(n)]
        s[Between(random, 0, n - 1)] = "g"
        return traffic_light(s[Between(random, 0, n - 1)], "".join(s))

    # Generate colors r and y with g at about 1 percent of positions.
    rare = "".join("g" if random() < 0.01 else "ry"[Between(random, 0, 1)] for _ in range(200_000))
    out = [
        "1\n1 g\ng\n",
        "1\n2 r\ngr\n",
        "1\n3 y\nygy\n",
        "1\n5 r\ngrrrr\n",
    ]
    for _ in range(4):
        out.append(Tests([random_light(Between(random, 1, 30)) for _ in range(100)]))
    # Walking from each r to the next g takes about 2 * 10^10 steps for one g and n = 200_000.
    out.extend([
        Tests([traffic_light("r", "g" + "r" * (200_000 - 1))]),
        Tests([traffic_light("y", rare)]),
        Tests([random_light(20) for _ in range(10_000)]),
        Tests([traffic_light("r", "r" * (200_000 - 1) + "g")]),
    ])
    return out


# === SLUG: maximum-sum-circular-subarray ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    # Place 1000 values of -30_000 in the middle so the best subarray wraps around the end.
    wrap = List(random, 30_000, 1, 100)
    for i in range(14_500, 15_500):
        wrap[i] = -30_000
    cases: list[list[object]] = [
        [[1]],
        [[-1]],
        [[0, 0, 0]],
        [[30_000, 30_000, 30_000]],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 100, 3000), -100, 100)])
    alt = (30_000, -29_999)
    cases.extend([
        [List(random, 30_000, -30_000, 30_000)],
        [[-30_000] * 30_000],
        [wrap],
        [[alt[i % 2] for i in range(30_000)]],
    ])
    return Calls(cases)


# === SLUG: jump-game-vi ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[5], 1],
        [[1, 2], 1],
        [[-1, -2], 1],
        [[1, -1, 1], 5],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 100, 3000), -100, 100), Between(random, 1, 50)])
    cases.extend([
        [List(random, 100_000, -10_000, 10_000), 50_000],
        [List(random, 100_000, -10_000, 10_000), 100_000],
        [[-10_000] * 100_000, 3],
        [List(random, 100_000, -10_000, 10_000), 1],
    ])
    return Calls(cases)


# === SLUG: cf-1941-e ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    def bridges(k: int, d: int, rows: list[list[int]]) -> str:
        header = f"{len(rows)} {len(rows[0])} {k} {d}\n"
        return header + "".join(Join(row) + "\n" for row in rows)

    def river(n: int, m: int, deep: int) -> list[list[int]]:
        rows: list[list[int]] = []
        for _ in range(n):
            row = List(random, m, 0, deep)
            row[0] = 0
            row[m - 1] = 0
            rows.append(row)
        return rows

    out = [
        "1\n1 3 1 1\n0 0 0\n",
        "1\n1 3 1 3\n0 7 0\n",
        "1\n2 4 2 1\n0 1 1 0\n0 1 1 0\n",
        "1\n3 5 1 5\n0 9 9 9 0\n0 8 8 8 0\n0 7 7 7 0\n",
    ]
    for _ in range(4):
        blocks: list[str] = []
        for _ in range(20):
            n = Between(random, 1, 5)
            m = Between(random, 3, 50)
            blocks.append(bridges(Between(random, 1, n), Between(random, 1, m), river(n, m, 20)))
        out.append(Tests(blocks))
    # Taking the minimum of the last d + 1 dp values takes about 1.5 * 10^10 reads for m = 200_000 and d = 100_000.
    out.extend([
        Tests([bridges(1, 100_000, river(1, 200_000, 1_000_000))]),
        Tests([bridges(50, 1000, river(100, 2000, 1_000_000))]),
        Tests([bridges(1, 2, river(2, 100_000, 1_000_000))]),
        Tests([bridges(1, Between(random, 1, 100), river(2, 100, 1_000_000)) for _ in range(1000)]),
    ])
    return out


# === SLUG: shortest-subarray-with-sum-at-least-k ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 2],
        [[5], 5],
        [[-5], 1],
        [[1, 1, 1, 1, 1, 1000], 1000],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 100, 3000), -100, 100), Between(random, 1, 500)])
    cases.extend([
        [List(random, 100_000, -100_000, 100_000), 1_000_000],
        [List(random, 100_000, -100_000, 100_000), 1_000_000_000],
        [List(random, 100_000, -10, 100), 3_000_000],
        [[100_000] * 100_000, 1_000_000_000],
    ])
    return Calls(cases)
