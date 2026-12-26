def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 200)):
        n = r.Int(1, 8)
        # The statement gives the digits in increasing order.
        last = -1
        for _ in range(n):
            last = r.Int(last + 1, 9)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Lines, Mulberry32, Repeat, Sample

    random = Mulberry32(seed)

    def one_case(lo: int, hi: int) -> str:
        n = Between(random, lo, hi)
        digits = sorted(Sample(random, n, 0, 9))
        return f"{n}\n{Join(digits)}"

    def cases(t: int, lo: int, hi: int) -> str:
        return Lines([str(t), *Repeat(t, lambda: one_case(lo, hi))])

    return [
        "1\n1\n0\n",
        "1\n1\n9\n",
        "1\n8\n0 1 2 3 4 5 6 7\n",
        "1\n8\n2 3 4 5 6 7 8 9\n",
        "2\n2\n0 9\n7\n1 2 3 4 5 6 7\n",
        *Repeat(6, lambda: cases(Between(random, 2, 20), 1, 8)),
        cases(200, 8, 8),
        cases(200, 1, 8),
    ]


if __name__ == "__main__":
    import sys

    # два условия на пароль не зависят от запрета: проверяем их один раз
    good = []
    for x in range(10000):
        s = str(x).zfill(4)  # 7 превращается в "0007"
        if len(set(s)) == 2 and s.count(s[0]) == 2:
            good.append(s)
    t = int(sys.stdin.readline())
    out = []
    for _ in range(t):
        sys.stdin.readline()
        banned = set(sys.stdin.readline().split())
        total = 0
        for s in good:
            if not set(s) & banned:  # ни одной запрещённой цифры
                total += 1
        out.append(str(total))
    print("\n".join(out))
