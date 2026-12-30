import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    m = int(data[1])
    q = int(data[2])
    pos = 3
    u_arr = [0] * m
    v_arr = [0] * m
    for i in range(m):
        u_arr[i] = int(data[pos])
        v_arr[i] = int(data[pos + 1])
        pos += 2
    del_order = [int(data[pos + j]) for j in range(q)]
    removed = bytearray(m)
    for idx in del_order:
        removed[idx] = 1

    parent = list(range(n))
    size = [1] * n
    comps = n

    def union(a: int, b: int) -> None:
        nonlocal comps
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        while parent[b] != b:
            parent[b] = parent[parent[b]]
            b = parent[b]
        if a != b:
            if size[a] < size[b]:
                a, b = b, a
            parent[b] = a
            size[a] += size[b]
            comps -= 1

    for i in range(m):
        if not removed[i]:
            union(u_arr[i], v_arr[i])

    ans = [0] * q
    for j in range(q - 1, -1, -1):
        ans[j] = comps
        idx = del_order[j]
        union(u_arr[idx], v_arr[idx])
    sys.stdout.write("\n".join(str(x) for x in ans) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 50_000)
    m = r.Int(1, 80_000)
    q = r.Int(1, m)
    for _ in range(m):
        r.Int(0, n - 1)
        r.Int(0, n - 1)
    seen = bytearray(m)
    for _ in range(q):
        idx = r.Int(0, m - 1)
        Need(seen[idx] == 0)
        seen[idx] = 1
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(n: int, edges: list[tuple[int, int]], dels: list[int]) -> str:
        lines = [f"{n} {len(edges)} {len(dels)}"]
        lines.extend(f"{u} {v}" for u, v in edges)
        lines.append(" ".join(str(x) for x in dels))
        return Lines(lines)

    def shuffle_idx(m: int) -> list[int]:
        arr = list(range(m))
        for i in range(m - 1, 0, -1):
            j = Between(random, 0, i)
            arr[i], arr[j] = arr[j], arr[i]
        return arr

    return [
        pack(1, [(0, 0)], [0]),
        pack(2, [(0, 1)], [0]),
        pack(4, [(0, 1), (1, 2), (2, 3)], [1, 0, 2]),
        pack(4, [(0, 1), (1, 2), (2, 3), (0, 3)], [0, 2, 1, 3]),
        pack(10, [(i, i + 1) for i in range(9)], [4, 2, 7]),
        pack(50, [(Between(random, 0, 49), Between(random, 0, 49)) for _ in range(80)], shuffle_idx(80)[:40]),
        pack(5000, [(i, i + 1) for i in range(4999)], shuffle_idx(4999)),
        pack(10_000, [(i, i + 1) for i in range(9999)], list(range(0, 9999, 2))),
        pack(2000, [(Between(random, 0, 1999), Between(random, 0, 1999)) for _ in range(5000)], shuffle_idx(5000)),
        pack(10_000, [(0, i) for i in range(1, 10_000)], list(range(9999))),
    ]
