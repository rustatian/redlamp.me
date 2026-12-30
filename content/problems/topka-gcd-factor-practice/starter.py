def my_gcd(a: int, b: int) -> int:
    # TODO: пока b != 0, обновляй a, b = b, a % b.
    # TODO: верни a.
    pass


def prime_factors(n: int) -> list[int]:
    # TODO: перебирай d начиная с 2, пока d * d <= n.
    # TODO: пока n % d == 0, добавляй d в список и дели n //= d.
    # TODO: после цикла проверь if n > 1 и добавь n.
    pass


class Solution:
    def analyzePair(self, a: int, b: int) -> list[int]:
        g = my_gcd(a, b)
        lcm = a // g * b
        factors = prime_factors(a)
        return [g, lcm, len(factors), factors[-1]]
