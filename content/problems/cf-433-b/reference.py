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
