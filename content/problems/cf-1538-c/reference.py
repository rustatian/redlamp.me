def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(1, 200_000)
        lo = r.Int(1, 1_000_000_000)
        r.Int(lo, 1_000_000_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys
    from bisect import bisect_right


    def count(a, x):
        # число пар i < j с суммой a[i] + a[j] <= x, Array a отсортирован
        res = 0
        for i in range(len(a)):
            # j ищем только справа от i: a[j] <= x - a[i] для j от i + 1 до end - 1
            end = bisect_right(a, x - a[i], i + 1)
            res += end - (i + 1)
        return res


    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n, l, r = int(data[pos]), int(data[pos + 1]), int(data[pos + 2])
        a = sorted(map(int, data[pos + 3:pos + 3 + n]))
        pos += 3 + n
        # пары с суммой от l до r: пары с суммой не больше r без пар с суммой не больше l - 1
        out.append(count(a, r) - count(a, l - 1))
    print("\n".join(map(str, out)))
