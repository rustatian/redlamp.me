import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    q = int(data[1])
    size = 1
    while size < n:
        size <<= 1
    h = size.bit_length() - 1
    tree = [0] * (16 * size)
    lazy = [7] * size
    pos = 2
    for i in range(n):
        v = int(data[pos + i])
        tree[((size + i) << 3) + v] = 1
    pos += n
    for i in range(size - 1, 0, -1):
        b0 = i << 3
        bl = (i << 1) << 3
        br = ((i << 1) | 1) << 3
        for c in range(8):
            tree[b0 + c] = tree[bl + c] + tree[br + c]

    def apply(p: int, mask: int) -> None:
        if mask == 7:
            return
        base = p << 3
        nxt = [0, 0, 0, 0, 0, 0, 0, 0]
        for c in range(8):
            cnt = tree[base + c]
            if cnt:
                nxt[c & mask] += cnt
        for c in range(8):
            tree[base + c] = nxt[c]
        if p < size:
            lazy[p] &= mask

    def push(p: int) -> None:
        for s in range(h, 0, -1):
            i = p >> s
            lm = lazy[i]
            if lm != 7:
                apply(i << 1, lm)
                apply((i << 1) | 1, lm)
                lazy[i] = 7

    def pull(p: int) -> None:
        while p > 1:
            p >>= 1
            b0 = p << 3
            bl = (p << 1) << 3
            br = ((p << 1) | 1) << 3
            lm = lazy[p]
            if lm == 7:
                for c in range(8):
                    tree[b0 + c] = tree[bl + c] + tree[br + c]
            else:
                nxt = [0, 0, 0, 0, 0, 0, 0, 0]
                for c in range(8):
                    nxt[c & lm] += tree[bl + c] + tree[br + c]
                for c in range(8):
                    tree[b0 + c] = nxt[c]

    out: list[str] = []
    for _ in range(q):
        op = int(data[pos])
        l = int(data[pos + 1])
        r = int(data[pos + 2]) + 1
        if op == 1:
            mask = int(data[pos + 3])
            pos += 4
            if mask != 7:
                l0, r0 = l + size, r + size
                push(l0)
                push(r0 - 1)
                a, b = l0, r0
                while a < b:
                    if a & 1:
                        apply(a, mask)
                        a += 1
                    if b & 1:
                        b -= 1
                        apply(b, mask)
                    a >>= 1
                    b >>= 1
                pull(l0)
                pull(r0 - 1)
        else:
            pos += 3
            a, b = l + size, r + size
            push(a)
            push(b - 1)
            zeros = 0
            while a < b:
                if a & 1:
                    zeros += tree[a << 3]
                    a += 1
                if b & 1:
                    b -= 1
                    zeros += tree[b << 3]
                a >>= 1
                b >>= 1
            out.append(str(zeros))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 25_000)
    q = r.Int(1, 25_000)
    for _ in range(n):
        r.Int(0, 7)
    for _ in range(q):
        op = r.Int(1, 2)
        l = r.Int(0, n - 1)
        r.Int(l, n - 1)
        if op == 1:
            r.Int(0, 7)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(d: list[int], ops: list[str]) -> str:
        return Lines([f"{len(d)} {len(ops)}", " ".join(str(x) for x in d)] + ops)

    def rand_ops(n: int, q: int) -> list[str]:
        out = []
        for _ in range(q):
            l = Between(random, 0, n - 1)
            r = Between(random, l, n - 1)
            if Between(random, 0, 1) == 0:
                out.append(f"1 {l} {r} {Between(random, 0, 7)}")
            else:
                out.append(f"2 {l} {r}")
        return out

    return [
        pack([7], ["2 0 0", "1 0 0 0", "2 0 0"]),
        pack([1, 2, 4, 7], ["1 0 3 6", "2 0 3", "1 0 3 5", "2 0 3", "1 0 3 3", "2 0 3"]),
        pack([0, 0, 0, 0], ["1 0 3 7", "2 0 3", "1 1 2 0", "2 0 3"]),
        pack([Between(random, 0, 7) for _ in range(50)], rand_ops(50, 120)),
        pack([Between(random, 0, 7) for _ in range(5000)], rand_ops(5000, 3000)),
        pack([7] * 8000, ["1 0 7999 6", "1 0 7999 5", "2 0 7999", "1 0 7999 3", "2 0 7999"]),
        pack([i % 8 for i in range(10_000)], ["2 0 9999", "1 100 9900 4", "2 0 9999"] * 300),
        pack([Between(random, 0, 7) for _ in range(10_000)], rand_ops(10_000, 4000)),
        pack([5, 6] * 3000, ["1 0 5999 3", "2 0 5999", "1 0 5999 0", "2 0 5999"]),
        pack([4] * 4000, ["2 0 3999"] * 2000),
    ]
