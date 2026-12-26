import sys


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    n = int(data[0])

    ones = 0
    cur = 0
    best = -2

    for idx in range(1, 1 + n):
        x = int(data[idx])
        ones += x
        d = 1 - 2 * x
        cur = max(d, cur + d)
        if cur > best:
            best = cur

    print(ones + best)


if __name__ == "__main__":
    solve()
