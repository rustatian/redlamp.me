import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, m = data[0], data[1]
    edges = []
    pos = 2
    for idx in range(m):
        u, v, w = data[pos], data[pos + 1], data[pos + 2]
        pos += 3
        edges.append((w, u, v, idx))

    if m == 0:
        return

    parent_dsu = list(range(n + 1))
    size_dsu = [1] * (n + 1)

    def find(x: int) -> int:
        root = x
        while parent_dsu[root] != root:
            root = parent_dsu[root]
        while parent_dsu[x] != root:
            nxt = parent_dsu[x]
            parent_dsu[x] = root
            x = nxt
        return root

    edges_sorted = sorted(edges)
    adj: list[list[tuple[int, int]]] = [[] for _ in range(n + 1)]
    in_mst = [False] * m
    mst_weight = 0
    used = 0

    for w, u, v, idx in edges_sorted:
        ru = find(u)
        rv = find(v)
        if ru != rv:
            if size_dsu[ru] < size_dsu[rv]:
                ru, rv = rv, ru
            parent_dsu[rv] = ru
            size_dsu[ru] += size_dsu[rv]
            mst_weight += w
            in_mst[idx] = True
            adj[u].append((v, w))
            adj[v].append((u, w))
            used += 1
            if used == n - 1:
                break

    log = max(1, (n - 1).bit_length())
    up = [[0] * (n + 1) for _ in range(log)]
    mx = [[0] * (n + 1) for _ in range(log)]
    depth = [0] * (n + 1)

    # Iterative traversal avoids RecursionError on deep trees.
    stack = [1]
    visited = [False] * (n + 1)
    visited[1] = True
    up0 = up[0]
    mx0 = mx[0]
    while stack:
        u = stack.pop()
        du = depth[u] + 1
        for v, w in adj[u]:
            if not visited[v]:
                visited[v] = True
                depth[v] = du
                up0[v] = u
                mx0[v] = w
                stack.append(v)

    for k in range(1, log):
        up_prev, up_cur = up[k - 1], up[k]
        mx_prev, mx_cur = mx[k - 1], mx[k]
        for v in range(1, n + 1):
            mid = up_prev[v]
            up_cur[v] = up_prev[mid]
            a_w = mx_prev[v]
            b_w = mx_prev[mid]
            mx_cur[v] = a_w if a_w >= b_w else b_w

    def max_on_path(u: int, v: int) -> int:
        res = 0
        if depth[u] < depth[v]:
            u, v = v, u
        diff = depth[u] - depth[v]
        bit = 0
        while diff:
            if diff & 1:
                w = mx[bit][u]
                if w > res:
                    res = w
                u = up[bit][u]
            diff >>= 1
            bit += 1
        if u == v:
            return res
        for k in range(log - 1, -1, -1):
            if up[k][u] != up[k][v]:
                w1 = mx[k][u]
                w2 = mx[k][v]
                if w1 > res:
                    res = w1
                if w2 > res:
                    res = w2
                u = up[k][u]
                v = up[k][v]
        w1 = mx[0][u]
        w2 = mx[0][v]
        if w1 > res:
            res = w1
        if w2 > res:
            res = w2
        return res

    ans = [0] * m
    for w, u, v, idx in edges:
        if in_mst[idx]:
            ans[idx] = mst_weight
        else:
            ans[idx] = mst_weight - max_on_path(u, v) + w

    sys.stdout.write("\n".join(map(str, ans)) + "\n")


solve()
