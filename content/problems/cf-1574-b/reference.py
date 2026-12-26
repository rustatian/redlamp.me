import sys


def solve() -> None:
    line = sys.stdin.readline()
    if not line:
        return
    t = int(line)
    for _ in range(t):
        a, b, c, m = map(int, sys.stdin.readline().split())
        mx = max(a, b, c)
        rest = a + b + c - mx
        min_pairs = max(0, mx - rest - 1)
        max_pairs = a + b + c - 3
        if min_pairs <= m <= max_pairs:
            sys.stdout.write("YES\n")
        else:
            sys.stdout.write("NO\n")


if __name__ == "__main__":
    solve()
