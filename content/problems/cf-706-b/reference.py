def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    for _ in range(n):
        r.Int(1, 100_000)
    q = r.Int(1, 100_000)
    for _ in range(q):
        r.Int(1, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys
    from itertools import accumulate

    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    prices = list(map(int, data[1:1 + n]))
    q = int(data[1 + n])
    top = max(prices)
    cnt = [0] * (top + 1)
    for p in prices:
        cnt[p] += 1
    # c[v] - число цен не больше v; при m ≥ top ответ c[top] = n
    c = list(accumulate(cnt))
    out = []
    for i in range(q):
        m = int(data[2 + n + i])
        out.append(c[min(m, top)])
    print("\n".join(map(str, out)))
