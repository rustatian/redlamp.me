def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 200_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, n)
    r.End()


if __name__ == "__main__":
    import sys

    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n = int(data[pos])
        l = 1
        ans = 0
        for r in range(1, n + 1):
            a = int(data[pos + r])
            l = max(l, r - a + 1)  # a_r стоит на месте r - l + 1, и нужно a_r >= r - l + 1
            ans += r - l + 1
        pos += n + 1
        out.append(str(ans))
    print("\n".join(out))
