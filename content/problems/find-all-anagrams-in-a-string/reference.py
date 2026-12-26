class Solution:
    def findAnagrams(self, s: str, p: str) -> list[int]:
        n, m = len(s), len(p)
        need = [0] * 26
        have = [0] * 26
        for c in p:
            need[ord(c) - 97] += 1
        matches = 26 - len(set(p))  # число букв, у которых have == need
        res = []
        for r in range(n):
            x = ord(s[r]) - 97
            if have[x] == need[x]:
                matches -= 1
            have[x] += 1
            if have[x] == need[x]:
                matches += 1
            if r >= m:
                y = ord(s[r - m]) - 97
                if have[y] == need[y]:
                    matches -= 1
                have[y] -= 1
                if have[y] == need[y]:
                    matches += 1
            if r >= m - 1 and matches == 26:
                res.append(r - m + 1)
        return res


def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    s = Str(args[0], r"^[a-z]+$")
    p = Str(args[1], r"^[a-z]+$")
    Need(len(s) <= 30_000 and len(p) <= 30_000)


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
