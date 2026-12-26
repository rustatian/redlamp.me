def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 200_000)
    Need(n % 2 == 1)
    r.Int(1, 1_000_000_000)
    for _ in range(n):
        r.Int(1, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)

    def block_with(v: int, a: list[int]) -> str:
        return f"{len(a)} {v}\n{Join(a)}\n"

    out = [
        "1 1\n1\n",
        "1 1000000000\n1000000000\n",
        "3 1\n5 5 5\n",
        "3 1000000000\n1 1 1\n",
        "5 3\n1 1 9 9 9\n",
    ]
    for _ in range(5):
        k = Between(random, 1, 1_000_000_000)
        n = 2 * Between(random, 0, 1500) + 1
        hi = Between(random, 1, 1_000_000_000)
        out.append(block_with(k, List(random, n, 1, hi)))
    # Raising the median by 1 at a time with a scan of 10^5 numbers takes at least 10^9 steps.
    out.extend([
        block_with(1_000_000_000, List(random, 199_999, 1, 1_000_000_000)),
        block_with(1_000_000_000, [1] * 199_999),
        block_with(1_000_000_000, [1_000_000_000] * 199_999),
    ])
    return out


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
