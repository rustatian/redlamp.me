# === SLUG: cf-1690-d ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, Tests

    random = Mulberry32(seed)

    def stripe(n: int, k: int, white_prob: float) -> str:
        cells = "".join("W" if random() < white_prob else "B" for _ in range(n))
        return f"{n} {k}\n{cells}\n"

    # All cells are W except one B.
    white = ["W"] * 200_000
    white[Between(random, 0, 200_000 - 1)] = "B"
    out = [
        "1\n1 1\nW\n",
        "1\n1 1\nB\n",
        "1\n10 5\nBBBBBBBBBB\n",
        "1\n8 8\nWWWWWWWW\n",
    ]
    probs = (0.2, 0.5, 0.8)
    for _ in range(5):
        count = Between(random, 50, 200)
        blocks: list[str] = []
        for _ in range(count):
            n = Between(random, 1, 60)
            blocks.append(stripe(n, Between(random, 1, n), probs[Between(random, 0, 2)]))
        out.append(Tests(blocks))
    # Counting each window from scratch for n = 200_000 and k = 100_000 reads about 10^10 cells.
    out.extend([
        Tests([stripe(20, Between(random, 1, 20), 0.5) for _ in range(10_000)]),
        Tests([stripe(200_000, 100_000, 0.5)]),
        Tests([stripe(200_000, 200_000 - 1, 0.5)]),
        Tests([f"200000 1\n{''.join(white)}\n"]),
    ])
    return out


# === SLUG: contains-duplicate-ii ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, List, Mulberry32

    random = Mulberry32(seed)

    # Return 100_000 values with one equal pair at distance gap.
    def pair(gap: int) -> list[int]:
        a = Distinct(random, 100_000, -1_000_000_000, 1_000_000_000)
        i = Between(random, 0, len(a) - 1 - gap)
        a[i + gap] = a[i]
        return a

    cases: list[list[object]] = [
        [[5], 0],
        [[5], 100_000],
        [[7, 7], 1],
        [[5, 6, 5], 1],
    ]
    bounds = (5, 50)
    for i in range(4):
        hi = bounds[i % 2]
        cases.append([List(random, Between(random, 100, 1000), -hi, hi), Between(random, 0, 20)])
    cases.extend([
        [Distinct(random, 100_000, -1_000_000_000, 1_000_000_000), 100_000],
        [pair(50_000), 50_000],
        [pair(50_001), 50_000],
        [List(random, 100_000, 1, 1000), 0],
    ])
    return Calls(cases)


# === SLUG: find-all-anagrams-in-a-string ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, RandomText

    random = Mulberry32(seed)
    s = RandomText(random, 30_000, "abcdefghijklmnopqrstuvwxyz")
    at = Between(random, 0, 30_000 - 300)
    cases: list[list[object]] = [
        ["a", "a"],
        ["a", "b"],
        ["ab", "abc"],
        ["ba", "ab"],
    ]
    alphabets = ("ab", "abc")
    for i in range(4):
        alphabet = alphabets[i % 2]
        cases.append([
            RandomText(random, Between(random, 100, 2000), alphabet),
            RandomText(random, Between(random, 1, 10), alphabet),
        ])
    cases.extend([
        [RandomText(random, 30_000, "ab"), RandomText(random, 15_000, "ab")],
        [s, s[at : at + 300]],
        ["a" * 30_000, "a" * 15_000],
    ])
    return Calls(cases)


# === SLUG: maximum-sum-of-distinct-subarrays-with-length-k ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32, Permutation

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1],
        [[2, 2], 1],
        [[1, 1], 2],
        [[100_000, 99_999, 100_000], 2],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 50, 2000), 1, 20), Between(random, 1, 8)])
    cases.extend([
        [List(random, 100_000, 1, 100_000), 300],
        [Permutation(random, 100_000), 50_000],
        [List(random, 100_000, 1, 1000), 2000],
        [List(random, 100_000, 1, 100_000), 100_000],
    ])
    return Calls(cases)


# === SLUG: cf-961-b ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)

    def bits(n: int, one: float) -> list[int]:
        return [1 if random() < one else 0 for _ in range(n)]

    def lecture(k: int, a: list[int], t: list[int]) -> str:
        return f"{len(a)} {k}\n{Join(a)}\n{Join(t)}\n"

    # Set t = 1 everywhere except one block of 30_000 sleep minutes.
    sleep_block = [1] * 100_000
    at = Between(random, 0, 100_000 - 30_000)
    for i in range(at, at + 30_000):
        sleep_block[i] = 0
    out = [
        "1 1\n1\n1\n",
        "1 1\n7\n0\n",
        lecture(5, List(random, 5, 1, 10_000), [0] * 5),
        lecture(1, List(random, 5, 1, 10_000), [1] * 5),
    ]
    for _ in range(4):
        n = Between(random, 50, 2000)
        out.append(lecture(Between(random, 1, n), List(random, n, 1, 10_000), bits(n, 0.5)))
    # Recomputing each window of 50_000 minutes takes 2.5 * 10^9 additions.
    out.extend([
        lecture(50_000, List(random, 100_000, 1, 10_000), bits(100_000, 0.5)),
        lecture(1, List(random, 100_000, 1, 10_000), bits(100_000, 0.5)),
        lecture(100_000, List(random, 100_000, 1, 10_000), bits(100_000, 0.5)),
        lecture(30_000, List(random, 100_000, 1, 10_000), sleep_block),
    ])
    return out


# === SLUG: max-consecutive-ones ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def bits(n: int, one: float) -> list[int]:
        return [1 if random() < one else 0 for _ in range(n)]

    ones = [1] * 100_000
    middle = ones.copy()
    middle[50_000] = 0
    cases: list[list[object]] = [
        [[0]],
        [[1]],
        [[0, 0, 0]],
        [[1] * 10],
    ]
    probs = (0.3, 0.7, 0.95)
    for i in range(4):
        cases.append([bits(Between(random, 100, 5000), probs[i % 3])])
    cases.extend([
        [ones],
        [bits(100_000, 0.5)],
        [middle],
        [[1 - i % 2 for i in range(100_000)]],
    ])
    return Calls(cases)


# === SLUG: max-consecutive-ones-iii ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def bits(n: int, one: float) -> list[int]:
        return [1 if random() < one else 0 for _ in range(n)]

    cases: list[list[object]] = [
        [[0], 0],
        [[0], 1],
        [[1], 0],
        [[0, 0, 0, 0], 0],
    ]
    for _ in range(5):
        n = Between(random, 100, 5000)
        cases.append([bits(n, random()), Between(random, 0, n // 10)])
    cases.extend([
        [bits(100_000, 0.5), 1000],
        [[0] * 100_000, 50_000],
        [bits(100_000, 0.5), 0],
        [bits(100_000, 0.9), 100_000],
    ])
    return Calls(cases)


# === SLUG: fruit-into-baskets ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[0]],
        [[0, 1]],
        [[0, 1, 2]],
        [[1, 1, 1]],
    ]
    max_types = (2, 3, 5)
    for _ in range(4):
        cases.append([List(random, Between(random, 100, 5000), 0, max_types[Between(random, 0, 2)])])
    cases.extend([
        [List(random, 100_000, 0, 1)],
        [List(random, 100_000, 0, 2)],
        [List(random, 100_000, 0, 100_000 - 1)],
        [[(i // 50_000) * 2 + i % 2 for i in range(100_000)]],
    ])
    return Calls(cases)


# === SLUG: cf-1692-e ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Mulberry32, Tests

    random = Mulberry32(seed)

    def bits(n: int, one: float) -> list[int]:
        return [1 if random() < one else 0 for _ in range(n)]

    def binary_deque(s: int, a: list[int]) -> str:
        return f"{len(a)} {s}\n{Join(a)}\n"

    # Draw s from 1 to the count of ones plus 1 so only the top value gives -1.
    def test(n: int, one: float) -> str:
        a = bits(n, one)
        return binary_deque(Between(random, 1, a.count(1) + 1), a)

    half = bits(200_000, 0.5)
    # Place ones only in the first and last 1000 positions so the solution removes from both ends.
    ends = [0] * 200_000
    for i in range(1000):
        ends[i] = 1
        ends[200_000 - 1 - i] = 1
    out = [
        "1\n1 1\n0\n",
        "1\n1 1\n1\n",
        "1\n3 3\n1 1 1\n",
        "1\n4 2\n1 1 1 1\n",
    ]
    for _ in range(4):
        out.append(Tests([test(Between(random, 1, 40), random()) for _ in range(100)]))
    # Checking all pairs of removal counts from both ends takes about 2 * 10^10 pairs.
    out.extend([
        Tests([binary_deque(half.count(1) // 2, half)]),
        Tests([binary_deque(1, [1] * 200_000)]),
        Tests([test(20, 0.5) for _ in range(10_000)]),
        Tests([binary_deque(1000, ends)]),
    ])
    return out


# === SLUG: minimum-window-substring ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Permutation, RandomText

    random = Mulberry32(seed)

    def shortest_window_count(s: str, t: str) -> int:
        need = [0] * 128
        for ch in t:
            need[ord(ch)] += 1
        missing = len(t)
        left = 0
        start = 0
        length = 0
        count = 0
        for right, ch in enumerate(s):
            code = ord(ch)
            if need[code] > 0:
                missing -= 1
            need[code] -= 1
            while missing == 0:
                size = right - left + 1
                if length == 0 or size < length:
                    start, length, count = left, size, 1
                elif size == length and s[left : right + 1] != s[start : start + length]:
                    count += 1
                lcode = ord(s[left])
                need[lcode] += 1
                if need[lcode] > 0:
                    missing += 1
                left += 1
        return count

    # Repeat draws until the shortest valid window text is unique.
    def medium() -> list[object]:
        while True:
            alphabet = "abcdef"[: Between(random, 3, 6)]
            chars = list(RandomText(random, Between(random, 50, 2000), alphabet))
            chars[Between(random, 0, len(chars) - 1)] = "Z"
            s = "".join(chars)
            t = "Z" + RandomText(random, Between(random, 0, 4), alphabet)
            if shortest_window_count(s, t) == 1:
                return [s, t]

    # Place A, B, and C once each in a block of 10 letters.
    abc = list(RandomText(random, 100_000, "abcdefghijklmnopqrstuvwxyz"))
    at = Between(random, 0, 100_000 - 10)
    for i, place in enumerate(Permutation(random, 10)[:3]):
        abc[at + place - 1] = "ABC"[i]
    # Place two z letters once in a string of letters a through y.
    zz = list(RandomText(random, 100_000, "abcdefghijklmnopqrstuvwxy"))
    at = Between(random, 0, 100_000 - 2)
    zz[at] = "z"
    zz[at + 1] = "z"
    all_chars = RandomText(random, 100_000, "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz")
    shuffled = "".join(all_chars[j - 1] for j in Permutation(random, 100_000))
    cases: list[list[object]] = [
        ["a", "b"],
        ["ab", "ba"],
        ["aa", "aa"],
        ["ABC", "abc"],
    ]
    for _ in range(4):
        cases.append(medium())
    cases.extend([
        ["".join(abc), "CAB"],
        ["a" * 50_000 + "b" + "c" * (50_000 - 1), "aab"],
        [all_chars, shuffled],
        ["".join(zz), "zz"],
    ])
    return Calls(cases)


# === SLUG: cf-1840-c ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    def ski_resort(k: int, q: int, a: list[int]) -> str:
        return f"{len(a)} {k} {q}\n{Join(a)}\n"

    def small(n: int) -> str:
        return ski_resort(Between(random, 1, n), Between(random, -5, 5), List(random, n, -5, 5))

    q = Between(random, -1_000_000_000, 1_000_000_000)
    out = [
        "1\n1 1 5\n5\n",
        "1\n1 1 4\n5\n",
        "1\n3 3 0\n0 0 0\n",
        "1\n3 1 -1000000000\n1000000000 -1000000000 1000000000\n",
    ]
    for _ in range(4):
        out.append(Tests([small(Between(random, 1, 30)) for _ in range(100)]))
    # Checking every pair of borders takes about 2 * 10^10 checks for n = 200_000.
    out.extend([
        Tests([ski_resort(1, q, [q] * 200_000)]),
        Tests([ski_resort(1000, 999_000_000, List(random, 200_000, -1_000_000_000, 1_000_000_000))]),
        Tests([small(20) for _ in range(10_000)]),
        Tests([ski_resort(100_000, 1_000_000_000, List(random, 200_000, -1_000_000_000, 1_000_000_000))]),
    ])
    return out


# === SLUG: subarray-product-less-than-k ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 0],
        [[1], 2],
        [[1000], 1_000_000],
        [[1000, 1000], 1_000_000],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 100, 3000), 1, 10), Between(random, 0, 10_000)])
    choices = (1, 1, 1, 2)
    cases.extend([
        [[1] * 30_000, 1_000_000],
        [[choices[Between(random, 0, 3)] for _ in range(30_000)], 1_000_000],
        [List(random, 30_000, 1, 1000), 1_000_000],
        [List(random, 30_000, 1, 1000), 1],
    ])
    return Calls(cases)


# === SLUG: number-of-substrings-containing-all-three-characters ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, RandomText

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        ["abc"],
        ["cba"],
        ["aab"],
        ["abcc"],
    ]
    for _ in range(4):
        cases.append([RandomText(random, Between(random, 100, 5000), "abc")])
    cases.extend([
        [RandomText(random, 50_000, "abc")],
        ["a" * 49_998 + "bc"],
        ["abc" * 16_666 + "ab"],
        ["a" * 25_000 + "b" * 24_999 + "c"],
    ])
    return Calls(cases)


# === SLUG: cf-1736-c1 ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    def good_subarrays(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    out = [
        "1\n1\n1\n",
        "1\n2\n1 1\n",
        "1\n2\n2 2\n",
        "1\n3\n3 2 1\n",
    ]
    for _ in range(4):
        blocks: list[str] = []
        for _ in range(100):
            n = Between(random, 1, 40)
            blocks.append(good_subarrays(List(random, n, 1, n)))
        out.append(Tests(blocks))
    # Extending each start right while the window is good takes about 2 * 10^10 steps on the first input.
    out.extend([
        Tests([good_subarrays([200_000] * 200_000)]),
        Tests([good_subarrays(List(random, 200_000, 1, 200_000))]),
        Tests(["1\n1\n"] * 200_000),
        Tests([good_subarrays(List(random, 200_000, 1, 50))]),
    ])
    return out


# === SLUG: subarrays-with-k-different-integers ===
def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32, Permutation

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1],
        [[1, 2], 1],
        [[1, 2], 2],
        [[2, 2, 2], 1],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 100, 2000), 1, 6), Between(random, 1, 6)])
    cases.extend([
        [List(random, 20_000, 1, 200), 100],
        [List(random, 20_000, 1, 3), 2],
        [Permutation(random, 20_000), 10_000],
        [[1] * 20_000, 1],
    ])
    return Calls(cases)
