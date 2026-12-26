def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    r.Int(0, 10_000)
    r.Int(0, 10_000)
    r.Int(0, 10_000)
    for _ in range(n):
        r.Int(0, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "1 10 10 10\n5\n",
        "3 0 5 10\n1 5 10\n",
        "3 5 0 10\n1 5 10\n",
        "3 5 5 0\n1 5 10\n",
        "4 10000 10000 10000\n0 0 1000000000 1000000000\n",
    ]
    configs = (
        (6, 20),
        (40, 1000),
        (300, 100_000),
        (2000, 1_000_000_000),
        (6000, 1_000_000_000),
        (10_000, 1_000_000_000),
    )
    for n, lim in configs:
        a_cost = Between(random, 0, 10_000)
        r_cost = Between(random, 0, 10_000)
        m_cost = Between(random, 0, 10_000)
        heights = Join(List(random, n, 0, lim))
        out.append(f"{n} {a_cost} {r_cost} {m_cost}\n{heights}\n")
    return out


if __name__ == "__main__":
    import sys


    def solve() -> None:
        data = list(map(int, sys.stdin.read().split()))
        n, add_c, rem_c, mov_c = data[0], data[1], data[2], data[3]
        h = data[4 : 4 + n]
        m_cost = min(mov_c, add_c + rem_c)

        def eval_cost(target: int) -> int:
            need = 0
            extra = 0
            for x in h:
                if x < target:
                    need += target - x
                else:
                    extra += x - target
            mv = need if need < extra else extra
            return mv * m_cost + (need - mv) * add_c + (extra - mv) * rem_c

        lo = min(h)
        hi = max(h)
        while lo < hi:
            mid = (lo + hi) // 2
            if eval_cost(mid) <= eval_cost(mid + 1):
                hi = mid
            else:
                lo = mid + 1
        print(eval_cost(lo))


    solve()
