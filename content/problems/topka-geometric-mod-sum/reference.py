import sys


def geom_sum(a: int, r: int, k: int, p: int) -> int:
    a %= p
    r %= p
    if r == 0:
        return a
    if r == 1:
        return a * (k % p) % p
    num = (pow(r, k, p) - 1) % p
    inv = pow(r - 1, p - 2, p)
    return a * num % p * inv % p


def main() -> None:
    data = sys.stdin.read().split()
    q = int(data[0])
    out = []
    pos = 1
    for _ in range(q):
        a = int(data[pos])
        r = int(data[pos + 1])
        k = int(data[pos + 2])
        p = int(data[pos + 3])
        pos += 4
        out.append(str(geom_sum(a, r, k, p)))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    q = r.Int(1, 5000)
    for _ in range(q):
        r.Int(0, 10**9 + 7)
        r.Int(0, 10**9 + 7)
        r.Int(1, 10**12)
        p = r.Int(2, 10**9 + 7)
        d = 2
        while d * d <= p:
            Need(p % d != 0)
            d += 1
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)
    primes = [2, 3, 5, 7, 11, 1009, 998_244_353, 1_000_000_007]

    def pack(rows: list[tuple[int, int, int, int]]) -> str:
        return Lines([str(len(rows))] + [f"{a} {r} {k} {p}" for a, r, k, p in rows])

    return [
        pack([(1, 1, 1, 2), (1, 1, 2, 2), (1, 0, 5, 2), (0, 0, 10, 2)]),
        pack([(1, p, 10**12, p) for p in primes]),
        pack([(p - 1, p + 1 if p < 1_000_000_007 else 1, 10**12, p) for p in primes]),
        pack([(1, p - 1, 10**12, p) for p in primes] + [(1, p - 1, 10**12 - 1, p) for p in primes]),
        pack([(Between(random, 0, 10**9), Between(random, 0, 10**9), Between(random, 1, 10**12), 1_000_000_007) for _ in range(100)]),
        pack([(Between(random, 0, 10**9), Between(random, 0, 10**9), Between(random, 1, 10**12), 998_244_353) for _ in range(100)]),
        pack([(Between(random, 1, 1000), Between(random, 0, 20), Between(random, 1, 50), primes[Between(random, 0, 5)]) for _ in range(80)]),
        pack([(10**9, 10**9, 10**12, 1_000_000_007), (10**9, 1, 10**12, 1_000_000_007), (10**9, 0, 10**12, 1_000_000_007)]),
        pack([(Between(random, 0, 10**9), 1, Between(random, 1, 10**12), 1_000_000_007) for _ in range(50)]),
        pack([(Between(random, 0, 10**9), Between(random, 2, 10**9), Between(random, 1, 10**12), 1_000_000_007) for _ in range(1000)]),
        pack([(Between(random, 0, 10**9), Between(random, 2, 10**9), 1, 998_244_353) for _ in range(50)]),
        pack([(p - 1, 2, 10**12, p) for p in primes[1:]]),
    ]
