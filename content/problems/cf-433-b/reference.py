def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    for _ in range(n):
        r.Int(1, 1_000_000_000)
    for _ in range(r.Int(1, 100_000)):
        r.Int(1, 2)
        lo = r.Int(1, n)
        r.Int(lo, n)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Join, List, Mulberry32

    random = Mulberry32(seed)

    def stones(v: list[int], m: int, whole: bool) -> str:
        n = len(v)
        rows = [str(n), Join(v), str(m)]
        for _ in range(m):
            if whole:
                lo, r = 1, n
            else:
                lo = Between(random, 1, n)
                r = Between(random, lo, n)
            rows.append(f"{Between(random, 1, 2)} {lo} {r}")
        return "\n".join(rows) + "\n"

    pairs = [
        f"{kind} {lo} {r}\n"
        for kind in (1, 2)
        for lo in range(1, 6)
        for r in range(lo, 6)
    ]
    # A naive sum per question on the first largest input adds 10^9 numbers.
    return [
        "1\n1\n2\n1 1 1\n2 1 1\n",
        "1\n1000000000\n2\n2 1 1\n1 1 1\n",
        f"5\n5 4 3 2 1\n{len(pairs)}\n{''.join(pairs)}",
        stones([7] * 6, 10, False),
        *From(
            4,
            lambda i: stones(
                List(
                    random,
                    Between(random, 1, 30),
                    1,
                    10 if i % 2 == 0 else 1_000_000_000,
                ),
                Between(random, 1, 30),
                False,
            ),
        ),
        stones(List(random, 40_000, 1, 1_000_000_000), 25_000, True),
        stones(List(random, 40_000, 1, 10), 40_000, False),
    ]


if __name__ == "__main__":
    import sys

    input = sys.stdin.readline
    n = int(input())
    v = list(map(int, input().split()))
    # u это стоимости по неубыванию; sorted() создаёт новый список и не меняет v
    u = sorted(v)

    # pv[i] это сумма первых i чисел v, pu[i] это сумма первых i чисел u
    pv = [0]
    for x in v:
        pv.append(pv[-1] + x)
    pu = [0]
    for x in u:
        pu.append(pu[-1] + x)

    m = int(input())
    out = []
    for _ in range(m):
        t, l, r = map(int, input().split())
        p = pv if t == 1 else pu
        # числа с номерами от l до r: первые r чисел без первых l - 1
        out.append(p[r] - p[l - 1])
    print("\n".join(map(str, out)))
