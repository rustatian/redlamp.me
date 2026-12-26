def validate(raw_input: str) -> None:
    from constraints import CheckTree, Reader
    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
    CheckTree(n, edges, 1)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

    def star_shape(n: int) -> list[int]:
        return [min(v, 1) - 1 for v in range(n)]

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

    def edge_lines(n: int, edges: list[list[int]]) -> str:
        return f"{n}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    def make_input(parent: list[int]) -> str:
        return edge_lines(len(parent), tree(parent, 1, False))

    return [
        "1\n",
        "2\n2 1\n",
        make_input(star_shape(10)),
        make_input(path_shape(10)),
        *(make_input(random_shape(Between(random, 10, 5000))) for _ in range(4)),
        make_input(path_shape(100000)),
        make_input(random_shape(100000)),
        make_input(chain_with_leaves(100000)),
        make_input(random_shape(50000)),
    ]


if __name__ == "__main__":
    import sys
    from collections import deque


    def main():
        read = sys.stdin.buffer.readline
        n = int(read())
        adj = [[] for _ in range(n + 1)]
        for _ in range(n - 1):
            u, v = map(int, read().split())
            adj[u].append(v)
            adj[v].append(u)

        color = [-1] * (n + 1)
        color[1] = 0
        queue = deque([1])
        while queue:
            v = queue.popleft()
            for u in adj[v]:
                if color[u] == -1:
                    color[u] = 1 - color[v]
                    queue.append(u)

        a = color.count(0)
        b = n - a
        print(a * b - (n - 1))


    if __name__ == "__main__":
        main()
