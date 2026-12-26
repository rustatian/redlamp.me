import sys


def max_equal_len(s: str, k: int, target: str) -> int:
    l = 0
    bad = 0
    best = 0
    for r, ch in enumerate(s):
        if ch != target:
            bad += 1
        while bad > k:
            if s[l] != target:
                bad -= 1
            l += 1
        length = r - l + 1
        if length > best:
            best = length
    return best


def solve() -> None:
    tokens = sys.stdin.read().split()
    k = int(tokens[1])
    s = tokens[2]
    print(max(max_equal_len(s, k, "a"), max_equal_len(s, k, "b")))


solve()
