import sys


def solve() -> None:
    s = sys.stdin.readline().strip()
    n = len(s)
    best = 0

    for d in range(1, n):
        cur = 0
        for i in range(n - d):
            if s[i] == s[i + d]:
                cur += 1
                if cur > best:
                    best = cur
            else:
                cur = 0

    print(best)


if __name__ == "__main__":
    solve()
