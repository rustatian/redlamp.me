MOD = 1_000_000_007
M1, M2 = 1_000_000_007, 1_000_000_009
B1, B2 = 131, 137


class Solution:
    def countDictSplits(self, t: str, words: list[str]) -> int:
        by_len: dict[int, dict[int, int]] = {}
        for w in words:
            h1 = 0
            h2 = 0
            for ch in w:
                c = ord(ch)
                h1 = (h1 * B1 + c) % M1
                h2 = (h2 * B2 + c) % M2
            key = h1 * M2 + h2
            bucket = by_len.setdefault(len(w), {})
            bucket[key] = bucket.get(key, 0) + 1
        lengths = sorted(by_len)

        n = len(t)
        h1 = [0] * (n + 1)
        h2 = [0] * (n + 1)
        p1 = [1] * (n + 1)
        p2 = [1] * (n + 1)
        for i, ch in enumerate(t):
            c = ord(ch)
            h1[i + 1] = (h1[i] * B1 + c) % M1
            h2[i + 1] = (h2[i] * B2 + c) % M2
            p1[i + 1] = p1[i] * B1 % M1
            p2[i + 1] = p2[i] * B2 % M2

        dp = [0] * (n + 1)
        dp[0] = 1
        for i in range(1, n + 1):
            total = 0
            for lw in lengths:
                if lw > i:
                    break
                l = i - lw
                x = (h1[i] - h1[l] * p1[lw]) % M1
                y = (h2[i] - h2[l] * p2[lw]) % M2
                cnt = by_len[lw].get(x * M2 + y)
                if cnt is not None:
                    total += dp[l] * cnt
            dp[i] = total % MOD
        return dp[n]


def validate(raw_input: str) -> None:
    from constraints import LOWER, Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    Str(args[0], LOWER, 1, 10_000)
    words = args[1]
    Need(isinstance(words, (list, tuple)) and 1 <= len(words) <= 10_000)
    s_len = 0
    for w in words:
        Str(w, LOWER, 1, 10_000)
        s_len += len(w)
    Need(s_len <= 20_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    alpha = "abc"
    return Calls([
        ["a", ["b"]],
        ["a", ["a", "a", "a"]],
        ["abab", ["a", "b", "ab", "a"]],
        ["a" * 30, ["a", "aa", "aaa"]],
        ["a" * 100, ["a" * i for i in range(1, 20)]],
        ["a" * 5000, ["a" * i for i in range(1, 150)]],
        ["".join(alpha[Between(random, 0, 1)] for _ in range(200)), ["".join(alpha[Between(random, 0, 1)] for _ in range(Between(random, 1, 4))) for _ in range(40)]],
        ["a" * 10_000, ["a"] * 1000],
        ["ab" * 5000, ["a", "b", "ab", "ba", "aba", "bab", "ab" * 50]],
        ["".join(alpha[Between(random, 0, 2)] for _ in range(2000)), ["a", "b", "c", "ab", "bc", "ca", "abc"]],
    ])
