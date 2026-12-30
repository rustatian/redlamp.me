M1, M2 = 1_000_000_007, 1_000_000_009
B1, B2 = 131, 137


class Solution:
    def smallestExactPeriod(self, s: str) -> int:
        n = len(s)
        h1 = [0] * (n + 1)
        h2 = [0] * (n + 1)
        p1 = [1] * (n + 1)
        p2 = [1] * (n + 1)
        for i, ch in enumerate(s):
            c = ord(ch)
            h1[i + 1] = (h1[i] * B1 + c) % M1
            h2[i + 1] = (h2[i] * B2 + c) % M2
            p1[i + 1] = p1[i] * B1 % M1
            p2[i + 1] = p2[i] * B2 % M2
        for p in range(1, n // 2 + 1):
            if n % p != 0:
                continue
            L = n - p
            if h1[L] == (h1[n] - h1[p] * p1[L]) % M1 and h2[L] == (h2[n] - h2[p] * p2[L]) % M2:
                return p
        return n


def validate(raw_input: str) -> None:
    from constraints import LOWER, Str, parse_call_args

    args = parse_call_args(raw_input, 1)
    Str(args[0], LOWER, 1, 100_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    alpha = "abcdefghijklmnopqrstuvwxyz"
    return Calls([
        ["z"],
        ["ab"],
        ["bb"],
        ["abcdefghijklmnoqp"],
        ["ababab"],
        ["abcabx"],
        ["abac" * 20_790],
        ["x" * 99_990 + "y"],
        ["abc" * 33_333],
        ["a" * 99_999 + "b"],
        ["a" * 100_000],
        ["".join(alpha[Between(random, 0, 2)] for _ in range(50_000))],
    ])
