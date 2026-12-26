def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    s = r.Word(r"[()]+")
    n = len(s)
    Need(1 <= n <= 1_000_000)
    m = r.Int(1, 100_000)
    for _ in range(m):
        lo = r.Int(1, n)
        r.Int(lo, n)
    r.End()


if __name__ == "__main__":
    import sys


    def solve() -> None:
        data = sys.stdin.read().split()
        s = data[0]
        n = len(s)
        m = int(data[1])

        size = 1
        while size < n:
            size <<= 1
        mat = [0] * (2 * size)
        opn = [0] * (2 * size)
        cls = [0] * (2 * size)
        for i, ch in enumerate(s):
            if ch == "(":
                opn[size + i] = 1
            else:
                cls[size + i] = 1
        for i in range(size - 1, 0, -1):
            li, ri = 2 * i, 2 * i + 1
            t = opn[li] if opn[li] < cls[ri] else cls[ri]
            mat[i] = mat[li] + mat[ri] + t
            opn[i] = opn[li] + opn[ri] - t
            cls[i] = cls[li] + cls[ri] - t

        pos = 2
        out = []
        for _ in range(m):
            lc = int(data[pos]) - 1 + size
            rc = int(data[pos + 1]) + size
            pos += 2
            lm = lo = lcl = 0
            rm = ro = rcl = 0
            while lc < rc:
                if lc & 1:
                    t = lo if lo < cls[lc] else cls[lc]
                    lm = lm + mat[lc] + t
                    lo = lo + opn[lc] - t
                    lcl = lcl + cls[lc] - t
                    lc += 1
                if rc & 1:
                    rc -= 1
                    t = opn[rc] if opn[rc] < rcl else rcl
                    rm = mat[rc] + rm + t
                    ro = opn[rc] + ro - t
                    rcl = cls[rc] + rcl - t
                lc >>= 1
                rc >>= 1
            t = lo if lo < rcl else rcl
            out.append(str(2 * (lm + rm + t)))
        sys.stdout.write("\n".join(out) + "\n")


    solve()
