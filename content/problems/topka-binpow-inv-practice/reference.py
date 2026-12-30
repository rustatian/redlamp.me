def binpow(base: int, exp: int, mod: int) -> int:
    res = 1 % mod
    base %= mod
    while exp > 0:
        if exp & 1:
            res = res * base % mod
        base = base * base % mod
        exp >>= 1
    return res


def mod_inv(x: int, p: int) -> int:
    return binpow(x, p - 2, p)


class Solution:
    def modEvaluate(self, a: int, b: int, e: int, c: int, p: int) -> list[int]:
        power = binpow(a, e, p)
        quotient = (b % p) * mod_inv(c, p) % p
        return [power, quotient]


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 5)
    a = Int(args[0], 1, 10**9)
    b = Int(args[1], 1, 10**9)
    e = Int(args[2], 0, 10**18)
    c = Int(args[3], 1, 10**9 + 6)
    p = Int(args[4], 3, 10**9 + 7)
    Need(c < p and a >= 1 and b >= 1 and e >= 0)
    d = 2
    while d * d <= p:
        Need(p % d != 0)
        d += 1


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    primes = [3, 5, 7, 11, 13, 97, 1009, 998_244_353, 1_000_000_007, 1_000_000_009]
    cases = [
        [1, 1, 0, 1, 3],
        [2, 10**9, 10**18, 998_244_352, 998_244_353],
        [10**9, 1, 1, 2, 1_000_000_007],
        [999_999_999, 500_000_003, 10**18 - 1, 999_999_937, 1_000_000_007],
        [7, 42, 10**12 + 3, 1008, 1009],
        [123456, 654321, 0, 96, 97],
        [Between(random, 1, 10**9), Between(random, 1, 10**9), Between(random, 0, 10**18), Between(random, 1, 998_244_352), 998_244_353],
        [Between(random, 1, 10**9), Between(random, 1, 10**9), Between(random, 0, 10**18), Between(random, 1, 1_000_000_006), 1_000_000_007],
        [Between(random, 1, 10**9), Between(random, 1, 10**9), Between(random, 1, 10**18), Between(random, 1, 12), 13],
        [Between(random, 1, 10**9), Between(random, 1, 10**9), Between(random, 1, 10**9), Between(random, 1, primes[4] - 1), primes[4]],
        [Between(random, 1, 10**9), Between(random, 1, 10**9), Between(random, 0, 10**18), Between(random, 1, 1_000_000_006), 1_000_000_007],
        [Between(random, 1, 10**9), Between(random, 1, 10**9), Between(random, 10**17, 10**18), Between(random, 1, 998_244_352), 998_244_353],
    ]
    return Calls(cases)
