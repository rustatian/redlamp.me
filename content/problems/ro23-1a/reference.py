import sys


def solve() -> None:
    s = sys.stdin.read().strip()
    n = len(s)
    first = s[0]
    last = s[n - 1]

    for k in range(1, n - 1):
        if s[k] <= first and s[k] <= s[k + 1]:
            sys.stdout.write(f"{s[:k]} {s[k]} {s[k + 1:]}\n")
            return

    if s[1] >= first and s[1] > s[2]:
        sys.stdout.write(f"{s[0]} {s[1]} {s[2:]}\n")
        return

    for k in range(1, n - 1):
        if s[k] > first and s[k] > s[k + 1]:
            sys.stdout.write(f"{s[:k]} {s[k]} {s[k + 1:]}\n")
            return

    for k in range(1, n - 1):
        if s[k] > first and s[k] >= last:
            sys.stdout.write(f"{s[:k]} {s[k:n - 1]} {last}\n")
            return

    mid = s[1:n - 1]
    if first <= mid and last <= mid:
        sys.stdout.write(f"{first} {mid} {last}\n")
        return

    sys.stdout.write(":(\n")


solve()
