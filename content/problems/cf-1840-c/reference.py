def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        r.Int(1, n)
        r.Signed(-1_000_000_000, 1_000_000_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Signed(-1_000_000_000, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys


    def ways(run, k):
        # m - число подходящих длин для первого дня блока
        m = run - k + 1
        return m * (m + 1) // 2 if m > 0 else 0


    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n, k, q = int(data[pos]), int(data[pos + 1]), int(data[pos + 2])
        pos += 3
        run = 0
        res = 0
        for i in range(pos, pos + n):
            if int(data[i]) <= q:
                run += 1
            else:
                # горячий день закрыл блок из run дней
                res += ways(run, k)
                run = 0
        res += ways(run, k)
        pos += n
        out.append(res)
    print("\n".join(map(str, out)))
