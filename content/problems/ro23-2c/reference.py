import sys


def solve() -> None:
    tokens = sys.stdin.buffer.read().split()
    n = int(tokens[0])
    q = int(tokens[1])
    a = [int(tokens[2 + i]) for i in range(n)]
    idx = 2 + n

    if n == 1:
        out = []
        for _ in range(q):
            if tokens[idx] == b"ask":
                out.append("1")
                idx += 3
            else:
                idx += 4
        if out:
            sys.stdout.write("\n".join(out) + "\n")
        return

    sz_a = 1 << (n - 1).bit_length()
    log_a = sz_a.bit_length() - 1
    ta = [7] * (2 * sz_a)
    tb = [0] * (2 * sz_a)

    def push_path_a(p: int) -> None:
        for h in range(log_a, 0, -1):
            v = p >> h
            a_tag = ta[v]
            b_tag = tb[v]
            if a_tag != 7 or b_tag != 0:
                lc = v << 1
                rc = lc | 1
                ta[lc] &= a_tag
                tb[lc] = (tb[lc] & a_tag) ^ b_tag
                ta[rc] &= a_tag
                tb[rc] = (tb[rc] & a_tag) ^ b_tag
                ta[v] = 7
                tb[v] = 0

    def update_a(l: int, r: int, a_tag: int, b_tag: int) -> None:
        l0 = l + sz_a
        r0 = r + sz_a
        push_path_a(l0)
        push_path_a(r0)
        li, ri = l0, r0
        while li <= ri:
            if li & 1:
                ta[li] &= a_tag
                tb[li] = (tb[li] & a_tag) ^ b_tag
                li += 1
            if not (ri & 1):
                ta[ri] &= a_tag
                tb[ri] = (tb[ri] & a_tag) ^ b_tag
                ri -= 1
            li >>= 1
            ri >>= 1

    def get_a(pos: int) -> int:
        p = pos + sz_a
        push_path_a(p)
        return (a[pos] & ta[p]) ^ tb[p]

    m = n - 1
    sz_d = 1 << (m - 1).bit_length()
    log_d = sz_d.bit_length() - 1
    cnt = [0] * (16 * sz_d)
    lazy = [7] * (2 * sz_d)

    for i in range(m):
        cnt[((sz_d + i) << 3) + (a[i] ^ a[i + 1])] = 1
    for v in range(sz_d - 1, 0, -1):
        base = v << 3
        lb = base << 1
        rb = lb + 8
        for k in range(8):
            cnt[base + k] = cnt[lb + k] + cnt[rb + k]

    def apply_d(v: int, mask: int) -> None:
        if mask == 7:
            return
        base = v << 3
        for k in range(1, 8):
            nk = k & mask
            if nk != k:
                cnt[base + nk] += cnt[base + k]
                cnt[base + k] = 0
        lazy[v] &= mask

    def push_path_d(p: int) -> None:
        for h in range(log_d, 0, -1):
            v = p >> h
            mk = lazy[v]
            if mk != 7:
                apply_d(v << 1, mk)
                apply_d((v << 1) | 1, mk)
                lazy[v] = 7

    def pull_path_d(p: int) -> None:
        p >>= 1
        while p > 0:
            if lazy[p] == 7:
                base = p << 3
                lb = base << 1
                rb = lb + 8
                for k in range(8):
                    cnt[base + k] = cnt[lb + k] + cnt[rb + k]
            p >>= 1

    def point_set_d(pos: int, val: int) -> None:
        p = pos + sz_d
        push_path_d(p)
        base = p << 3
        for k in range(8):
            cnt[base + k] = 0
        cnt[base + val] = 1
        pull_path_d(p)

    def range_and_d(l: int, r: int, mask: int) -> None:
        if l > r or mask == 7:
            return
        l0 = l + sz_d
        r0 = r + sz_d
        push_path_d(l0)
        push_path_d(r0)
        li, ri = l0, r0
        while li <= ri:
            if li & 1:
                apply_d(li, mask)
                li += 1
            if not (ri & 1):
                apply_d(ri, mask)
                ri -= 1
            li >>= 1
            ri >>= 1
        pull_path_d(l0)
        pull_path_d(r0)

    def range_zeros_d(l: int, r: int) -> int:
        if l > r:
            return 0
        l0 = l + sz_d
        r0 = r + sz_d
        push_path_d(l0)
        push_path_d(r0)
        li, ri = l0, r0
        res = 0
        while li <= ri:
            if li & 1:
                res += cnt[li << 3]
                li += 1
            if not (ri & 1):
                res += cnt[ri << 3]
                ri -= 1
            li >>= 1
            ri >>= 1
        return res

    out = []
    for _ in range(q):
        kind = tokens[idx]
        l = int(tokens[idx + 1]) - 1
        r = int(tokens[idx + 2]) - 1
        if kind == b"ask":
            idx += 3
            if l == r:
                out.append("1")
            else:
                out.append(str(1 + (r - l) - range_zeros_d(l, r - 1)))
        else:
            x = int(tokens[idx + 3])
            idx += 4
            if kind == b"and":
                update_a(l, r, x, 0)
                range_and_d(l, r - 1, x)
            elif kind == b"or":
                update_a(l, r, 7 ^ x, x)
                range_and_d(l, r - 1, 7 ^ x)
            else:
                update_a(l, r, 7, x)
            if l > 0:
                point_set_d(l - 1, get_a(l - 1) ^ get_a(l))
            if r < n - 1:
                point_set_d(r, get_a(r) ^ get_a(r + 1))

    if out:
        sys.stdout.write("\n".join(out) + "\n")


solve()
