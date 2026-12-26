def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        r.Int(1, 1_000_000_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)

    def block_with(v: int, a: list[int]) -> str:
        return f"{len(a)} {v}\n{Join(a)}\n"

    def tests(t: int, fixed_n: int | None) -> str:
        parts: list[str] = []
        for _ in range(t):
            x = Between(random, 1, 1_000_000_000)
            n = Between(random, 1, 200) if fixed_n is None else fixed_n
            hi = Between(random, 1, 1_000_000_000)
            parts.append(block_with(x, List(random, n, 1, hi)))
        return f"{t}\n" + "".join(parts)

    out = [
        "1\n1 1\n1\n",
        "1\n1 1000000000\n1\n",
        "1\n1 1\n1000000000\n",
        "1\n3 1\n2 2 2\n",
        "1\n2 1000000000\n1000000000 1000000000\n",
        "1\n" + block_with(1, [1_000_000_000] * 200_000),
    ]
    for _ in range(4):
        out.append(tests(Between(random, 1, 50), None))
    # A linear scan over h = 1, 2, ... with a check of all columns takes more than 10^11 steps.
    out.extend([
        "1\n" + block_with(1_000_000_000, List(random, 200_000, 1, 1_000_000_000)),
        tests(10_000, 20),
        "1\n" + block_with(1_000_000_000, List(random, 200_000, 100_000_000, 1_000_000_000)),
    ])
    return out


if __name__ == "__main__":
    import sys

    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n, x = int(data[pos]), int(data[pos + 1])
        a = sorted(map(int, data[pos + 2:pos + 2 + n]))
        pos += 2 + n
        # total - сумма k самых низких столбцов
        k, total = 0, 0
        while k < n:
            # вода, чтобы поднять k + 1 самых низких столбцов до высоты a[k]
            need = (k + 1) * a[k] - (total + a[k])
            if need > x:
                break
            total += a[k]
            k += 1
        # в формуле участвуют k самых низких столбцов: k * h - total <= x
        out.append((x + total) // k)
    print("\n".join(map(str, out)))
