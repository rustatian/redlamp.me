import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n = data[0]
    m = data[1]
    parent = list(range(n + 1))
    size = [1] * (n + 1)

    def find(x: int) -> int:
        root = x
        while parent[root] != root:
            root = parent[root]
        while parent[x] != root:
            nxt = parent[x]
            parent[x] = root
            x = nxt
        return root

    pos = 2
    for _ in range(m):
        k = data[pos]
        pos += 1
        if k >= 2:
            ra = find(data[pos])
            for j in range(1, k):
                rb = find(data[pos + j])
                if ra != rb:
                    if size[ra] < size[rb]:
                        ra, rb = rb, ra
                    parent[rb] = ra
                    size[ra] += size[rb]
        pos += k

    ans = [str(size[find(i)]) for i in range(1, n + 1)]
    sys.stdout.write(" ".join(ans) + "\n")


if __name__ == "__main__":
    solve()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    reader = Reader(raw_input)
    n = reader.Int(1, 500_000)
    m = reader.Int(1, 500_000)
    total_k = 0
    for _ in range(m):
        k = reader.Int(0, n)
        total_k += k
        Need(total_k <= 500_000)
        seen: set[int] = set()
        for _ in range(k):
            u = reader.Int(1, n)
            Need(u not in seen)
            seen.add(u)
    reader.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Lines, Mulberry32, Sample, Shuffle

    random = Mulberry32(seed)

    def fmt(n: int, groups: list[list[int]]) -> str:
        rows = [f"{n} {len(groups)}"]
        for g in groups:
            if g:
                rows.append(f"{len(g)} {Join(g)}")
            else:
                rows.append("0")
        return Lines(rows)

    def random_groups(n: int, m: int, max_k: int) -> list[list[int]]:
        groups: list[list[int]] = []
        budget = 100_000
        for _ in range(m):
            cap = min(n, max_k, budget)
            if cap == 0:
                groups.append([])
                continue
            k = Between(random, 0, cap)
            budget -= k
            groups.append(Sample(random, k, 1, n))
        return groups

    # Chain of overlapping pairs across 40_000 users.
    chain_n = 40_000
    perm = list(range(1, chain_n + 1))
    Shuffle(random, perm)
    chain_groups = [[perm[i], perm[i + 1]] for i in range(chain_n - 1)]
    Shuffle(random, chain_groups)

    # One large group of 50_000 users plus isolated users (breaks O(k^2) pairwise loops).
    big_n = 60_000
    big_group = list(range(1, 50_001))
    Shuffle(random, big_group)

    # Two overlapping halves of size 30_000 sharing one bridge user.
    two_halves = [list(range(1, 30_001)), list(range(30_001, 60_001)), [1, 60_000]]

    # Many disjoint blocks with repeated singletons and empty groups.
    blocks: list[list[int]] = []
    for b in range(0, 80_000, 100):
        blocks.append(list(range(b + 1, b + 101)))
    blocks.append([])

    return [
        fmt(1, [[]]),
        fmt(1, [[1]]),
        fmt(6, [[], [], []]),
        fmt(8, [[1, 2, 3], [4, 5], [3, 4], [7, 8]]),
        fmt(10, [[1, 10], [2, 9], [3, 8], [4, 7], [5, 6]]),
        fmt(25, random_groups(25, 10, 6)),
        fmt(200, random_groups(200, 40, 15)),
        fmt(2000, random_groups(2000, 200, 20)),
        fmt(chain_n, chain_groups),
        fmt(big_n, [big_group, []]),
        fmt(60_000, two_halves),
        fmt(80_000, blocks),
    ]
