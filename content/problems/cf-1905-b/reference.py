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
