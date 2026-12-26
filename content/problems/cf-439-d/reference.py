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


def generate_hidden(seed: int) -> list[str]:
    from gen import Join, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "1 1\n5\n3\n",
        "1 1\n1\n1000000000\n",
        "2 2\n1 1\n10 10\n",
        "3 3\n1 5 9\n2 6 10\n",
        "2 3\n10 20\n5 10 10\n",
    ]
    configs = (
        (5, 5, 20),
        (30, 40, 1000),
        (300, 250, 100_000),
        (2000, 2000, 1_000_000_000),
        (6000, 6000, 1_000_000_000),
        (10_000, 10_000, 1_000_000_000),
    )
    for n, m, lim in configs:
        a = Join(List(random, n, 1, lim))
        b = Join(List(random, m, 1, lim))
        out.append(f"{n} {m}\n{a}\n{b}\n")
    return out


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
