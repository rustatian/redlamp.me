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
    from gen import Between, Mulberry32, PathShape, RandomShape, StarEdges, Tests, TreeEdges
    random = Mulberry32(seed)

    def edge_lines(n: int, edges: list[list[int]]) -> str:
        return f"{n}\n" + "".join(f"{e[0]} {e[1]}\n" for e in edges)

    def make_input(parent: list[int]) -> str:
        return edge_lines(len(parent), TreeEdges(random, parent, 1, False))

    return [
        Tests([make_input(PathShape(2))]),
        Tests([edge_lines(10, StarEdges(random, 10, Between(random, 1, 10)))]),
        Tests([make_input(PathShape(10))]),
        Tests([make_input(RandomShape(random, Between(random, 2, 10))) for _ in range(10000)]),
        *(
            Tests([make_input(RandomShape(random, Between(random, 10, 5000))) for _ in range(Between(random, 2, 5))])
            for _ in range(4)
        ),
        Tests([make_input(RandomShape(random, 10000)) for _ in range(10)]),
        Tests([edge_lines(100000, StarEdges(random, 100000, Between(random, 1, 100000)))]),
        Tests([make_input(PathShape(100000))]),
        Tests([make_input(RandomShape(random, 100000))]),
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
