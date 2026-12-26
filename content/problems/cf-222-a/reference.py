import sys


def solve():
    data = sys.stdin.buffer.read().split()
    if not data:
        return
    n = int(data[0])
    k = int(data[1])

    last_diff = 0
    prev = int(data[2])
    for i in range(1, n):
        cur = int(data[2 + i])
        if cur != prev:
            last_diff = i
        prev = cur

    if last_diff >= k:
        print(-1)
    else:
        print(last_diff)


solve()
