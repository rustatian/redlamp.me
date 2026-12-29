import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n = data[0]
    m = data[1]
    if n == 1:
        sys.stdout.write("0\n")
        return

    a = data[2 : 2 + n]
    best = 0
    best_val = a[0]
    for i in range(1, n):
        if a[i] < best_val:
            best_val = a[i]
            best = i

    edges: list[tuple[int, int, int]] = []
    for i in range(n):
        if i != best:
            edges.append((best_val + a[i], best, i))

    pos = 2 + n
    for _ in range(m):
        x = data[pos] - 1
        y = data[pos + 1] - 1
        w = data[pos + 2]
        pos += 3
        edges.append((w, x, y))

    edges.sort()

    parent = list(range(n))
    size = [1] * n

    def find(x: int) -> int:
        root = x
        while parent[root] != root:
            root = parent[root]
        while parent[x] != root:
            nxt = parent[x]
            parent[x] = root
            x = nxt
        return root

    total = 0
    used = 0
    for w, u, v in edges:
        ra = find(u)
        rb = find(v)
        if ra != rb:
            if size[ra] < size[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            size[ra] += size[rb]
            total += w
            used += 1
            if used == n - 1:
                break

    sys.stdout.write(f"{total}\n")


if __name__ == "__main__":
    solve()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    reader = Reader(raw_input)
    n = reader.Int(1, 200_000)
    m = reader.Int(0, 200_000)
    for _ in range(n):
        reader.Int(1, 10**12)
    for _ in range(m):
        x = reader.Int(1, n)
        y = reader.Int(1, n)
        Need(x != y)
        reader.Int(1, 10**12)
    reader.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Lines, Mulberry32

    random = Mulberry32(seed)

    def fmt(a: list[int], offers: list[tuple[int, int, int]]) -> str:
        rows = [f"{len(a)} {len(offers)}", Join(a)]
        for x, y, w in offers:
            rows.append(f"{x} {y} {w}")
        return Lines(rows)

    def rand_case(n: int, m: int, a_lo: int, a_hi: int, w_lo: int, w_hi: int) -> str:
        a = [Between(random, a_lo, a_hi) for _ in range(n)]
        offers: list[tuple[int, int, int]] = []
        for _ in range(m):
            x = Between(random, 1, n)
            y = Between(random, 1, n - 1)
            if y >= x:
                y += 1
            offers.append((x, y, Between(random, w_lo, w_hi)))
        return fmt(a, offers)

    # Large graph with star optimal and many expensive offers.
    big_n = 60_000
    big_m = 60_000
    big_star = rand_case(big_n, big_m, 10**9, 10**12, 10**11, 10**12)

    # Large graph with cheap chain offers beating the star.
    chain_a = [10**12] * 50_000
    chain_offers = [(i, i + 1, Between(random, 1, 1000)) for i in range(1, 50_000)]

    # Equal weights, mixed cheap and duplicate offers.
    mixed_a = [500_000] * 30_000
    mixed_offers: list[tuple[int, int, int]] = []
    for _ in range(50_000):
        x = Between(random, 1, 30_000)
        y = Between(random, 1, 29_999)
        if y >= x:
            y += 1
        mixed_offers.append((x, y, Between(random, 1, 2_000_000)))

    return [
        fmt([1], []),
        fmt([10**12, 10**12], []),
        fmt([10**12, 10**12], [(1, 2, 1), (2, 1, 100)]),
        fmt([2, 100, 100, 100, 100], [(2, 3, 1), (3, 4, 1), (4, 5, 1)]),
        fmt([10, 10, 10, 10], [(1, 2, 50), (2, 3, 50), (3, 4, 50)]),
        rand_case(10, 15, 1, 100, 1, 150),
        rand_case(30, 50, 1, 1000, 1, 500),
        rand_case(200, 500, 1, 10**6, 1, 10**6),
        rand_case(2000, 4000, 1, 10**12, 1, 10**12),
        fmt(chain_a, chain_offers),
        fmt(mixed_a, mixed_offers),
        big_star,
    ]
