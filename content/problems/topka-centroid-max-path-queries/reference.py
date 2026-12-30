import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    q = int(data[1])
    val = [int(x) for x in data[2 : n + 2]]
    pos = n + 2
    adj: list[list[int]] = [[] for _ in range(n)]
    for _ in range(n - 1):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        adj[v].append(u)
    q_at: list[list[tuple[int, int]]] = [[] for _ in range(n)]
    ans = [0] * q
    for qi in range(q):
        v = int(data[pos])
        x = int(data[pos + 1])
        pos += 2
        ans[qi] = val[v]
        q_at[v].append((x, qi))

    neg_inf = -(10**18)
    removed = bytearray(n)
    parent = [-1] * n
    sub = [0] * n
    tasks = [0]
    while tasks:
        start = tasks.pop()
        order = [start]
        parent[start] = -1
        for u in order:
            sub[u] = 1
            for v in adj[u]:
                if v != parent[u] and not removed[v]:
                    parent[v] = u
                    order.append(v)
        comp_sz = len(order)
        if comp_sz <= 1:
            continue
        half = comp_sz // 2
        c = start
        for u in reversed(order):
            p = parent[u]
            if p != -1:
                sub[p] += sub[u]
            mx = comp_sz - sub[u]
            for v in adj[u]:
                if v != p and not removed[v] and sub[v] > mx:
                    mx = sub[v]
            if mx <= half:
                c = u

        b1 = [0]
        b1_br = [-1]
        b2 = [neg_inf]
        branches: list[list[tuple[int, int, int]]] = []
        for nb in adj[c]:
            if removed[nb]:
                continue
            bi = len(branches)
            nodes: list[tuple[int, int, int]] = []
            st = [(nb, c, 1, val[nb])]
            while st:
                u, pu, d, s_u = st.pop()
                nodes.append((u, d, s_u))
                while len(b1) <= d:
                    b1.append(neg_inf)
                    b1_br.append(-2)
                    b2.append(neg_inf)
                if s_u > b1[d]:
                    if b1_br[d] != bi:
                        b2[d] = b1[d]
                    b1[d] = s_u
                    b1_br[d] = bi
                elif b1_br[d] != bi and s_u > b2[d]:
                    b2[d] = s_u
                for v in adj[u]:
                    if v != pu and not removed[v]:
                        st.append((v, u, d + 1, s_u + val[v]))
            branches.append(nodes)

        max_d = len(b1) - 1
        for d in range(1, max_d + 1):
            cands = [(b1[d - 1], b1_br[d - 1]), (b2[d - 1], -3), (b1[d], b1_br[d]), (b2[d], -4)]
            best_v, best_b, sec_v = neg_inf, -2, neg_inf
            for cv, cb in cands:
                if cv > best_v:
                    if cb != best_b:
                        sec_v = best_v
                    best_v, best_b = cv, cb
                elif cb != best_b and cv > sec_v:
                    sec_v = cv
            b1[d], b1_br[d], b2[d] = best_v, best_b, sec_v

        for x, qi in q_at[c]:
            lim = x - 1 if x - 1 < max_d else max_d
            cand = val[c] + b1[lim]
            if cand > ans[qi]:
                ans[qi] = cand
        for bi, nodes in enumerate(branches):
            for u, d, s_u in nodes:
                for x, qi in q_at[u]:
                    rem = x - d - 1
                    if rem < 0:
                        continue
                    lim = rem if rem < max_d else max_d
                    other = b2[lim] if b1_br[lim] == bi else b1[lim]
                    if other > neg_inf:
                        cand = s_u + val[c] + other
                        if cand > ans[qi]:
                            ans[qi] = cand

        removed[c] = 1
        for nb in adj[c]:
            if not removed[nb]:
                tasks.append(nb)
    sys.stdout.write("\n".join(str(x) for x in ans) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 15_000)
    q = r.Int(1, 15_000)
    for _ in range(n):
        r.Signed(-10**6, 10**6)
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
        r.Int(1, n)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(vals: list[int], edges: list[tuple[int, int]], qs: list[tuple[int, int]]) -> str:
        lines = [f"{len(vals)} {len(qs)}", " ".join(str(x) for x in vals)]
        lines.extend(f"{u} {v}" for u, v in edges)
        lines.extend(f"{v} {x}" for v, x in qs)
        return Lines(lines)

    return [
        pack([-10], [], [(0, 1)]),
        pack([-5, -2, -8], [(0, 1), (1, 2)], [(0, 3), (1, 3), (2, 1)]),
        pack([10, -2, 10], [(0, 1), (1, 2)], [(0, 1), (0, 2), (0, 3)]),
        pack([1, 2, 3, 4], [(0, 1), (0, 2), (0, 3)], [(1, 2), (1, 3), (0, 2)]),
        pack([Between(random, -20, 20) for _ in range(40)], [(Between(random, 0, i - 1), i) for i in range(1, 40)], [(Between(random, 0, 39), Between(random, 1, 15)) for _ in range(50)]),
        pack([1000] * 5000, [(i, i + 1) for i in range(4999)], [(0, 5000), (2500, 10), (4999, 100)]),
        pack([Between(random, -10**6, 10**6) for _ in range(5000)], [(0, i) for i in range(1, 5000)], [(i, 3) for i in range(1, 2000)]),
        pack([Between(random, -100, 100) for _ in range(5000)], [(Between(random, 0, i - 1), i) for i in range(1, 5000)], [(Between(random, 0, 4999), Between(random, 1, 20)) for _ in range(4000)]),
        pack([-(10**6)] * 3000, [(i, i + 1) for i in range(2999)], [(i, 3000) for i in range(1000)]),
        pack([Between(random, -50, 50) for _ in range(4000)], [(i // 2, i + 1) for i in range(3999)], [(Between(random, 0, 3999), Between(random, 1, 10)) for _ in range(3000)]),
    ]
