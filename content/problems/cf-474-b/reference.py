def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    total = 0
    for _ in range(n):
        total += r.Int(1, 1_000)
    Need(total <= 1_000_000)
    m = r.Int(1, 100_000)
    for _ in range(m):
        r.Int(1, total)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    # Generate random labels for worms across piles a.
    def labels(a: list[int], m: int) -> list[int]:
        return List(random, m, 1, sum(a))

    heavy = [1000] * 1000
    out = [
        "5\n2 7 3 4 9\n3\n1 25 11\n",
        "1\n1\n1\n1\n",
        "3\n1 1 1\n3\n3 2 1\n",
        "1\n1000\n2\n1 1000\n",
        "4\n3 1 4 2\n5\n3 4 5 8 9\n",
    ]
    for _ in range(5):
        a = List(random, Between(random, 1, 1000), 1, Between(random, 1, 1000))
        out.append(block(a) + block(labels(a, Between(random, 1, 2000))))
    # A linear walk over piles for each label takes up to n * m = 10^10 steps.
    a_large = List(random, 100_000, 1, 10)
    out.extend([
        block(a_large) + block(labels(a_large, 100_000)),
        block(heavy) + block(labels(heavy, 100_000)),
        block([1] * 100_000) + block([100_000 - i for i in range(100_000)]),
    ])
    return out


if __name__ == "__main__":
    import sys

    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    # owner[k] - номер горки червяка с номером k + 1
    owner = []
    for i in range(n):
        owner += [i + 1] * int(data[1 + i])
    out = [owner[int(q) - 1] for q in data[2 + n:]]
    print("\n".join(map(str, out)))
