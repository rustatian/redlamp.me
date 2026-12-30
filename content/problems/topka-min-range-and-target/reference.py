import sys


def main() -> None:
    data = sys.stdin.read().split()
    t = int(data[0])
    out: list[str] = []
    pos = 1
    for _ in range(t):
        n = int(data[pos])
        x = int(data[pos + 1])
        pos += 2
        if (n & x) != x:
            out.append("-1")
        elif n == x:
            out.append(str(n))
        else:
            hi = (n ^ x).bit_length() - 1
            step = 1 << (hi + 1)
            m = (n & ~(step - 1)) + step
            k = (n ^ m).bit_length()
            out.append(str(m) if ((n >> k) << k) == x else "-1")
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    t = r.Int(1, 30_000)
    lim = 1 << 60
    for _ in range(t):
        r.Int(0, lim)
        r.Int(0, lim)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(pairs: list[tuple[int, int]]) -> str:
        return Lines([str(len(pairs))] + [f"{n} {x}" for n, x in pairs])

    hi = 1 << 60
    return [
        pack([(0, 0), (1, 0), (0, 1), (hi, hi), (hi, 0)]),
        pack([(1 << k, 0) for k in range(1, 60)]),
        pack([((1 << k) - 1, 1 << (k - 1)) for k in range(2, 55)]),
        pack([(10, 0), (11, 8), (12, 8), (13, 8), (15, 8)]),
        pack([(n, n & Between(random, 0, n)) for n in [Between(random, 1, 10**9) for _ in range(5000)]]),
        pack([(Between(random, 0, 10**6), Between(random, 0, 10**6)) for _ in range(5000)]),
        pack([(hi - 1, hi - 2), (hi - 1, 1 << 59), (hi - 3, 1 << 59)]),
        pack([((1 << 50) + i, 1 << 50) for i in range(4000)]),
        pack([(i, i) for i in range(5000)]),
        pack([(i, i & (i - 1)) for i in range(1, 5001)]),
    ]
