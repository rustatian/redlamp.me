class Solution:
    def minBitFlips(self, start: int, goal: int) -> int:
        diff = start ^ goal
        return diff.bit_count()


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    Int(args[0], 0, 1_000_000_000)
    Int(args[1], 0, 1_000_000_000)
