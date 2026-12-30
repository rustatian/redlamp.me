import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    q = int(data[1])
    size = 1
    while size < n:
        size <<= 1
    h = size.bit_length() - 1
    tree = [0] * (2 * size)
    length = [1] * (2 * size)
    lazy = [0] * size
    pos = 2
    for i in range(n):
        tree[size + i] = int(data[pos + i])
    pos += n
    for i in range(size - 1, 0, -1):
        tree[i] = tree[i << 1] + tree[(i << 1) | 1]
        length[i] = length[i << 1] + length[(i << 1) | 1]

    def apply(p: int, val: int) -> None:
        tree[p] += val * length[p]
        if p < size:
            lazy[p] += val

    def push(p: int) -> None:
        for s in range(h, 0, -1):
            i = p >> s
            d = lazy[i]
            if d:
                apply(i << 1, d)
                apply((i << 1) | 1, d)
                lazy[i] = 0

    def pull(p: int) -> None:
        while p > 1:
            p >>= 1
            tree[p] = tree[p << 1] + tree[(p << 1) | 1] + lazy[p] * length[p]

    out: list[str] = []
    for _ in range(q):
        op = int(data[pos])
        l = int(data[pos + 1])
        r = int(data[pos + 2]) + 1
        if op == 1:
            val = int(data[pos + 3])
            pos += 4
            l0, r0 = l + size, r + size
            push(l0)
            push(r0 - 1)
            a, b = l0, r0
            while a < b:
                if a & 1:
                    apply(a, val)
                    a += 1
                if b & 1:
                    b -= 1
                    apply(b, val)
                a >>= 1
                b >>= 1
            pull(l0)
            pull(r0 - 1)
        else:
            pos += 3
            a, b = l + size, r + size
            push(a)
            push(b - 1)
            res = 0
            while a < b:
                if a & 1:
                    res += tree[a]
                    a += 1
                if b & 1:
                    b -= 1
                    res += tree[b]
                a >>= 1
                b >>= 1
            out.append(str(res))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 30_000)
    q = r.Int(1, 30_000)
    for _ in range(n):
        r.Signed(-10**6, 10**6)
    for _ in range(q):
        op = r.Int(1, 2)
        l = r.Int(0, n - 1)
        r.Int(l, n - 1)
        if op == 1:
            r.Signed(-10**6, 10**6)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(a: list[int], ops: list[str]) -> str:
        return Lines([f"{len(a)} {len(ops)}", " ".join(str(x) for x in a)] + ops)

    def rand_ops(n: int, q: int) -> list[str]:
        out = []
        for _ in range(q):
            l = Between(random, 0, n - 1)
            r = Between(random, l, n - 1)
            if Between(random, 0, 1) == 0:
                out.append(f"1 {l} {r} {Between(random, -10**6, 10**6)}")
            else:
                out.append(f"2 {l} {r}")
        return out

    return [
        pack([0], ["2 0 0", "1 0 0 -1000000", "2 0 0"]),
        pack([1, -1, 1, -1], ["1 0 3 5", "2 0 3", "1 1 2 -10", "2 1 2"]),
        pack([10] * 8, ["1 0 7 3", "1 2 5 -4", "2 0 7", "2 2 5", "2 0 1"]),
        pack([Between(random, -100, 100) for _ in range(40)], rand_ops(40, 100)),
        pack([Between(random, -10**6, 10**6) for _ in range(5000)], rand_ops(5000, 5000)),
        pack([10**6] * 10_000, ["1 0 9999 1000000"] * 2000 + ["2 0 9999"] * 2000),
        pack([-(10**6)] * 10_000, ["1 1 9998 -1000000"] * 1000 + ["2 0 9999"] * 1000),
        pack([Between(random, -1000, 1000) for _ in range(15_000)], rand_ops(15_000, 6000)),
        pack([0] * 5000, [f"1 {i} {4999} 1" for i in range(2500)] + ["2 0 4999"]),
        pack([i for i in range(8000)], ["2 0 7999", "1 100 7900 500", "2 0 7999"]),
    ]
