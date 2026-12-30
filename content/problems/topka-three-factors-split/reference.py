import sys


def can_split(n: int) -> bool:
    a = 0
    d = 2
    while d * d <= n:
        if n % d == 0:
            a = d
            break
        d += 1
    if a == 0:
        return False

    rem = n // a
    b = 0
    d = a + 1
    while d * d <= rem:
        if rem % d == 0:
            b = d
            break
        d += 1
    if b == 0:
        return False
    return rem // b > b


def main() -> None:
    data = sys.stdin.read().split()
    t = int(data[0])
    out = ["YES" if can_split(int(data[i + 1])) else "NO" for i in range(t)]
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    t = r.Int(1, 50)
    for _ in range(t):
        r.Int(2, 10**9)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32

    random = Mulberry32(seed)

    def pack(vals: list[int]) -> str:
        return Lines([str(len(vals))] + [str(v) for v in vals])

    small = list(range(2, 42))
    prime_powers = [8, 16, 32, 64, 128, 27, 81, 243, 729, 125, 625, 3125, 49, 343]
    products = [
        2 * 3 * 5,
        2 * 2 * 3,
        2 * 3 * 3,
        2 * 2 * 2 * 3,
        3 * 5 * 7,
        2 * 3 * 3 * 5,
        997 * 991,
        1000 * 997,
        1009 * 1013,
        31607 * 31627,
    ]
    big_primes = [999_999_937 - i for i in (0, 8, 16, 20, 30)] + [
        999_999_929,
        999_999_893,
        999_999_883,
        999_999_797,
        999_999_761,
    ]
    return [
        pack([24]),
        pack([23]),
        pack(small),
        pack(prime_powers),
        pack(products),
        pack([big_primes[0]] * 10),
        pack(big_primes + [10**9, 10**9 - 1, 2**29, 3**18, 5**12]),
        pack([Between(random, 2, 500) for _ in range(50)]),
        pack([Between(random, 10**5, 10**7) for _ in range(50)]),
        pack([Between(random, 10**8, 10**9) for _ in range(50)]),
    ]
