def validate(raw_input: str) -> None:
    from constraints import CheckTree, Need, Reader
    r = Reader(raw_input)
    vertices = 0
    queries = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 200_000)
        vertices += n
        Need(vertices <= 200_000)
        edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
        CheckTree(n, edges, 1)
        q = r.Int(1, 200_000)
        queries += q
        Need(queries <= 200_000)
        for _ in range(q):
            r.Int(1, n)
            r.Int(1, n)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import (
        Between,
        ChainWithLeaves,
        Mulberry32,
        PathShape,
        RandomShape,
        StarShape,
        Tests,
        TreeEdges,
    )
    random = Mulberry32(seed)

    def rooted(parent: list[int]) -> list[list[int]]:
        return TreeEdges(random, parent, 1, True)

    def apple_test(n: int, edges: list[list[int]], q: int, pick) -> str:
        parts = [f"{n}\n"]
        parts.extend(f"{e[0]} {e[1]}\n" for e in edges)
        parts.append(f"{q}\n")
        parts.extend(f"{pick()} {pick()}\n" for _ in range(q))
        return "".join(parts)

    def vertex(n: int):
        return lambda: Between(random, 1, n)

    small_cases = []
    for _ in range(10000):
        n = Between(random, 2, 10)
        small_cases.append(apple_test(n, TreeEdges(random, RandomShape(random, n), 1, False), Between(random, 1, 10), vertex(n)))

    medium_batches = []
    for _ in range(3):
        batch = []
        for _ in range(Between(random, 2, 5)):
            n = Between(random, 10, 5000)
            batch.append(apple_test(n, TreeEdges(random, RandomShape(random, n), 1, False), Between(random, 1, 5000), vertex(n)))
        medium_batches.append(Tests(batch))

    return [
        "1\n2\n1 2\n4\n1 1\n1 2\n2 1\n2 2\n",
        "1\n3\n2 1\n3 2\n9\n1 1\n1 2\n1 3\n2 1\n2 2\n2 3\n3 1\n3 2\n3 3\n",
        Tests(small_cases),
        *medium_batches,
        Tests([apple_test(50000, rooted(PathShape(50000)), 50000, vertex(50000))]),
        # In the star tree, half of the query vertices hit center 1.
        Tests([apple_test(50000, rooted(StarShape(50000)), 50000, lambda: max(Between(random, -50000, 50000), 1))]),
        Tests([apple_test(50000, TreeEdges(random, RandomShape(random, 50000), 1, False), 50000, vertex(50000))]),
        Tests([apple_test(50000, rooted(ChainWithLeaves(50000)), 50000, vertex(50000))]),
    ]


if __name__ == "__main__":
    import sys


    def solve_case(read):
        n = int(read())
        adj = [[] for _ in range(n + 1)]
        for _ in range(n - 1):
            u, v = map(int, read().split())
            adj[u].append(v)
            adj[v].append(u)

        leaves = [0] * (n + 1)
        total = 0
        stack = [(1, 0, None)]
        while stack:
            v, parent, before = stack.pop()
            if before is not None:
                leaves[v] = total - before
                continue

            stack.append((v, parent, total))
            if v != 1 and len(adj[v]) == 1:
                total += 1
            for u in adj[v]:
                if u != parent:
                    stack.append((u, v, None))

        q = int(read())
        answers = []
        for _ in range(q):
            x, y = map(int, read().split())
            answers.append(str(leaves[x] * leaves[y]))
        print("\n".join(answers))


    read = sys.stdin.buffer.readline
    for _ in range(int(read())):
        solve_case(read)
