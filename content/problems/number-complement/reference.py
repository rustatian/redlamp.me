class Solution:
    def findComplement(self, num: int) -> int:
        width = num.bit_length()
        mask = (1 << width) - 1
        return num ^ mask


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 2_147_483_647)
