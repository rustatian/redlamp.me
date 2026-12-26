def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    sum_n = 0
    sum_q = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(1, 200_000)
        q = r.Int(1, 200_000)
        sum_n += n
        sum_q += q
        Need(sum_n <= 200_000 and sum_q <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
        for _ in range(q):
            lo = r.Int(1, n)
            r.Int(lo, n)
            r.Int(1, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    def odd_queries(n: int, q: int, hi: int, whole: bool) -> str:
        rows = [f"{n} {q}", Join(List(random, n, 1, hi))]
        for _ in range(q):
            if whole:
                lo, r = 1, n
            else:
                lo = Between(random, 1, n)
                r = Between(random, lo, n)
            rows.append(f"{lo} {r} {Between(random, 1, hi)}")
        return "\n".join(rows) + "\n"

    def make_medium(i: int) -> str:
        hi = 10 if i % 2 == 0 else 1_000_000_000
        return Tests(
            From(
                Between(random, 1, 5),
                lambda _: odd_queries(
                    Between(random, 1, 30), Between(random, 1, 30), hi, False
                ),
            )
        )

    # 5 * 10^4 queries over the whole array make a naive sum per query perform 2.5 * 10^9 additions.
    return [
        "1\n1 1\n1\n1 1 1\n",
        "1\n1 1\n1000000000\n1 1 1000000000\n",
        "1\n2 2\n1 2\n1 2 1\n2 2 1\n",
        Tests(From(10_000, lambda _: odd_queries(1, 1, 1_000_000_000, False))),
        *From(4, make_medium),
        Tests([odd_queries(50_000, 50_000, 1_000_000_000, False)]),
        Tests([odd_queries(50_000, 50_000, 1_000_000_000, True)]),
        Tests(From(2, lambda _: odd_queries(25_000, 25_000, 1_000_000_000, False))),
    ]


if __name__ == "__main__":
    import sys

    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n, q = int(data[pos]), int(data[pos + 1])
        pos += 2
        # p[i] = a[1] + ... + a[i], p[0] = 0
        p = [0] * (n + 1)
        for i in range(1, n + 1):
            p[i] = p[i - 1] + int(data[pos])
            pos += 1
        total = p[n]
        for _ in range(q):
            l, r, k = int(data[pos]), int(data[pos + 1]), int(data[pos + 2])
            pos += 3
            # убираем старую сумму отрезка, добавляем r - l + 1 чисел k
            s = total - (p[r] - p[l - 1]) + k * (r - l + 1)
            out.append("YES" if s % 2 == 1 else "NO")
    print("\n".join(out))
