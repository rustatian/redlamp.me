def validate(raw_input: str) -> None:
    from constraints import CheckTree, Need, Reader
    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    m = r.Int(1, 100_000)
    Need(m == n - 1)
    edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
    r.End()
    CheckTree(n, edges, 1)


if __name__ == "__main__":
    import sys

    read = sys.stdin.readline
    n, m = map(int, read().split())
    adj = [[] for _ in range(n + 1)]
    for _ in range(m):
        u, v = map(int, read().split())
        adj[u].append(v)
        adj[v].append(u)

    degree = [len(neighbors) for neighbors in adj]
    leaves = [v for v in range(1, n + 1) if degree[v] == 1]
    remaining = n
    layers = 0
    while remaining > 2:
        remaining -= len(leaves)
        next_leaves = []
        for v in leaves:
            for u in adj[v]:
                degree[u] -= 1
                if degree[u] == 1:
                    next_leaves.append(u)
        leaves = next_leaves
        layers += 1

    print(2 * layers + remaining - 1)
