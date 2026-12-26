class Solution:
    def hammingWeight(self, n: int) -> int:
        return n.bit_count()


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 2_147_483_647)
