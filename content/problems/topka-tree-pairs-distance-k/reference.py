import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    k = int(data[1])
    adj: list[list[int]] = [[] for _ in range(n)]
    pos = 2
    for _ in range(n - 1):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        adj[v].append(u)

    removed = bytearray(n)
    parent = [-1] * n
    sub = [0] * n
    tasks = [0]
    total = 0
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
        if comp_sz <= k:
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

        cnt: dict[int, int] = {0: 1}
        for nb in adj[c]:
            if removed[nb]:
                continue
            br = [(nb, c, 1)]
            dists: list[int] = []
            while br:
                u, pu, d = br.pop()
                if d <= k:
                    dists.append(d)
                    for v in adj[u]:
                        if v != pu and not removed[v]:
                            br.append((v, u, d + 1))
            for d in dists:
                total += cnt.get(k - d, 0)
            for d in dists:
                cnt[d] = cnt.get(d, 0) + 1

        removed[c] = 1
        for nb in adj[c]:
            if not removed[nb]:
                tasks.append(nb)
    sys.stdout.write(f"{total}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 20_000)
    r.Int(1, n)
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
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(n: int, k: int, edges: list[tuple[int, int]]) -> str:
        lines = [f"{n} {k}"]
        lines.extend(f"{u} {v}" for u, v in edges)
        return Lines(lines)

    return [
        pack(1, 1, []),
        pack(2, 1, [(0, 1)]),
        pack(4, 3, [(0, 1), (1, 2), (2, 3)]),
        pack(6, 2, [(0, i) for i in range(1, 6)]),
        pack(30, 4, [(Between(random, 0, i - 1), i) for i in range(1, 30)]),
        pack(10_000, 1, [(i, i + 1) for i in range(9999)]),
        pack(10_000, 500, [(i, i + 1) for i in range(9999)]),
        pack(10_000, 2, [(0, i) for i in range(1, 10_000)]),
        pack(8000, 5, [(Between(random, 0, i - 1), i) for i in range(1, 8000)]),
        pack(5000, 10, [(i // 2, i + 1) for i in range(4999)]),
    ]
