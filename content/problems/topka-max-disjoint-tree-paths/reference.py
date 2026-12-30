import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    m = int(data[1])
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
    tin = [0] * n
    tout = [0] * n
    timer = 0
    st = [(0, 0, 0)]
    while st:
        u, h, state = st.pop()
        if state == 1:
            tout[u] = timer - 1
            continue
        head[u] = h
        tin[u] = timer
        timer += 1
        st.append((u, h, 1))
        hv = heavy[u]
        for v in adj[u]:
            if v != parent[u] and v != hv:
                st.append((v, v, 0))
        if hv != -1:
            st.append((hv, h, 0))

    buckets: list[list[tuple[int, int]]] = [[] for _ in range(n)]
    for _ in range(m):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
        ua, ub = u, v
        while head[ua] != head[ub]:
            if depth[head[ua]] < depth[head[ub]]:
                ua, ub = ub, ua
            ua = parent[head[ua]]
        w = ua if depth[ua] < depth[ub] else ub
        buckets[w].append((u, v))

    bit = [0] * (n + 2)

    def add(i: int, d: int) -> None:
        while i <= n:
            bit[i] += d
            i += i & -i

    def pref(i: int) -> int:
        s = 0
        while i > 0:
            s += bit[i]
            i -= i & -i
        return s

    taken = 0
    for w in reversed(order):
        for u, v in buckets[w]:
            if pref(tin[u] + 1) == 0 and pref(tin[v] + 1) == 0:
                taken += 1
                add(tin[w] + 1, 1)
                add(tout[w] + 2, -1)
                break
    sys.stdout.write(f"{taken}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 25_000)
    m = r.Int(0, 25_000)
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
    for _ in range(m):
        r.Int(0, n - 1)
        r.Int(0, n - 1)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(n: int, edges: list[tuple[int, int]], pairs: list[tuple[int, int]]) -> str:
        lines = [f"{n} {len(pairs)}"]
        lines.extend(f"{u} {v}" for u, v in edges)
        lines.extend(f"{u} {v}" for u, v in pairs)
        return Lines(lines)

    return [
        pack(1, [], []),
        pack(1, [], [(0, 0), (0, 0)]),
        pack(5, [(0, 1), (0, 2), (1, 3), (2, 4)], [(1, 3), (2, 4), (3, 4)]),
        pack(7, [(0, 1), (0, 2), (1, 3), (1, 4), (2, 5), (2, 6)], [(3, 4), (5, 6), (0, 0), (3, 6)]),
        pack(50, [(Between(random, 0, i - 1), i) for i in range(1, 50)], [(Between(random, 0, 49), Between(random, 0, 49)) for _ in range(40)]),
        pack(10_000, [(i, i + 1) for i in range(9999)], [(i, i + 1) for i in range(0, 9998, 2)]),
        pack(10_000, [(i, i + 1) for i in range(9999)], [(0, 9999)] * 5000),
        pack(10_000, [(0, i) for i in range(1, 10_000)], [(i, i + 1) for i in range(1, 5000)]),
        pack(8000, [(Between(random, 0, i - 1), i) for i in range(1, 8000)], [(Between(random, 0, 7999), Between(random, 0, 7999)) for _ in range(8000)]),
        pack(3000, [(i // 2, i + 1) for i in range(2999)], [(i, i) for i in range(3000)]),
    ]
