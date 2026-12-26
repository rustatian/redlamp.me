import sys


def at_most(s: str, limit: int) -> int:
    if limit < 0:
        return 0
    l = 0
    ones = 0
    total = 0
    for r, ch in enumerate(s):
        if ch == "1":
            ones += 1
        while ones > limit:
            if s[l] == "1":
                ones -= 1
            l += 1
        total += r - l + 1
    return total


def solve() -> None:
    tokens = sys.stdin.read().split()
    k = int(tokens[0])
    s = tokens[1]
    print(at_most(s, k) - at_most(s, k - 1))


solve()
