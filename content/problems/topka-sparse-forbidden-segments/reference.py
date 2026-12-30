import sys


def main() -> None:
    data = sys.stdin.read().split()
    m = int(data[0])
    k = int(data[1])
    by_r: dict[int, int] = {}
    pos = 2
    for _ in range(k):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
        if u > by_r.get(v, 0):
            by_r[v] = u

    def add_range(lo: int, hi: int, cur_l: int) -> int:
        a = lo if lo > cur_l + 1 else cur_l + 1
        if a > hi:
            return 0
        return (hi - a + 1) * (a + hi - 2 * cur_l) // 2

    cur_l = 0
    prev_r = 1
    ans = 0
    for v in sorted(by_r):
        ans += add_range(prev_r, v - 1, cur_l)
        if by_r[v] > cur_l:
            cur_l = by_r[v]
        prev_r = v
    ans += add_range(prev_r, m, cur_l)
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    m = r.Int(1, 10**9)
    k = r.Int(0, 50_000)
    for _ in range(k):
        u = r.Int(1, m)
        v = r.Int(u, m)
        Need(u <= v)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(m: int, pairs: list[tuple[int, int]]) -> str:
        return Lines([f"{m} {len(pairs)}"] + [f"{u} {v}" for u, v in pairs])

    def rand_pairs(m: int, k: int) -> list[tuple[int, int]]:
        out: list[tuple[int, int]] = []
        for _ in range(k):
            a = Between(random, 1, m)
            b = Between(random, a, m)
            out.append((a, b))
        return out

    return [
        pack(1, []),
        pack(1, [(1, 1)]),
        pack(10**9, []),
        pack(10**9, [(1, 10**9)]),
        pack(10**9, [(500_000_000, 500_000_000)]),
        pack(100, [(i, i) for i in range(1, 101)]),
        pack(10, rand_pairs(10, 15)),
        pack(1000, rand_pairs(1000, 200)),
        pack(10**9, rand_pairs(10**9, 5000)),
        pack(10**6, rand_pairs(10**6, 15_000)),
        pack(20, [(1, 5), (2, 4), (3, 10), (1, 10), (15, 16)]),
        pack(10**9, [(i * 1000, i * 1000 + 500) for i in range(1, 1000)]),
    ]
