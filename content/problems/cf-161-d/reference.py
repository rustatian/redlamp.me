def validate(raw_input: str) -> None:
    from constraints import CheckTree, Reader
    r = Reader(raw_input)
    n = r.Int(1, 50_000)
    r.Int(1, 500)
    edges = [(r.Int(1, n), r.Int(1, n)) for _ in range(n - 1)]
    r.End()
    CheckTree(n, edges, 1)


if __name__ == "__main__":
    import sys


    def solve() -> None:
        data = list(map(int, sys.stdin.read().split()))
        n, k = data[0], data[1]
        adj = [[] for _ in range(n)]
        pos = 2
        for _ in range(n - 1):
            u, v = data[pos] - 1, data[pos + 1] - 1
            pos += 2
            adj[u].append(v)
            adj[v].append(u)

        parent = [-1] * n
        order = [0]
        for u in order:
            for nxt in adj[u]:
                if nxt != parent[u]:
                    parent[nxt] = u
                    order.append(nxt)

        dp = [[0] * (k + 1) for _ in range(n)]
        for v in range(n):
            dp[v][0] = 1

        ans = 0
        for v in reversed(order):
            p = parent[v]
            if p == -1:
                continue
            dp_p = dp[p]
            dp_v = dp[v]
            for d in range(k):
                ans += dp_p[d] * dp_v[k - 1 - d]
            for d in range(k):
                dp_p[d + 1] += dp_v[d]
        print(ans)


    solve()
