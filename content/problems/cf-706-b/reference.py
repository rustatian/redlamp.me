def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    for _ in range(n):
        r.Int(1, 100_000)
    q = r.Int(1, 100_000)
    for _ in range(q):
        r.Int(1, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)

    def drink(x: list[int], m: list[int]) -> str:
        lines = "".join(f"{v}\n" for v in m)
        return f"{len(x)}\n{Join(x)}\n{len(m)}\n{lines}"

    same = [100_000] * 100_000
    out = [
        "5\n3 10 8 6 11\n4\n1\n10\n3\n11\n",
        "1\n5\n3\n4\n5\n6\n",
        "4\n2 2 2 2\n3\n1\n2\n1000000000\n",
        "1\n100000\n1\n1\n",
        "1\n1\n1\n1000000000\n",
        "5\n100000 100000 100000 100000 100000\n2\n99999\n100000\n",
    ]
    for _ in range(4):
        x = List(random, Between(random, 1, 3000), 1, Between(random, 1, 100_000))
        q = Between(random, 1, 3000)
        m = [
            Between(random, 1, 1_000_000_000) if random() < 0.1 else Between(random, 1, 100_010)
            for _ in range(q)
        ]
        out.append(drink(x, m))
    # A linear scan of the prices for each day takes n * q = 10^10 comparisons.
    out.extend([
        drink(List(random, 100_000, 1, 100_000), List(random, 100_000, 1, 100_000)),
        drink(same, [100_000 - 1 + i % 2 for i in range(100_000)]),
        drink(List(random, 100_000, 1, 100_000), List(random, 100_000, 1, 1_000_000_000)),
    ])
    return out


if __name__ == "__main__":
    import sys
    from itertools import accumulate

    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    prices = list(map(int, data[1:1 + n]))
    q = int(data[1 + n])
    top = max(prices)
    cnt = [0] * (top + 1)
    for p in prices:
        cnt[p] += 1
    # c[v] - число цен не больше v; при m ≥ top ответ c[top] = n
    c = list(accumulate(cnt))
    out = []
    for i in range(q):
        m = int(data[2 + n + i])
        out.append(c[min(m, top)])
    print("\n".join(map(str, out)))
