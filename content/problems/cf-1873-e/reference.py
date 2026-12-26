def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        r.Int(1, 1_000_000_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys

    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n, x = int(data[pos]), int(data[pos + 1])
        a = sorted(map(int, data[pos + 2:pos + 2 + n]))
        pos += 2 + n
        # total - сумма k самых низких столбцов
        k, total = 0, 0
        while k < n:
            # вода, чтобы поднять k + 1 самых низких столбцов до высоты a[k]
            need = (k + 1) * a[k] - (total + a[k])
            if need > x:
                break
            total += a[k]
            k += 1
        # в формуле участвуют k самых низких столбцов: k * h - total <= x
        out.append((x + total) // k)
    print("\n".join(map(str, out)))
