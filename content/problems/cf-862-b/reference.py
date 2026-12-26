def validate(raw_input: str) -> None:
    from constraints import CheckTree, Reader
    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
    CheckTree(n, edges, 1)
    r.End()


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
