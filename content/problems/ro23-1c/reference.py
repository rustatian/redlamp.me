import sys
from collections import deque


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n = data[0]
    a = data[1:1 + n]
    s = data[1 + n] - 1
    t = data[2 + n] - 1

    if s == t:
        sys.stdout.write(f"1\n{s + 1}\n")
        return
    if a[s] == 1 or a[t] == 1:
        sys.stdout.write("-1\n")
        return

    max_a = max(a)
    spf = list(range(max_a + 1))
    limit = int(max_a ** 0.5)
    for i in range(2, limit + 1):
        if spf[i] == i:
            for j in range(i * i, max_a + 1, i):
                if spf[j] == j:
                    spf[j] = i

    prime_spiders: dict[int, list[int]] = {}
    for idx, val in enumerate(a):
        x = val
        while x > 1:
            p = spf[x]
            bucket = prime_spiders.get(p)
            if bucket is None:
                prime_spiders[p] = [idx]
            else:
                bucket.append(idx)
            while x % p == 0:
                x //= p

    parent = [-1] * n
    visited = bytearray(n)
    used_prime = bytearray(max_a + 1)
    visited[s] = 1
    queue = deque([s])

    while queue:
        u = queue.popleft()
        x = a[u]
        while x > 1:
            p = spf[x]
            while x % p == 0:
                x //= p
            if used_prime[p]:
                continue
            used_prime[p] = 1
            for v in prime_spiders[p]:
                if not visited[v]:
                    visited[v] = 1
                    parent[v] = u
                    if v == t:
                        queue.clear()
                        break
                    queue.append(v)
            if visited[t]:
                break

    if not visited[t]:
        sys.stdout.write("-1\n")
        return

    path = []
    cur = t
    while cur != -1:
        path.append(str(cur + 1))
        cur = parent[cur]
    path.reverse()
    sys.stdout.write(f"{len(path)}\n{' '.join(path)}\n")


solve()
