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
