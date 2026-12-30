class Solution:
    def lexSmallestOneSwap(self, s: str) -> str:
        last = [-1] * 26
        for i, ch in enumerate(s):
            last[ord(ch) - 97] = i
        arr = list(s)
        for i, ch in enumerate(s):
            cur = ord(ch) - 97
            for code in range(cur):
                j = last[code]
                if j > i:
                    arr[i], arr[j] = arr[j], arr[i]
                    return "".join(arr)
        return s


def validate(raw_input: str) -> None:
    from constraints import LOWER, Str, parse_call_args

    args = parse_call_args(raw_input, 1)
    Str(args[0], LOWER, 1, 200_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    alpha = "abcdefghijklmnopqrstuvwxyz"
    cases = [
        ["a"],
        ["zz"],
        ["abcde"],
        ["edcba"],
        ["aabaa"],
        ["bbacba"],
        ["".join(alpha[Between(random, 0, 5)] for _ in range(50))],
        ["".join(alpha[Between(random, 0, 25)] for _ in range(1000))],
        ["a" * 100_000 + "z" + "a" * 99_999],
        ["a" * 100_000 + "b" * 100_000],
        ["z" * 100_000 + "a"],
        ["".join(alpha[Between(random, 0, 25)] for _ in range(100_000))],
    ]
    return Calls(cases)
