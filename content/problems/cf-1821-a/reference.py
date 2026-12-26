def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 20_000)):
        r.Word(r"^[0-9?]{1,5}$")
    r.End()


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
