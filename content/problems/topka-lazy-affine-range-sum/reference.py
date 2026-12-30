import sys

MOD = 1_000_000_007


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
    lazy_m = [1] * size
    lazy_a = [0] * size
    pos = 2
    for i in range(n):
        tree[size + i] = int(data[pos + i]) % MOD
    pos += n
    for i in range(size - 1, 0, -1):
        tree[i] = (tree[i << 1] + tree[(i << 1) | 1]) % MOD
        length[i] = length[i << 1] + length[(i << 1) | 1]

    def apply(p: int, nm: int, na: int) -> None:
        tree[p] = (tree[p] * nm + na * length[p]) % MOD
        if p < size:
            lazy_m[p] = (lazy_m[p] * nm) % MOD
            lazy_a[p] = (lazy_a[p] * nm + na) % MOD

    def push(p: int) -> None:
        for s in range(h, 0, -1):
            i = p >> s
            lm = lazy_m[i]
            la = lazy_a[i]
            if lm != 1 or la != 0:
                apply(i << 1, lm, la)
                apply((i << 1) | 1, lm, la)
                lazy_m[i] = 1
                lazy_a[i] = 0

    def pull(p: int) -> None:
        while p > 1:
            p >>= 1
            tree[p] = ((tree[p << 1] + tree[(p << 1) | 1]) * lazy_m[p] + lazy_a[p] * length[p]) % MOD

    out: list[str] = []
    for _ in range(q):
        op = int(data[pos])
        l = int(data[pos + 1])
        r = int(data[pos + 2]) + 1
        if op == 1:
            nm = int(data[pos + 3]) % MOD
            na = int(data[pos + 4]) % MOD
            pos += 5
            l0, r0 = l + size, r + size
            push(l0)
            push(r0 - 1)
            a, b = l0, r0
            while a < b:
                if a & 1:
                    apply(a, nm, na)
                    a += 1
                if b & 1:
                    b -= 1
                    apply(b, nm, na)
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
                    res = (res + tree[a]) % MOD
                    a += 1
                if b & 1:
                    b -= 1
                    res = (res + tree[b]) % MOD
                a >>= 1
                b >>= 1
            out.append(str(res))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 25_000)
    q = r.Int(1, 25_000)
    mod = 1_000_000_007
    for _ in range(n):
        r.Int(0, mod - 1)
    for _ in range(q):
        op = r.Int(1, 2)
        l = r.Int(0, n - 1)
        r.Int(l, n - 1)
        if op == 1:
            r.Int(0, mod - 1)
            r.Int(0, mod - 1)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)
    mod = 1_000_000_007

    def pack(a: list[int], ops: list[str]) -> str:
        return Lines([f"{len(a)} {len(ops)}", " ".join(str(x) for x in a)] + ops)

    def rand_ops(n: int, q: int) -> list[str]:
        out = []
        for _ in range(q):
            l = Between(random, 0, n - 1)
            r = Between(random, l, n - 1)
            if Between(random, 0, 1) == 0:
                out.append(f"1 {l} {r} {Between(random, 0, mod - 1)} {Between(random, 0, mod - 1)}")
            else:
                out.append(f"2 {l} {r}")
        return out

    return [
        pack([5], ["1 0 0 0 7", "2 0 0", "1 0 0 2 0", "2 0 0"]),
        pack([1, 2, 3, 4], ["1 0 3 0 0", "2 0 3", "1 1 2 5 9", "2 0 3"]),
        pack([10, 20, 30, 40, 50], ["1 0 4 2 3", "1 1 3 0 100", "2 0 4", "2 1 3"]),
        pack([Between(random, 0, 100) for _ in range(40)], rand_ops(40, 120)),
        pack([Between(random, 0, mod - 1) for _ in range(5000)], rand_ops(5000, 4000)),
        pack([1] * 10_000, ["1 0 9999 2 1"] * 1000 + ["2 0 9999"] * 1000),
        pack([mod - 1] * 8000, ["1 0 7999 0 42", "2 0 7999"] * 500),
        pack([Between(random, 0, mod - 1) for _ in range(10_000)], rand_ops(10_000, 5000)),
        pack([0] * 5000, ["1 0 4999 10 1", "1 0 2500 0 5", "2 0 4999"] * 500),
        pack([i for i in range(6000)], ["2 0 5999", "1 1000 5000 1000000006 1000000006", "2 0 5999"]),
    ]
