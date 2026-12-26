def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(0, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import heapq
    import sys

    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n = int(data[pos])
        h = []  # доступные бонусы со знаком минус: -h[0] равно наибольшему бонусу
        total = 0
        for i in range(pos + 1, pos + 1 + n):
            s = int(data[i])
            if s > 0:
                heapq.heappush(h, -s)
            elif h:
                # герой берёт наибольший доступный бонус
                total += -heapq.heappop(h)
        pos += 1 + n
        out.append(str(total))
    print("\n".join(out))
