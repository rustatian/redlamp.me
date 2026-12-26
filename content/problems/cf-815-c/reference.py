def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    n = r.Int(1, 5_000)
    r.Int(1, 1_000_000_000)
    for i in range(n):
        ci = r.Int(2, 1_000_000_000)
        r.Int(1, ci - 1)
        if i > 0:
            r.Int(1, i)
    r.End()


if __name__ == "__main__":
    import sys


    def solve() -> None:
        data = list(map(int, sys.stdin.read().split()))
        n, b = data[0], data[1]
        inf = b + 1
        c = [0] * n
        d = [0] * n
        parent = [-1] * n
        pos = 2
        for i in range(n):
            c[i] = data[pos]
            d[i] = data[pos + 1]
            pos += 2
            if i > 0:
                parent[i] = data[pos] - 1
                pos += 1

        dp0 = [[0, c[i] if c[i] < inf else inf] for i in range(n)]
        dp1 = [[inf, c[i] - d[i] if c[i] - d[i] < inf else inf] for i in range(n)]

        for v in range(n - 1, 0, -1):
            p = parent[v]
            p0, p1 = dp0[p], dp1[p]
            v0, v1 = dp0[v], dp1[v]
            sz_p = len(p0) - 1
            sz_v = len(v0) - 1
            best_v = [a if a < x else x for a, x in zip(v0, v1)]
            n0 = [inf] * (sz_p + sz_v + 1)
            n1 = [inf] * (sz_p + sz_v + 1)
            for a in range(sz_p + 1):
                cost0 = p0[a]
                if cost0 <= b:
                    for k in range(sz_v + 1):
                        if v0[k] <= b and cost0 + v0[k] < n0[a + k]:
                            n0[a + k] = cost0 + v0[k]
                cost1 = p1[a]
                if cost1 <= b:
                    for k in range(sz_v + 1):
                        if best_v[k] <= b and cost1 + best_v[k] < n1[a + k]:
                            n1[a + k] = cost1 + best_v[k]
            dp0[p], dp1[p] = n0, n1
            dp0[v] = dp1[v] = []

        ans = 0
        for k in range(n, -1, -1):
            if dp0[0][k] <= b or dp1[0][k] <= b:
                ans = k
                break
        print(ans)


    solve()
