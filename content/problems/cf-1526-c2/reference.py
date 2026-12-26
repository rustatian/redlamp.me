def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 200_000)
    for _ in range(n):
        r.Signed(-1_000_000_000, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys
    import heapq

    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    h = []
    health = 0
    for i in range(1, n + 1):
        x = int(data[i])
        health += x
        heapq.heappush(h, x)
        if health < 0:
            # наименьшее число Heap не больше x, поэтому одного удаления хватает
            health -= heapq.heappop(h)
    print(len(h))
