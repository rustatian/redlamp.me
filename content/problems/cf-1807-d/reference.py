def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    sum_n = 0
    sum_q = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(1, 200_000)
        q = r.Int(1, 200_000)
        sum_n += n
        sum_q += q
        Need(sum_n <= 200_000 and sum_q <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
        for _ in range(q):
            lo = r.Int(1, n)
            r.Int(lo, n)
            r.Int(1, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys

    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n, q = int(data[pos]), int(data[pos + 1])
        pos += 2
        # p[i] = a[1] + ... + a[i], p[0] = 0
        p = [0] * (n + 1)
        for i in range(1, n + 1):
            p[i] = p[i - 1] + int(data[pos])
            pos += 1
        total = p[n]
        for _ in range(q):
            l, r, k = int(data[pos]), int(data[pos + 1]), int(data[pos + 2])
            pos += 3
            # убираем старую сумму отрезка, добавляем r - l + 1 чисел k
            s = total - (p[r] - p[l - 1]) + k * (r - l + 1)
            out.append("YES" if s % 2 == 1 else "NO")
    print("\n".join(out))
