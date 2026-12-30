M1, M2 = 1_000_000_007, 1_000_000_009
B1, B2 = 131, 137


def build_double_hash(s: str):
    n = len(s)
    h1 = [0] * (n + 1)
    h2 = [0] * (n + 1)
    p1 = [1] * (n + 1)
    p2 = [1] * (n + 1)
    for i, ch in enumerate(s):
        code = ord(ch)
        h1[i + 1] = (h1[i] * B1 + code) % M1
        h2[i + 1] = (h2[i] * B2 + code) % M2
        p1[i + 1] = p1[i] * B1 % M1
        p2[i + 1] = p2[i] * B2 % M2
    return h1, h2, p1, p2


def sub_hash(h1, h2, p1, p2, l: int, r: int) -> int:
    d = r - l
    x = (h1[r] - h1[l] * p1[d]) % M1
    y = (h2[r] - h2[l] * p2[d]) % M2
    return x * M2 + y


class Solution:
    def compareSubstrings(self, s: str, queries: list[list[int]]) -> list[bool]:
        h1, h2, p1, p2 = build_double_hash(s)
        ans: list[bool] = []
        for l1, r1, l2, r2 in queries:
            if r1 - l1 != r2 - l2:
                ans.append(False)
            else:
                ans.append(
                    sub_hash(h1, h2, p1, p2, l1, r1 + 1)
                    == sub_hash(h1, h2, p1, p2, l2, r2 + 1)
                )
        return ans


def validate(raw_input: str) -> None:
    from constraints import LOWER, Int, Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    s = Str(args[0], LOWER, 1, 100_000)
    n = len(s)
    queries = args[1]
    Need(isinstance(queries, (list, tuple)) and 1 <= len(queries) <= 50_000)
    for q in queries:
        Need(isinstance(q, (list, tuple)) and len(q) == 4)
        l1 = Int(q[0], 0, n - 1)
        Int(q[1], l1, n - 1)
        l2 = Int(q[2], 0, n - 1)
        Int(q[3], l2, n - 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    alpha = "abcdefghijklmnopqrstuvwxyz"

    def rand_queries(n: int, q: int) -> list[list[int]]:
        out = []
        for _ in range(q):
            l1 = Between(random, 0, n - 1)
            r1 = Between(random, l1, min(n - 1, l1 + 20))
            length = r1 - l1
            l2 = Between(random, 0, n - 1 - length)
            r2 = l2 + length
            out.append([l1, r1, l2, r2])
        return out

    s_rep = "abc" * 33_333
    s_rand = "".join(alpha[Between(random, 0, 2)] for _ in range(50_000))
    return Calls([
        ["a", [[0, 0, 0, 0]]],
        ["aaaa", [[0, 1, 2, 3], [0, 2, 1, 3], [0, 0, 0, 1]]],
        ["abcab", [[0, 1, 3, 4], [0, 1, 2, 3], [0, 4, 0, 4]]],
        ["a" * 1000, rand_queries(1000, 1000)],
        ["".join(alpha[Between(random, 0, 1)] for _ in range(500)), rand_queries(500, 500)],
        ["abab" * 100, [[0, 199, 200, 399], [0, 199, 198, 397], [0, 198, 200, 399]]],
        [s_rep, [[0, 49_999, 3, 50_002], [0, 49_999, 1, 50_000], [0, 99_998, 0, 99_998]]],
        [s_rand, rand_queries(50_000, 5_000)],
        # 15_000 x 80_000 equal-substring queries (1.2 * 10^9 chars) reject Python-loop O(n * q) checks while staying within the 2 MiB runner JSON limit (CPython C-level slice equality runs via memcmp on literal JSON query lists).
        ["a" * 100_000, [[i % 100, 80_000 + (i % 100), 100 + (i % 100), 80_100 + (i % 100)] for i in range(15_000)]],
        ["a" * 100_000, [[0, 99_998, 1, 99_999], [0, 0, 99_999, 99_999], [0, 49_999, 50_000, 99_999]]],
        ["".join(alpha[Between(random, 0, 25)] for _ in range(100_000)), [[0, 5, 10, 15], [100, 200, 100, 200]]],
    ])
