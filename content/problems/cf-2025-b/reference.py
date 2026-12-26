def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    t = r.Int(1, 100_000)
    ns = [r.Int(2, 100_000) for _ in range(t)]
    for ni in ns:
        r.Int(1, ni - 1)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32
    random = Mulberry32(seed)

    def pairs(t: int, lo: int, hi: int, top: int) -> str:
        n = List(random, t, lo, hi)
        k = [Between(random, 1, min(x - 1, top)) for x in n]
        return f"{t}\n{Join(n)}\n{Join(k)}\n"

    last = List(random, 80000, 2, 100000)
    before = [x - 1 for x in last]
    return [
        "7\n2 5 5 100000 100000 100000 100000\n1 2 3 1 33333 66666 99999\n",
        "1\n2\n1\n",
        "3\n3 4 4\n2 1 3\n",
        "2\n31 31\n30 29\n",
        "3\n6 6 6\n3 4 5\n",
        "1\n100000\n99999\n",
        pairs(100, 2, 100000, 100000),
        pairs(1000, 2, 100000, 100000),
        pairs(10000, 2, 50, 50),
        # Keep output under 1_000_000 characters by capping general tests at 80_000 and large counts at k <= 16.
        pairs(80000, 2, 100000, 100000),
        f"80000\n{Join(last)}\n{Join(before)}\n",
        pairs(100000, 2, 100000, 16),
    ]


if __name__ == "__main__":
    import sys

    M = 10**9 + 7
    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    ks = [int(x) for x in data[t + 1:2 * t + 1]]  # числа n не нужны: при k < n ответ зависит только от k
    K = max(ks)
    p = [1] * (K + 1)  # p[k] = 2 в степени k по модулю M
    for k in range(1, K + 1):
        p[k] = p[k - 1] * 2 % M
    print("\n".join(str(p[k]) for k in ks))
