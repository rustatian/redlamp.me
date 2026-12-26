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
    from gen import Between, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def chain_with_leaves(n: int) -> list[int]:
        m = (n + 1) // 2
        return [v - 1 if v < m else v - m for v in range(n)]

    def labels(n: int, base: int, keep_root: bool) -> list[int]:
        label = [v + base for v in range(n)]
        first = 1 if keep_root else 0
        for i in range(n - 1, first, -1):
            j = Between(random, first, i)
            label[i], label[j] = label[j], label[i]
        return label

    def shuffle_edges(edges: list[list[int]], flip: bool) -> list[list[int]]:
        for i in range(len(edges) - 1, -1, -1):
            j = Between(random, 0, i)
            edges[i], edges[j] = edges[j], edges[i]
            if flip and random() < 0.5:
                edges[i][0], edges[i][1] = edges[i][1], edges[i][0]
        return edges

    def tree(parent: list[int], base: int, keep_root: bool) -> list[list[int]]:
        label = labels(len(parent), base, keep_root)
        edges = [[label[p], label[v]] for v, p in enumerate(parent) if p != -1]
        return shuffle_edges(edges, True)

    def star(n: int, center: int) -> list[list[int]]:
        edges = [[center, v] for v in range(1, n + 1) if v != center]
        return shuffle_edges(edges, True)

    def make_input(n: int, edges: list[list[int]]) -> str:
        return f"{n} {n - 1}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    def shaped(parent: list[int]) -> str:
        return make_input(len(parent), tree(parent, 1, False))

    return [
        shaped(path_shape(2)),
        make_input(10, star(10, 1)),
        make_input(10, star(10, Between(random, 2, 10))),
        shaped(path_shape(10)),
        "7 6\n2 1\n1 3\n4 2\n2 5\n6 3\n5 7\n",
        shaped(random_shape(10)),
        *(shaped(random_shape(Between(random, 100, 5000))) for _ in range(3)),
        shaped(path_shape(100000)),
        shaped(random_shape(100000)),
        shaped(chain_with_leaves(100000)),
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
