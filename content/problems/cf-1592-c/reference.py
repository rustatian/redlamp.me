import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    t = data[0]
    pos = 1
    out = []

    for _ in range(t):
        n, k = data[pos], data[pos + 1]
        pos += 2
        a = [0] * (n + 1)
        total = 0
        for i in range(1, n + 1):
            val = data[pos]
            pos += 1
            a[i] = val
            total ^= val

        adj: list[list[int]] = [[] for _ in range(n + 1)]
        for _ in range(n - 1):
            u, v = data[pos], data[pos + 1]
            pos += 2
            adj[u].append(v)
            adj[v].append(u)

        if total == 0:
            out.append("YES")
            continue
        if k < 3:
            out.append("NO")
            continue

        # Iterative DFS builds parent links and discovery order without recursion.
        parent = [0] * (n + 1)
        parent[1] = -1
        order = []
        stack = [1]
        while stack:
            u = stack.pop()
            order.append(u)
            pu = parent[u]
            for v in adj[u]:
                if v != pu:
                    parent[v] = u
                    stack.append(v)

        sub = a
        cuts = 0
        for v in reversed(order):
            if v == 1:
                continue
            if sub[v] == total:
                cuts += 1
                if cuts == 2:
                    break
            else:
                sub[parent[v]] ^= sub[v]

        out.append("YES" if cuts >= 2 else "NO")

    sys.stdout.write("\n".join(out) + "\n")


solve()
