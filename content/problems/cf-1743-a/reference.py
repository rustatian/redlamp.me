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
