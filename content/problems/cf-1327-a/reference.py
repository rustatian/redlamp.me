import sys


def solve():
    first = sys.stdin.readline()
    if not first:
        return
    t = int(first)
    for _ in range(t):
        n, k = map(int, sys.stdin.readline().split())
        if n >= k * k and n % 2 == k % 2:
            sys.stdout.write("YES\n")
        else:
            sys.stdout.write("NO\n")


if __name__ == "__main__":
    solve()
