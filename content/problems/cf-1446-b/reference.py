import sys


def solve() -> None:
    data = sys.stdin.read().split()
    n, m = int(data[0]), int(data[1])
    a, b = data[2], data[3]

    prev = [0] * (m + 1)
    best = 0

    for i in range(n):
        ch_a = a[i]
        cur = [0] * (m + 1)
        for j in range(m):
            val = prev[j + 1] - 1
            left = cur[j] - 1
            if left > val:
                val = left
            if ch_a == b[j]:
                diag = prev[j] + 2
                if diag > val:
                    val = diag
            if val < 0:
                val = 0
            cur[j + 1] = val
            if val > best:
                best = val
        prev = cur

    print(best)


solve()
