class Solution:
    def minEditsForPeriod(self, s: str, p: int) -> int:
        a = len(s) // p
        edits = 0
        for j in range(p):
            cnt: dict[str, int] = {}
            best = 0
            for r in range(a):
                ch = s[r * p + j]
                v = cnt.get(ch, 0) + 1
                cnt[ch] = v
                if v > best:
                    best = v
            edits += a - best
        return edits


def validate(raw_input: str) -> None:
    from constraints import LOWER, Int, Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    s = Str(args[0], LOWER, 1, 100_000)
    p = Int(args[1], 1, len(s))
    Need(len(s) % p == 0)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    alpha = "abcdefghijklmnopqrstuvwxyz"
    return Calls([
        ["a", 1],
        ["z", 1],
        ["abcdef", 3],
        ["aabbcc", 2],
        ["xyzxyzxyw", 3],
        ["abcdefgh" * 5, 8],
        ["ab" * 10_000, 10_000],
        ["".join(alpha[Between(random, 0, 2)] for _ in range(60)), 6],
        ["".join(alpha[Between(random, 0, 25)] for _ in range(100_000)), 1],
        ["abcde" * 20_000, 5],
        ["".join(alpha[Between(random, 0, 4)] for _ in range(50_000)), 500],
    ])
