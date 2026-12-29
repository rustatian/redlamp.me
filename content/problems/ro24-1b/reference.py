import sys


def solve_case(n: int, s: str, adj: list[list[int]], t: str) -> str:
    m = len(t)
    if m == 1:
        return ":)" if t[0] in s else ":("

    parent = [-1] * n
    order = [0]
    for v in order:
        p = parent[v]
        for u in adj[v]:
            if u != p:
                parent[u] = v
                order.append(u)

    up = [0] * n
    down = [0] * n
    for v in reversed(order):
        ch = s[v]
        best_up = 0
        best_down = 0
        p = parent[v]
        for u in adj[v]:
            if u == p:
                continue
            uu = up[u]
            du = down[u]
            p1 = best_up + (1 if best_up < m and ch == t[best_up] else 0)
            if p1 + du >= m:
                return ":)"
            p2 = uu + (1 if uu < m and ch == t[uu] else 0)
            if p2 + best_down >= m:
                return ":)"
            if uu > best_up:
                best_up = uu
            if du > best_down:
                best_down = du

        uv = best_up + (1 if best_up < m and ch == t[best_up] else 0)
        dv = best_down + (1 if best_down < m and ch == t[m - 1 - best_down] else 0)
        if uv >= m or dv >= m:
            return ":)"
        up[v] = uv
        down[v] = dv

    return ":("


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    q = int(data[0])
    idx = 1
    out = []
    for _ in range(q):
        n = int(data[idx])
        s = data[idx + 1].decode()
        idx += 2
        adj: list[list[int]] = [[] for _ in range(n)]
        for _ in range(n - 1):
            u = int(data[idx]) - 1
            v = int(data[idx + 1]) - 1
            idx += 2
            adj[u].append(v)
            adj[v].append(u)
        t = data[idx].decode()
        idx += 1
        out.append(solve_case(n, s, adj, t))
    sys.stdout.write("\n".join(out) + "\n")


solve()
