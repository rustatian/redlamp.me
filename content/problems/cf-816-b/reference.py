def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 200_000)
    r.Int(1, n)
    q = r.Int(1, 200_000)
    top = 200_000
    for _ in range(n):
        lo = r.Int(1, top)
        r.Int(lo, top)
    for _ in range(q):
        a = r.Int(1, top)
        r.Int(a, top)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Mulberry32

    random = Mulberry32(seed)

    def segment(size: int, length: int) -> tuple[int, int]:
        lo = Between(random, 1, size)
        return lo, Between(random, lo, min(size, lo + length - 1))

    def coffee(n: int, k: int, q: int, hi: int, length: int, whole: bool) -> str:
        rows = [f"{n} {k} {q}"]
        for _ in range(n):
            lo, r = segment(hi, length)
            rows.append(f"{lo} {r}")
        for _ in range(q):
            a, b = (1, 200_000) if whole else segment(hi, hi)
            rows.append(f"{a} {b}")
        return "\n".join(rows) + "\n"

    def make_medium(_: int) -> str:
        n = Between(random, 1, 30)
        return coffee(
            n, Between(random, 1, n), Between(random, 1, 30), 100, 100, False
        )

    # Recipes of at most 40 temperatures cover each temperature about 5 times, so k = 5 makes half admissible.
    return [
        "1 1 1\n1 1\n1 1\n",
        "1 1 1\n1 200000\n1 200000\n",
        "2 2 1\n1 1\n2 2\n1 2\n",
        "3 1 2\n5 5\n5 5\n5 5\n5 5\n4 6\n",
        *From(4, make_medium),
        coffee(50_000, 2, 40_000, 200_000, 200_000, True),
        coffee(50_000, 1, 40_000, 200_000, 200_000, False),
        coffee(50_000, 5, 40_000, 200_000, 40, False),
    ]


if __name__ == "__main__":
    import sys

    data = sys.stdin.buffer.read().split()
    n, k, q = int(data[0]), int(data[1]), int(data[2])
    T = 200000
    d = [0] * (T + 2)
    pos = 3
    for _ in range(n):
        l, r = int(data[pos]), int(data[pos + 1])
        pos += 2
        # +1 в начале отрезка, -1 сразу после его конца
        d[l] += 1
        d[r + 1] -= 1
    # cnt[t] - число рецептов для температуры t
    cnt = [0] * (T + 1)
    for t in range(1, T + 1):
        cnt[t] = cnt[t - 1] + d[t]
    # c[t] - число допустимых температур от 1 до t
    c = [0] * (T + 1)
    for t in range(1, T + 1):
        c[t] = c[t - 1] + (1 if cnt[t] >= k else 0)
    out = []
    for _ in range(q):
        a, b = int(data[pos]), int(data[pos + 1])
        pos += 2
        out.append(str(c[b] - c[a - 1]))
    print("\n".join(out))
