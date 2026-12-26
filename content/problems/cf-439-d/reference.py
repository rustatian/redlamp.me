def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    m = r.Int(1, 100_000)
    for _ in range(n):
        r.Int(1, 1_000_000_000)
    for _ in range(m):
        r.Int(1, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys


    def solve() -> None:
        data = list(map(int, sys.stdin.read().split()))
        n, m = data[0], data[1]
        a = data[2 : 2 + n]
        b = data[2 + n : 2 + n + m]

        min_a = min(a)
        max_b = max(b)
        if min_a >= max_b:
            print(0)
            return

        def eval_cost(x: int) -> int:
            total = 0
            for v in a:
                if v < x:
                    total += x - v
            for v in b:
                if v > x:
                    total += v - x
            return total

        lo, hi = min_a, max_b
        while lo < hi:
            mid = (lo + hi) // 2
            if eval_cost(mid) <= eval_cost(mid + 1):
                hi = mid
            else:
                lo = mid + 1
        print(eval_cost(lo))


    solve()
