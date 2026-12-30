def phi_single(n: int) -> int:
    res = n
    d = 2
    while d * d <= n:
        if n % d == 0:
            while n % d == 0:
                n //= d
            res = res // d * (d - 1)
        d += 1
    if n > 1:
        res = res // n * (n - 1)
    return res


class Solution:
    def computeTotients(self, nums: list[int]) -> list[int]:
        return [phi_single(x) for x in nums]


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 50, 1, 10**10)


def generate_hidden(seed: int) -> list[str]:
    from gen import Calls, List, Mulberry32

    random = Mulberry32(seed)
    primorials = [2, 6, 30, 210, 2310, 30030, 510510, 9699690, 223092870, 6469693230]
    prime_powers = [2**33, 3**20, 5**14, 7**11, 11**9, 99991**2]
    big_primes = [9_999_999_967, 9_999_999_929, 9_999_999_889, 9_999_999_847, 9_999_999_817]
    return Calls([
        [[1]],
        [[2]],
        [list(range(1, 51))],
        [primorials],
        [prime_powers],
        [big_primes],
        [[99_991 * 99_989, 99_991 * 99_991, 10**10 - 1, 10**10]],
        [List(random, 50, 1, 10**6)],
        [List(random, 50, 10**7, 10**9)],
        [List(random, 50, 10**9, 10**10)],
    ])
