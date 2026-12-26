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
