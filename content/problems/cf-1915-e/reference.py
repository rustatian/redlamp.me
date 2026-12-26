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
