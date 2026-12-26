def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    sum_n = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(1, 200_000)
        sum_n += n
        Need(sum_n <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    def glasses(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    def increasing(n: int) -> list[int]:
        out: list[int] = []
        last = 0
        for _ in range(n):
            last += Between(random, 1, 5000)
            out.append(last)
        return out

    # Strictly increasing amounts avoid repeated prefixes so the answer is NO after a full scan.
    # Setting the last amount equal to the previous amount places the first repeat at the end.
    def late() -> list[int]:
        a = increasing(200_000)
        a[-1] = a[-2]
        return a

    def make_medium(i: int) -> str:
        hi = 5 if i % 2 == 0 else 1_000_000_000
        return Tests(
            From(
                Between(random, 1, 5),
                lambda _: glasses(List(random, Between(random, 1, 30), 1, hi)),
            )
        )

    return [
        "1\n1\n1\n",
        "1\n2\n1 1\n",
        "1\n2\n1000000000 1\n",
        "1\n3\n2 4 2\n",
        Tests(From(10_000, lambda _: glasses(List(random, 20, 1, 3)))),
        *From(4, make_medium),
        Tests([glasses(increasing(200_000))]),
        Tests([glasses(late())]),
        Tests(From(2, lambda _: glasses(List(random, 100_000, 1, 3)))),
    ]


if __name__ == "__main__":
    import sys

    t = int(sys.stdin.readline())
    out = []
    for _ in range(t):
        n = int(sys.stdin.readline())
        a = list(map(int, sys.stdin.readline().split()))
        p = [0] * (n + 1)  # p[i] - префикс со знаками после i стаканов
        for i in range(n):
            p[i + 1] = p[i] + (a[i] if i % 2 == 0 else -a[i])
        p.sort()
        found = False
        for i in range(1, n + 1):
            if p[i] == p[i - 1]:  # равные префиксы после Sorting стоят рядом
                found = True
                break
        out.append("YES" if found else "NO")
    print("\n".join(out))
