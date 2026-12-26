def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        r.Int(1, n)
        r.Signed(-1_000_000_000, 1_000_000_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Signed(-1_000_000_000, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    def ski_resort(k: int, q: int, a: list[int]) -> str:
        return f"{len(a)} {k} {q}\n{Join(a)}\n"

    def small(n: int) -> str:
        return ski_resort(Between(random, 1, n), Between(random, -5, 5), List(random, n, -5, 5))

    q = Between(random, -1_000_000_000, 1_000_000_000)
    out = [
        "1\n1 1 5\n5\n",
        "1\n1 1 4\n5\n",
        "1\n3 3 0\n0 0 0\n",
        "1\n3 1 -1000000000\n1000000000 -1000000000 1000000000\n",
    ]
    for _ in range(4):
        out.append(Tests([small(Between(random, 1, 30)) for _ in range(100)]))
    # Checking every pair of borders takes about 2 * 10^10 checks for n = 200_000.
    out.extend([
        Tests([ski_resort(1, q, [q] * 200_000)]),
        Tests([ski_resort(1000, 999_000_000, List(random, 200_000, -1_000_000_000, 1_000_000_000))]),
        Tests([small(20) for _ in range(10_000)]),
        Tests([ski_resort(100_000, 1_000_000_000, List(random, 200_000, -1_000_000_000, 1_000_000_000))]),
    ])
    return out


if __name__ == "__main__":
    import sys


    def ways(run, k):
        # m - число подходящих длин для первого дня блока
        m = run - k + 1
        return m * (m + 1) // 2 if m > 0 else 0


    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n, k, q = int(data[pos]), int(data[pos + 1]), int(data[pos + 2])
        pos += 3
        run = 0
        res = 0
        for i in range(pos, pos + n):
            if int(data[i]) <= q:
                run += 1
            else:
                # горячий день закрыл блок из run дней
                res += ways(run, k)
                run = 0
        res += ways(run, k)
        pos += n
        out.append(res)
    print("\n".join(map(str, out)))
