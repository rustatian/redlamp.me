def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 20_000)):
        r.Word("0123456789?", 1, 5)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32, RandomText, Repeat

    random = Mulberry32(seed)

    def cases(t: int, lo: int, hi: int) -> str:
        return Lines(
            [
                str(t),
                *Repeat(
                    t,
                    lambda: RandomText(random, Between(random, lo, hi), "???0123456789"),
                ),
            ]
        )

    return [
        "1\n?\n",
        "1\n0\n",
        "1\n?????\n",
        "1\n99999\n",
        "4\n0????\n00000\n0\n0?\n",
        "3\n10000\n?0000\n9\n",
        *Repeat(6, lambda: cases(Between(random, 2, 30), 1, 5)),
        cases(20_000, 5, 5),
        cases(20_000, 1, 5),
    ]


if __name__ == "__main__":
    import sys

    t = int(sys.stdin.readline())
    out = []
    for _ in range(t):
        s = sys.stdin.readline().strip()
        # первая позиция: 0 вариантов для 0, 1 для другой цифры, 9 для ?
        if s[0] == "0":
            ways = 0
        elif s[0] == "?":
            ways = 9
        else:
            ways = 1
        # остальные позиции: 10 вариантов для ?, 1 для цифры
        for i in range(1, len(s)):
            if s[i] == "?":
                ways *= 10
        out.append(ways)
    print("\n".join(map(str, out)))
