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
