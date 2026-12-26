def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 200_000)
    Need(n % 2 == 1)
    r.Int(1, 1_000_000_000)
    for _ in range(n):
        r.Int(1, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys

    data = sys.stdin.buffer.read().split()
    n, k = int(data[0]), int(data[1])
    a = sorted(map(int, data[2:2 + n]))
    med = n // 2
    # первые c чисел из a[med:] подняты до уровня level
    level, c = a[med], 1
    for i in range(med + 1, n):
        need = c * (a[i] - level)
        if need > k:
            break
        k -= need
        level = a[i]
        c += 1
    print(level + k // c)
