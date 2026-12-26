class Solution:
    def superPow(self, a: int, b: list[int]) -> int:
        period = 570
        remainder = 0
        for digit in b:
            remainder = (10 * remainder + digit) % period
        if remainder == 0:
            remainder = period
        return pow(a, remainder, 1337)


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    Int(args[0], 1, 2_147_483_647)
    b = Ints(args[1], 1, 2_000, 0, 9)
    Need(b[0] != 0)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32
    random = Mulberry32(seed)
    max_int32 = 2_147_483_647

    def digits(n: int) -> list[int]:
        d = List(random, n, 0, 9)
        d[0] = Between(random, 1, 9)
        return d

    return Calls([
        [2, [3]],
        [2, [1, 0]],
        [1, [4, 3, 3, 8, 5, 2]],
        [1337, digits(5)],
        [1338, digits(5)],
        [2674, digits(5)],
        *([Between(random, 1, max_int32), digits(n)] for n in (10, 100, 1000)),
        [Between(random, 1, max_int32), digits(2000)],
        [max_int32, [9] * 2000],
        [2, [1] + [0] * 1999],
    ])
