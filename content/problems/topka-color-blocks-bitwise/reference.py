import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    q = int(data[1])
    pos = 2
    init_a = [int(data[pos + i]) for i in range(n)]
    pos += n
    if n == 1:
        out: list[str] = []
        for _ in range(q):
            kind = data[pos]
            if kind == "cnt":
                pos += 3
                out.append("1")
            else:
                pos += 4
        sys.stdout.write("\n".join(out) + ("\n" if out else ""))
        return

    vsize = 1
    while vsize < n:
        vsize <<= 1
    vh = vsize.bit_length() - 1
    val_leaf = init_a + [0] * (vsize - n)
    va = [7] * vsize
    vb = [0] * vsize

    def v_apply(p: int, na: int, nb: int) -> None:
        if p >= vsize:
            idx = p - vsize
            val_leaf[idx] = (val_leaf[idx] & na) ^ nb
        else:
            va[p] &= na
            vb[p] = (vb[p] & na) ^ nb

    def v_push(p: int) -> None:
        for s in range(vh, 0, -1):
            i = p >> s
            a0, b0 = va[i], vb[i]
            if a0 != 7 or b0 != 0:
                v_apply(i << 1, a0, b0)
                v_apply((i << 1) | 1, a0, b0)
                va[i] = 7
                vb[i] = 0

    def v_range(l: int, r: int, na: int, nb: int) -> None:
        l0, r0 = l + vsize, r + 1 + vsize
        v_push(l0)
        v_push(r0 - 1)
        a, b = l0, r0
        while a < b:
            if a & 1:
                v_apply(a, na, nb)
                a += 1
            if b & 1:
                b -= 1
                v_apply(b, na, nb)
            a >>= 1
            b >>= 1

    def v_get(idx: int) -> int:
        v_push(idx + vsize)
        return val_leaf[idx]

    m = n - 1
    dsize = 1
    while dsize < m:
        dsize <<= 1
    dh = dsize.bit_length() - 1
    dtree = [0] * (16 * dsize)
    dlazy = [7] * dsize
    for i in range(m):
        dval = init_a[i] ^ init_a[i + 1]
        dtree[((dsize + i) << 3) + dval] = 1
    for i in range(dsize - 1, 0, -1):
        b0 = i << 3
        bl = (i << 1) << 3
        br = ((i << 1) | 1) << 3
        for c in range(8):
            dtree[b0 + c] = dtree[bl + c] + dtree[br + c]

    def d_apply(p: int, mask: int) -> None:
        if mask == 7:
            return
        base = p << 3
        nxt = [0, 0, 0, 0, 0, 0, 0, 0]
        for c in range(8):
            cnt = dtree[base + c]
            if cnt:
                nxt[c & mask] += cnt
        for c in range(8):
            dtree[base + c] = nxt[c]
        if p < dsize:
            dlazy[p] &= mask

    def d_push(p: int) -> None:
        for s in range(dh, 0, -1):
            i = p >> s
            lm = dlazy[i]
            if lm != 7:
                d_apply(i << 1, lm)
                d_apply((i << 1) | 1, lm)
                dlazy[i] = 7

    def d_pull(p: int) -> None:
        while p > 1:
            p >>= 1
            b0 = p << 3
            bl = (p << 1) << 3
            br = ((p << 1) | 1) << 3
            lm = dlazy[p]
            if lm == 7:
                for c in range(8):
                    dtree[b0 + c] = dtree[bl + c] + dtree[br + c]
            else:
                nxt = [0, 0, 0, 0, 0, 0, 0, 0]
                for c in range(8):
                    nxt[c & lm] += dtree[bl + c] + dtree[br + c]
                for c in range(8):
                    dtree[b0 + c] = nxt[c]

    def d_range_and(l: int, r: int, mask: int) -> None:
        if l > r or mask == 7:
            return
        l0, r0 = l + dsize, r + 1 + dsize
        d_push(l0)
        d_push(r0 - 1)
        a, b = l0, r0
        while a < b:
            if a & 1:
                d_apply(a, mask)
                a += 1
            if b & 1:
                b -= 1
                d_apply(b, mask)
            a >>= 1
            b >>= 1
        d_pull(l0)
        d_pull(r0 - 1)

    def d_set(idx: int, new_val: int) -> None:
        p = idx + dsize
        d_push(p)
        base = p << 3
        for c in range(8):
            dtree[base + c] = 0
        dtree[base + new_val] = 1
        d_pull(p)

    def d_zeros(l: int, r: int) -> int:
        if l > r:
            return 0
        a, b = l + dsize, r + 1 + dsize
        d_push(a)
        d_push(b - 1)
        z = 0
        while a < b:
            if a & 1:
                z += dtree[a << 3]
                a += 1
            if b & 1:
                b -= 1
                z += dtree[b << 3]
            a >>= 1
            b >>= 1
        return z

    out = []
    for _ in range(q):
        kind = data[pos]
        l = int(data[pos + 1])
        r = int(data[pos + 2])
        if kind == "cnt":
            pos += 3
            out.append(str(1 + (r - l) - d_zeros(l, r - 1)))
        else:
            x = int(data[pos + 3])
            pos += 4
            if kind == "and":
                v_range(l, r, x, 0)
                d_range_and(l, r - 1, x)
            elif kind == "or":
                v_range(l, r, 7 ^ x, x)
                d_range_and(l, r - 1, 7 ^ x)
            else:
                v_range(l, r, 7, x)
            if l > 0:
                d_set(l - 1, v_get(l - 1) ^ v_get(l))
            if r < n - 1:
                d_set(r, v_get(r) ^ v_get(r + 1))
    sys.stdout.write("\n".join(out) + ("\n" if out else ""))


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 15_000)
    q = r.Int(1, 15_000)
    for _ in range(n):
        r.Int(0, 7)
    for _ in range(q):
        tok = r.Word("acdnortx", 2, 3)
        Need(tok in ("and", "or", "xor", "cnt"))
        l = r.Int(0, n - 1)
        r.Int(l, n - 1)
        if tok != "cnt":
            r.Int(0, 7)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(a: list[int], ops: list[str]) -> str:
        return Lines([f"{len(a)} {len(ops)}", " ".join(str(x) for x in a)] + ops)

    def rand_ops(n: int, q: int) -> list[str]:
        out = []
        kinds = ("and", "or", "xor", "cnt")
        for _ in range(q):
            k = kinds[Between(random, 0, 3)]
            l = Between(random, 0, n - 1)
            r = Between(random, l, n - 1)
            if k == "cnt":
                out.append(f"cnt {l} {r}")
            else:
                out.append(f"{k} {l} {r} {Between(random, 0, 7)}")
        return out

    return [
        pack([3], ["cnt 0 0", "xor 0 0 7", "cnt 0 0"]),
        pack([1, 2], ["cnt 0 1", "and 0 1 0", "cnt 0 1", "xor 0 0 1", "cnt 0 1"]),
        pack([0, 1, 2, 3, 4, 5, 6, 7], ["cnt 0 7", "and 0 7 6", "cnt 0 7", "or 2 5 7", "cnt 0 7", "xor 1 6 5", "cnt 0 7"]),
        pack([Between(random, 0, 7) for _ in range(40)], rand_ops(40, 120)),
        pack([Between(random, 0, 7) for _ in range(3000)], rand_ops(3000, 2500)),
        pack([i % 8 for i in range(6000)], ["and 0 5999 4", "cnt 0 5999", "or 0 5999 7", "cnt 0 5999"]),
        pack([0, 1] * 3000, ["xor 0 2999 1", "cnt 0 5999", "xor 1 3000 1", "cnt 0 5999"]),
        pack([Between(random, 0, 7) for _ in range(8000)], rand_ops(8000, 3000)),
        pack([5] * 5000, ["cnt 0 4999"] * 1000),
        pack([Between(random, 0, 7) for _ in range(1000)], rand_ops(1000, 4000)),
    ]
