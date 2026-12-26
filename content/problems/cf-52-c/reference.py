def validate(raw_input: str) -> None:
    from constraints import Need, parse_int_token

    def parse_ints(line: str) -> list[int]:
        res = []
        for tok in line.split():
            Need(len(tok) <= 20)
            Need(tok == "0" or (not tok.startswith("0") and not tok.startswith("-0")))
            val = parse_int_token(tok, signed=True)
            Need(val is not None)
            assert val is not None
            res.append(val)
        return res

    raw_lines = raw_input.strip().split("\n")
    Need(len(raw_lines) >= 3)
    first = parse_ints(raw_lines[0])
    Need(len(first) == 1 and 1 <= first[0] <= 200_000)
    n = first[0]
    arr = parse_ints(raw_lines[1])
    Need(len(arr) == n)
    for x in arr:
        Need(-1_000_000 <= x <= 1_000_000)
    third = parse_ints(raw_lines[2])
    Need(len(third) == 1 and 0 <= third[0] <= 200_000)
    m = third[0]
    Need(len(raw_lines) == 3 + m)
    for i in range(m):
        toks = parse_ints(raw_lines[3 + i])
        if len(toks) == 2:
            lf, rg = toks
            Need(0 <= lf < n and 0 <= rg < n)
        elif len(toks) == 3:
            lf, rg, v = toks
            Need(0 <= lf < n and 0 <= rg < n and -1_000_000 <= v <= 1_000_000)
        else:
            Need(False)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "3\n1 2 3\n0\n",
        "1\n-1000000\n3\n0 0\n0 0 -1000000\n0 0\n",
        "3\n10 20 30\n4\n2 0 -15\n0 2\n1 0 5\n2 1\n",
        "5\n5 4 3 2 1\n4\n3 1 10\n0 4\n4 0 -20\n2 3\n",
        "6\n0 0 0 0 0 0\n5\n0 5 -1000000\n0 5 -1000000\n4 1 500000\n0 5\n4 1\n",
    ]
    for n, m in ((10, 25), (40, 100), (200, 300), (1000, 1000), (2500, 2000), (4000, 3000)):
        parts = [f"{n}\n{Join(List(random, n, -1000, 1000))}\n{m}\n"]
        for i in range(m):
            lf = Between(random, 0, n - 1)
            rg = Between(random, 0, n - 1)
            if i == m - 1 or Between(random, 0, 1) == 0:
                parts.append(f"{lf} {rg}\n")
            else:
                parts.append(f"{lf} {rg} {Between(random, -1000, 1000)}\n")
        out.append("".join(parts))
    return out


if __name__ == "__main__":
    import sys


    def solve() -> None:
        lines = sys.stdin.read().splitlines()
        n = int(lines[0])
        arr = list(map(int, lines[1].split()))
        m = int(lines[2])

        size, height = 1, 0
        while size < n:
            size <<= 1
            height += 1
        inf = 10**18
        mn = [inf] * (2 * size)
        add = [0] * (2 * size)
        for i, x in enumerate(arr):
            mn[size + i] = x
        for i in range(size - 1, 0, -1):
            left_v, right_v = mn[2 * i], mn[2 * i + 1]
            mn[i] = left_v if left_v < right_v else right_v

        def apply(node: int, d: int) -> None:
            mn[node] += d
            if node < size:
                add[node] += d

        def push(node: int) -> None:
            for shift in range(height, 0, -1):
                p = node >> shift
                d = add[p]
                if d:
                    apply(2 * p, d)
                    apply(2 * p + 1, d)
                    add[p] = 0

        def pull(node: int) -> None:
            node >>= 1
            while node > 0:
                left_v, right_v = mn[2 * node], mn[2 * node + 1]
                mn[node] = (left_v if left_v < right_v else right_v) + add[node]
                node >>= 1

        def range_add(lo: int, hi: int, d: int) -> None:
            l0, r0 = lo + size, hi + size
            push(l0)
            push(r0 - 1)
            lc, rc = l0, r0
            while lc < rc:
                if lc & 1:
                    apply(lc, d)
                    lc += 1
                if rc & 1:
                    rc -= 1
                    apply(rc, d)
                lc >>= 1
                rc >>= 1
            pull(l0)
            pull(r0 - 1)

        def range_min(lo: int, hi: int) -> int:
            l0, r0 = lo + size, hi + size
            push(l0)
            push(r0 - 1)
            res = inf
            lc, rc = l0, r0
            while lc < rc:
                if lc & 1:
                    if mn[lc] < res:
                        res = mn[lc]
                    lc += 1
                if rc & 1:
                    rc -= 1
                    if mn[rc] < res:
                        res = mn[rc]
                lc >>= 1
                rc >>= 1
            return res

        out = []
        for i in range(3, 3 + m):
            parts = list(map(int, lines[i].split()))
            lf, rg = parts[0], parts[1]
            if len(parts) == 2:
                if lf <= rg:
                    out.append(str(range_min(lf, rg + 1)))
                else:
                    a = range_min(lf, n)
                    b = range_min(0, rg + 1)
                    out.append(str(a if a < b else b))
            else:
                v = parts[2]
                if lf <= rg:
                    range_add(lf, rg + 1, v)
                else:
                    range_add(lf, n, v)
                    range_add(0, rg + 1, v)
        if out:
            sys.stdout.write("\n".join(out) + "\n")


    solve()
