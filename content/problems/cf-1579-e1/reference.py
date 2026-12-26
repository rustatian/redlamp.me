def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 1_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        total += n
        Need(total <= 200_000)
        seen = [False] * (n + 1)
        for _ in range(n):
            x = r.Int(1, n)
            Need(not seen[x])
            seen[x] = True
    r.End()


if __name__ == "__main__":
    import sys
    from collections import deque

    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n = int(data[pos])
        d = deque()
        # первое число: Deque пуст, начало и конец совпадают
        d.append(int(data[pos + 1]))
        for i in range(pos + 2, pos + 1 + n):
            x = int(data[i])
            # [x, d[0], ...] или [d[0], ..., x]: первое различие x и d[0]
            if x < d[0]:
                d.appendleft(x)
            else:
                d.append(x)
        pos += 1 + n
        out.append(" ".join(map(str, d)))
    print("\n".join(out))
