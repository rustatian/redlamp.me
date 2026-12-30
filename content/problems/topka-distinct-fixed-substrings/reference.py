M1, M2 = 1_000_000_007, 1_000_000_009
B1, B2 = 131, 137


class Solution:
    def countDistinctSubstrings(self, s: str, k: int) -> int:
        n = len(s)
        h1 = [0] * (n + 1)
        h2 = [0] * (n + 1)
        p1 = 1
        p2 = 1
        for i, ch in enumerate(s):
            code = ord(ch)
            h1[i + 1] = (h1[i] * B1 + code) % M1
            h2[i + 1] = (h2[i] * B2 + code) % M2
            if i < k:
                p1 = p1 * B1 % M1
                p2 = p2 * B2 % M2
        seen: set[int] = set()
        for i in range(n - k + 1):
            x = (h1[i + k] - h1[i] * p1) % M1
            y = (h2[i + k] - h2[i] * p2) % M2
            seen.add(x * M2 + y)
        return len(seen)


def validate(raw_input: str) -> None:
    from constraints import LOWER, Int, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    s = Str(args[0], LOWER, 1, 100_000)
    Int(args[1], 1, len(s))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    alpha = "abcdefghijklmnopqrstuvwxyz"
    return Calls([
        ["a", 1],
        ["abc", 3],
        ["aaaaaa", 3],
        ["ababa", 1],
        ["ababa", 3],
        ["abcabcabc", 3],
        ["".join(alpha[Between(random, 0, 2)] for _ in range(100)), 5],
        ["ab" * 50_000, 10_000],
        ["a" * 100_000, 50_000],
        ["".join(alpha[Between(random, 0, 25)] for _ in range(100_000)), 50_000],
        ["".join(alpha[Between(random, 0, 25)] for _ in range(100_000)), 10],
    ])
