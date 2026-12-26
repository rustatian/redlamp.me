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
