import sys
from collections import deque


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    k = int(data[1])
    s = int(data[2])
    t = int(data[3])
    pos = 4
    routes: list[list[int]] = []
    station_routes: list[list[int]] = [[] for _ in range(n)]
    for ri in range(k):
        ln = int(data[pos])
        pos += 1
        st_list = [int(x) for x in data[pos : pos + ln]]
        pos += ln
        routes.append(st_list)
        for v in st_list:
            station_routes[v].append(ri)

    if s == t:
        sys.stdout.write("0\n")
        return

    dist = [-1] * n
    used_route = bytearray(k)
    dist[s] = 0
    q = deque([s])
    while q:
        u = q.popleft()
        nd = dist[u] + 1
        for ri in station_routes[u]:
            if used_route[ri]:
                continue
            used_route[ri] = 1
            for v in routes[ri]:
                if dist[v] == -1:
                    if v == t:
                        sys.stdout.write(f"{nd}\n")
                        return
                    dist[v] = nd
                    q.append(v)
    sys.stdout.write("-1\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 50_000)
    k = r.Int(0, 50_000)
    r.Int(0, n - 1)
    r.Int(0, n - 1)
    total = 0
    for _ in range(k):
        ln = r.Int(1, 100_000)
        total += ln
        Need(total <= 100_000)
        for _ in range(ln):
            r.Int(0, n - 1)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(n: int, s: int, t: int, routes: list[list[int]]) -> str:
        lines = [f"{n} {len(routes)} {s} {t}"]
        for rt in routes:
            lines.append(f"{len(rt)} " + " ".join(str(x) for x in rt))
        return Lines(lines)

    return [
        pack(1, 0, 0, []),
        pack(3, 0, 0, []),
        pack(3, 0, 2, []),
        pack(5, 0, 4, [[0, 1, 2], [2, 3, 4]]),
        pack(6, 0, 5, [[0, 1], [2, 3], [4, 5]]),
        pack(10, 0, 9, [[0, 1, 2], [2, 3, 4], [4, 5, 6], [6, 7, 8], [8, 9]]),
        pack(50_000, 0, 49_999, [list(range(49_999)), [49_998, 49_999]]),
        pack(20_000, 0, 19_999, [[i, i + 1] for i in range(19_999)]),
        pack(1000, 0, 999, [[Between(random, 0, 999) for _ in range(10)] for _ in range(200)]),
        pack(5000, 0, 4999, [[0, 100], [100, 200], [i for i in range(5000)]]),
    ]
