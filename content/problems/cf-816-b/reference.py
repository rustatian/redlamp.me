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
