def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    total = 0
    for _ in range(n):
        total += r.Int(1, 1_000)
    Need(total <= 1_000_000)
    m = r.Int(1, 100_000)
    for _ in range(m):
        r.Int(1, total)
    r.End()


if __name__ == "__main__":
    import sys

    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    # owner[k] - номер горки червяка с номером k + 1
    owner = []
    for i in range(n):
        owner += [i + 1] * int(data[1 + i])
    out = [owner[int(q) - 1] for q in data[2 + n:]]
    print("\n".join(map(str, out)))
