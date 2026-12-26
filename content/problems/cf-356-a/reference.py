def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    n = r.Int(2, 300_000)
    m = r.Int(1, 300_000)
    next_alive = list(range(n + 2))
    defeated_by = [0] * (n + 1)
    alive = n

    def find(x: int) -> int:
        while next_alive[x] != x:
            next_alive[x] = next_alive[next_alive[x]]
            x = next_alive[x]
        return x

    for _ in range(m):
        lo = r.Int(1, n - 1)
        hi = r.Int(lo + 1, n)
        x = r.Int(lo, hi)
        Need(defeated_by[x] == 0)
        defeated = 0
        cur = find(lo)
        while cur <= hi:
            if cur == x:
                cur = find(cur + 1)
                if cur > hi:
                    break
            defeated_by[cur] = x
            next_alive[cur] = find(cur + 1)
            defeated += 1
            alive -= 1
            cur = find(cur)
        Need(defeated >= 1)
    Need(alive == 1)
    r.End()


if __name__ == "__main__":
    import sys


    def solve() -> None:
        data = list(map(int, sys.stdin.read().split()))
        n, m = data[0], data[1]

        size, height = 1, 0
        while size < n:
            size <<= 1
            height += 1
        lazy = [0] * (2 * size)

        def push(node: int) -> None:
            for shift in range(height, 0, -1):
                p = node >> shift
                tag = lazy[p]
                if tag:
                    lazy[2 * p] = tag
                    lazy[2 * p + 1] = tag
                    lazy[p] = 0

        def assign(lo: int, hi: int, val: int) -> None:
            if lo >= hi:
                return
            l0, r0 = lo + size, hi + size
            push(l0)
            push(r0 - 1)
            lc, rc = l0, r0
            while lc < rc:
                if lc & 1:
                    lazy[lc] = val
                    lc += 1
                if rc & 1:
                    rc -= 1
                    lazy[rc] = val
                lc >>= 1
                rc >>= 1

        for pos in range(2 + 3 * (m - 1), 1, -3):
            l, r, x = data[pos], data[pos + 1], data[pos + 2]
            assign(l - 1, x - 1, x)
            assign(x, r, x)

        for i in range(1, size):
            tag = lazy[i]
            if tag:
                lazy[2 * i] = tag
                lazy[2 * i + 1] = tag
                lazy[i] = 0

        sys.stdout.write(" ".join(map(str, lazy[size : size + n])) + "\n")


    solve()
