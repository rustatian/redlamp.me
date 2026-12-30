import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    q = int(data[1])
    adj: list[list[int]] = [[] for _ in range(n)]
    pos = 2
    for _ in range(n - 1):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        adj[v].append(u)

    parent = [-1] * n
    depth = [0] * n
    order = [0]
    for u in order:
        for v in adj[u]:
            if v == parent[u]:
                continue
            parent[v] = u
            depth[v] = depth[u] + 1
            order.append(v)

    sub = [1] * n
    heavy = [-1] * n
    for u in reversed(order):
        best = 0
        for v in adj[u]:
            if v == parent[u]:
                continue
            sub[u] += sub[v]
            if sub[v] > best:
                best = sub[v]
                heavy[u] = v

    head = [0] * n
    st = [(0, 0)]
    while st:
        u, h = st.pop()
        head[u] = h
        hv = heavy[u]
        for v in adj[u]:
            if v != parent[u] and v != hv:
                st.append((v, v))
        if hv != -1:
            st.append((hv, h))

    out: list[str] = []
    for _ in range(q):
        a = int(data[pos])
        b = int(data[pos + 1])
        pos += 2
        ua, ub = a, b
        while head[ua] != head[ub]:
            if depth[head[ua]] < depth[head[ub]]:
                ua, ub = ub, ua
            ua = parent[head[ua]]
        w = ua if depth[ua] < depth[ub] else ub
        out.append(str(depth[a] + depth[b] - 2 * depth[w]))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 30_000)
    q = r.Int(1, 30_000)
    p = list(range(n))
    def find(x: int) -> int:
        while p[x] != x:
            p[x] = p[p[x]]
            x = p[x]
        return x
    for _ in range(n - 1):
        u = r.Int(0, n - 1)
        v = r.Int(0, n - 1)
        ru, rv = find(u), find(v)
        Need(ru != rv)
        p[rv] = ru
    for _ in range(q):
        r.Int(0, n - 1)
        r.Int(0, n - 1)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(n: int, edges: list[tuple[int, int]], qs: list[tuple[int, int]]) -> str:
        lines = [f"{n} {len(qs)}"]
        lines.extend(f"{u} {v}" for u, v in edges)
        lines.extend(f"{u} {v}" for u, v in qs)
        return Lines(lines)

    return [
        pack(1, [], [(0, 0), (0, 0)]),
        pack(3, [(0, 1), (0, 2)], [(1, 2), (1, 1), (0, 2)]),
        pack(7, [(0, 1), (1, 2), (2, 3), (0, 4), (4, 5), (5, 6)], [(3, 6), (2, 5), (1, 6)]),
        pack(50, [(Between(random, 0, i - 1), i) for i in range(1, 50)], [(Between(random, 0, 49), Between(random, 0, 49)) for _ in range(50)]),
        pack(15_000, [(i, i + 1) for i in range(14_999)], [(0, 14_999)] * 10_000),
        pack(10_000, [(0, i) for i in range(1, 10_000)], [(i, i + 1) for i in range(1, 5000)]),
        pack(10_000, [(Between(random, 0, i - 1), i) for i in range(1, 10_000)], [(Between(random, 0, 9999), Between(random, 0, 9999)) for _ in range(10_000)]),
        pack(8000, [(i, i + 1) for i in range(4000)] + [(0, 4001)] + [(i, i + 1) for i in range(4001, 7999)], [(4000, 7999)] * 5000),
        pack(5000, [(i // 2, i + 1) for i in range(4999)], [(Between(random, 0, 4999), Between(random, 0, 4999)) for _ in range(5000)]),
        pack(2000, [(i, i + 1) for i in range(1999)], [(0, 1999), (500, 1500), (1999, 0)]),
    ]
