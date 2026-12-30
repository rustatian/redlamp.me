import math
import sys
from collections import defaultdict, deque


def solve(a: list[int]) -> int:
    n = len(a)
    if n == 1:
        return 0
    limit = max(a)
    spf = list(range(limit + 1))
    for p in range(2, math.isqrt(limit) + 1):
        if spf[p] == p:
            for m in range(p * p, limit + 1, p):
                if spf[m] == m:
                    spf[m] = p

    buckets: dict[int, list[int]] = defaultdict(list)
    primes_of: list[list[int]] = [[] for _ in range(n)]
    for i, val in enumerate(a):
        x = val
        while x > 1:
            p = spf[x]
            primes_of[i].append(p)
            buckets[p].append(i)
            while x % p == 0:
                x //= p

    dist = [-1] * n
    dist[0] = 0
    used_prime: set[int] = set()
    q = deque([0])
    while q:
        v = q.popleft()
        for p in primes_of[v]:
            if p in used_prime:
                continue
            used_prime.add(p)
            for u in buckets[p]:
                if dist[u] == -1:
                    dist[u] = dist[v] + 1
                    if u == n - 1:
                        return dist[u]
                    q.append(u)
    return -1


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    arr = [int(x) for x in data[1 : n + 1]]
    print(solve(arr))


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 50_000)
    for _ in range(n):
        r.Int(1, 200_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Join, Lines, List, Mulberry32

    random = Mulberry32(seed)

    def pack(vals: list[int]) -> str:
        return Lines([str(len(vals)), Join(vals)])

    # Chain of distinct primes: 2*3, 3*5, 5*7, ...
    small_primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73]
    chain = [small_primes[i] * small_primes[i + 1] for i in range(len(small_primes) - 1)]
    evens_stress = [2 * (i + 1) for i in range(49_998)] + [3, 5]
    evens_hit = [2 * (i + 1) for i in range(49_999)] + [2]

    return [
        pack([1]),
        pack([1, 1]),
        pack([2, 2]),
        pack([2, 4, 8, 16, 3]),
        pack(chain),
        pack([6, 15, 35, 77, 143, 221, 323, 437]),
        pack(List(random, 500, 1, 500)),
        pack(evens_stress),
        pack(evens_hit),
        pack(List(random, 40_000, 1, 200_000)),
    ]
