def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 200_000)
        r.Int(1, 1_000_000_000)
        r.Int(1, 1_000_000_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys
    from bisect import bisect_left, bisect_right


    def count_pairs(values, x, y):
        keys = sorted((v % x, v % y) for v in values)
        pairs = 0
        for i, (rx, ry) in enumerate(keys):
            need = (-rx % x, ry)
            left = bisect_left(keys, need, i + 1)
            right = bisect_right(keys, need, i + 1)
            pairs += right - left
        return pairs


    read = sys.stdin.readline
    answers = []
    for _ in range(int(read())):
        n, x, y = map(int, read().split())
        values = list(map(int, read().split()))
        answers.append(str(count_pairs(values, x, y)))
    print("\n".join(answers))
