import sys


def solve() -> None:
    data = sys.stdin.read().split()
    if not data:
        return
    n = int(data[0])
    a = [int(x) for x in data[1 : n + 1]]

    if n <= 2:
        print(n)
        return

    l = 0
    best = 2
    for r in range(2, n):
        if a[r] != a[r - 1] + a[r - 2]:
            l = r - 1
        cur = r - l + 1
        if cur > best:
            best = cur

    print(best)


if __name__ == "__main__":
    solve()
