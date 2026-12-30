def binpow(base: int, exp: int, mod: int) -> int:
    # TODO: возведи base в степень exp по модулю mod через биты exp.
    pass


def mod_inv(x: int, p: int) -> int:
    # TODO: верни обратный элемент к x по простому модулю p.
    pass


class Solution:
    def modEvaluate(self, a: int, b: int, e: int, c: int, p: int) -> list[int]:
        power = binpow(a, e, p)
        quotient = (b % p) * mod_inv(c, p) % p
        return [power, quotient]
