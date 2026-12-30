def my_gcd(a: int, b: int) -> int:
    while b != 0:
        a, b = b, a % b
    return a


def prime_factors(n: int) -> list[int]:
    factors: list[int] = []
    d = 2
    while d * d <= n:
        while n % d == 0:
            factors.append(d)
            n //= d
        d += 1
    if n > 1:
        factors.append(n)
    return factors


class Solution:
    def analyzePair(self, a: int, b: int) -> list[int]:
        g = my_gcd(a, b)
        lcm = a // g * b
        factors = prime_factors(a)
        return [g, lcm, len(factors), factors[-1]]


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    Int(args[0], 2, 10_000_000_000)
    Int(args[1], 1, 10_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [2, 1],
        [2, 2],
        [2 * 999_999_937, 999_999_937],
        [9_999_999_967, 9_999_999_929],
        [10**10, 10**10 - 1],
        [1 << 32, (1 << 31) * 3],
        [2 * 3 * 5 * 7 * 11 * 13 * 17 * 19, 210],
        [99_991 * 99_989, 99_991 * 17],
        [Between(random, 2, 10**6), Between(random, 1, 10**6)],
        [Between(random, 10**7, 10**9), Between(random, 10**7, 10**9)],
        [Between(random, 10**8, 10**10), Between(random, 10**8, 10**10)],
        [10**9 + 7, 10**9 + 9],
    ]
    return Calls(cases)
