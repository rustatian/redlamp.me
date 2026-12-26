def validate(raw_input: str) -> None:
    from constraints import CheckTree, Need, Reader
    r = Reader(raw_input)
    vertices = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 100_000)
        vertices += n
        Need(vertices <= 100_000)
        edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
        CheckTree(n, edges, 1)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, Tests
    random = Mulberry32(seed)

    def random_shape(n: int) -> list[int]:
        return [-1 if v == 0 else Between(random, 0, v - 1) for v in range(n)]

    def path_shape(n: int) -> list[int]:
        return [v - 1 for v in range(n)]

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

    def edge_lines(n: int, edges: list[list[int]]) -> str:
        return f"{n}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    def make_input(parent: list[int]) -> str:
        return edge_lines(len(parent), tree(parent, 1, False))

    return [
        Tests([make_input(path_shape(2))]),
        Tests([edge_lines(10, star(10, Between(random, 1, 10)))]),
        Tests([make_input(path_shape(10))]),
        Tests([make_input(random_shape(Between(random, 2, 10))) for _ in range(10000)]),
        *(
            Tests([make_input(random_shape(Between(random, 10, 5000))) for _ in range(Between(random, 2, 5))])
            for _ in range(4)
        ),
        Tests([make_input(random_shape(10000)) for _ in range(10)]),
        Tests([edge_lines(100000, star(100000, Between(random, 1, 100000)))]),
        Tests([make_input(path_shape(100000))]),
        Tests([make_input(random_shape(100000))]),
    ]


if __name__ == "__main__":
    import sys

    read = sys.stdin.readline


    def solve(n):
        degree = [0] * (n + 1)
        for _ in range(n - 1):
            u, v = map(int, read().split())
            degree[u] += 1
            degree[v] += 1
        leaves = degree.count(1)
        return (leaves + 1) // 2


    answers = []
    for _ in range(int(read())):
        answers.append(str(solve(int(read()))))
    print("\n".join(answers))
