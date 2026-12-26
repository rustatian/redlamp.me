def validate(raw_input: str) -> None:
    from constraints import CheckTree, Need, Reader
    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    m = r.Int(1, 100_000)
    Need(m == n - 1)
    edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
    r.End()
    CheckTree(n, edges, 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, ChainWithLeaves, Mulberry32, PathShape, RandomShape, StarEdges, TreeEdges
    random = Mulberry32(seed)

    def make_input(n: int, edges: list[list[int]]) -> str:
        return f"{n} {n - 1}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    def shaped(parent: list[int]) -> str:
        return make_input(len(parent), TreeEdges(random, parent, 1, False))

    return [
        shaped(PathShape(2)),
        make_input(10, StarEdges(random, 10, 1)),
        make_input(10, StarEdges(random, 10, Between(random, 2, 10))),
        shaped(PathShape(10)),
        "7 6\n2 1\n1 3\n4 2\n2 5\n6 3\n5 7\n",
        shaped(RandomShape(random, 10)),
        *(shaped(RandomShape(random, Between(random, 100, 5000))) for _ in range(3)),
        shaped(PathShape(100000)),
        shaped(RandomShape(random, 100000)),
        shaped(ChainWithLeaves(100000)),
    ]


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
