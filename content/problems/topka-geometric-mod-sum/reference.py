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

    def is_prime(n: int) -> bool:
        if n < 2:
            return False
        for small in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
            if n == small:
                return True
            if n % small == 0:
                return False
        d = n - 1
        s = 0
        while d & 1 == 0:
            d >>= 1
            s += 1
        for a in (2, 7, 61):
            if a >= n:
                continue
            x = pow(a, d, n)
            if x == 1 or x == n - 1:
                continue
            for _ in range(s - 1):
                x = x * x % n
                if x == n - 1:
                    break
            else:
                return False
        return True

    r = Reader(raw_input)
    q = r.Int(1, 5000)
    seen_primes: set[int] = set()
    for _ in range(q):
        r.Int(0, 10**9 + 7)
        r.Int(0, 10**9 + 7)
        r.Int(1, 10**12)
        p = r.Int(2, 10**9 + 7)
        if p not in seen_primes:
            Need(is_prime(p))
            seen_primes.add(p)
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
        pack([(Between(random, 0, 10**9), Between(random, 2, 10**9), Between(random, 1, 10**12), 1_000_000_007) for _ in range(5000)]),
        pack([(Between(random, 0, 10**9), Between(random, 2, 10**9), 1, 998_244_353) for _ in range(50)]),
        pack([(p - 1, 2, 10**12, p) for p in primes[1:]]),
    ]
