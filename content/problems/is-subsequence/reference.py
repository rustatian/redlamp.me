from bisect import bisect_left


class Solution:
    def isSubsequence(self, s: str, t: str) -> bool:
        places = {}
        for p, c in enumerate(t):
            places.setdefault(c, []).append(p)
        j = 0  # первое место t, которое ещё можно взять
        for c in s:
            row = places.get(c, [])
            k = bisect_left(row, j)  # первое место буквы c не левее j
            if k == len(row):
                return False
            j = row[k] + 1
        return True


def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    sub = Str(args[0], r"^[a-z]*$")
    Need(len(sub) <= 100)
    full = Str(args[1], r"^[a-z]*$")
    Need(len(full) <= 10_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, RandomText

    random = Mulberry32(seed)
    lower = "abcdefghijklmnopqrstuvwxyz"

    # Select size letters from t in order. A changed letter can break the subsequence.
    def sample_subseq(t: str, size: int) -> str:
        s: list[str] = []
        n = len(t)
        for j in range(n):
            if len(s) >= size:
                break
            if random() * (n - j) < (size - len(s)):
                s.append(t[j])
        return "".join(s)

    def make_input(t: str, size: int, change: bool) -> list[object]:
        s = sample_subseq(t, size)
        i = Between(random, 0, len(s) - 1)
        if change and s != "":
            s = s[:i] + "abc"[Between(random, 0, 2)] + s[i + 1 :]
        return [s, t]

    big = RandomText(random, 10_000, lower)
    no_z = RandomText(random, 10_000, lower[:25])
    cases: list[list[object]] = [
        ["", ""],
        ["", "abc"],
        ["a", ""],
        ["abc", "abc"],
        ["aaaa", "aaa"],
        ["b", "abc"],
        ["abc", "cba"],
        ["z", "aaaaz"],
    ]
    for _ in range(4):
        n = Between(random, 0, 200)
        chars = "abc" if random() < 0.5 else lower
        t = RandomText(random, n, chars)
        cases.append(make_input(t, Between(random, 0, min(10, len(t))), random() < 0.5))
    cases.append([sample_subseq(big, 100), big])
    cases.append([sample_subseq(no_z, 99) + "z", no_z])
    return Calls(cases)
