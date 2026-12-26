import sys


def solve() -> None:
    limit = 100003
    is_prime = bytearray(b"\x01") * (limit + 1)
    is_prime[0] = 0
    is_prime[1] = 0
    p = 2
    while p * p <= limit:
        if is_prime[p]:
            start = p * p
            is_prime[start : limit + 1 : p] = bytearray((limit - start) // p + 1)
        p += 1

    dist = [0] * (limit + 1)
    for x in range(limit - 1, 0, -1):
        if not is_prime[x]:
            dist[x] = dist[x + 1] + 1

    data = list(map(int, sys.stdin.buffer.read().split()))
    n, m = data[0], data[1]
    col_sum = [0] * m
    best = 10**18
    pos = 2
    for _ in range(n):
        row_sum = 0
        for j in range(m):
            c = dist[data[pos]]
            pos += 1
            row_sum += c
            col_sum[j] += c
        if row_sum < best:
            best = row_sum

    col_best = min(col_sum)
    if col_best < best:
        best = col_best
    print(best)


solve()
