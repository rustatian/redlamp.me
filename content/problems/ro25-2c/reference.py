import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    t = data[0]
    idx = 1
    out = []
    for _ in range(t):
        n = data[idx]
        m = data[idx + 1]
        idx += 2
        adj = [[] for _ in range(n + 1)]
        for _ in range(n - 1):
            u = data[idx]
            v = data[idx + 1]
            idx += 2
            adj[u].append(v)
            adj[v].append(u)

        cand_u = [0] * m
        cand_v = [0] * m
        for i in range(m):
            cand_u[i] = data[idx]
            cand_v[i] = data[idx + 1]
            idx += 2

        parent = [0] * (n + 1)
        depth = [0] * (n + 1)
        order = [1]
        for u in order:
            p = parent[u]
            for v in adj[u]:
                if v != p:
                    parent[v] = u
                    depth[v] = depth[u] + 1
                    order.append(v)

        size = [1] * (n + 1)
        size[0] = 0
        heavy = [0] * (n + 1)
        for u in reversed(order):
            p = parent[u]
            if p:
                size[p] += size[u]
                if size[u] > size[heavy[p]]:
                    heavy[p] = u

        head = [0] * (n + 1)
        tin = [0] * (n + 1)
        tout = [0] * (n + 1)
        timer = 0
        stack = [1]
        head[1] = 1
        while stack:
            u = stack.pop()
            if u > 0:
                timer += 1
                tin[u] = timer
                stack.append(-u)
                p = parent[u]
                hv = heavy[u]
                for v in adj[u]:
                    if v != p and v != hv:
                        head[v] = v
                        stack.append(v)
                if hv:
                    head[hv] = head[u]
                    stack.append(hv)
            else:
                tout[-u] = timer

        by_lca = [[] for _ in range(n + 1)]
        for i in range(m):
            u = cand_u[i]
            v = cand_v[i]
            a, b = u, v
            while head[a] != head[b]:
                if depth[head[a]] < depth[head[b]]:
                    a, b = b, a
                a = parent[head[a]]
            w = a if depth[a] < depth[b] else b
            by_lca[w].append((u, v))

        bit = [0] * (n + 2)
        ans = 0
        for w in reversed(order):
            for u, v in by_lca[w]:
                s1 = 0
                pos = tin[u]
                while pos > 0:
                    s1 += bit[pos]
                    pos -= pos & -pos
                if s1:
                    continue
                s2 = 0
                pos = tin[v]
                while pos > 0:
                    s2 += bit[pos]
                    pos -= pos & -pos
                if s2:
                    continue
                ans += 1
                pos = tin[w]
                while pos <= n:
                    bit[pos] += 1
                    pos += pos & -pos
                pos = tout[w] + 1
                while pos <= n:
                    bit[pos] -= 1
                    pos += pos & -pos
                break
        out.append(str(ans))
    sys.stdout.write("\n".join(out) + "\n")


solve()
