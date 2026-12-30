import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    t = int(data[1])
    bits = [1 << (int(x) - 1) for x in data[2 : 2 + n]]
    ans = 0
    for mask in range(1, 1 << t):
        run = 0
        total = 0
        for b in bits:
            if b & mask:
                run += 1
                total += run
            else:
                run = 0
        if (t - mask.bit_count()) & 1:
            ans -= total
        else:
            ans += total
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 20_000)
    t = r.Int(1, 8)
    for _ in range(n):
        r.Int(1, t)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Lines, List, Mulberry32

    random = Mulberry32(seed)

    def pack(t: int, colors: list[int]) -> str:
        return Lines([f"{len(colors)} {t}", Join(colors)])

    return [
        pack(1, [1]),
        pack(2, [1] * 100),
        pack(2, [1 if i % 2 == 0 else 2 for i in range(500)]),
        pack(3, [1, 2, 3] * 100),
        pack(4, [1, 2, 3] * 50 + [4]),
        pack(8, [i % 8 + 1 for i in range(2000)]),
        pack(8, List(random, 20_000, 1, 8)),
        pack(5, List(random, 5000, 1, 5)),
        pack(6, [1] * 500 + [2, 3, 4, 5, 6] + [1] * 500),
        pack(7, [Between(random, 1, 7) for _ in range(3000)]),
        pack(4, [1, 1, 2, 2, 3, 3, 4, 4]),
        pack(8, [1] * 19_993 + [2, 3, 4, 5, 6, 7, 8]),
    ]
