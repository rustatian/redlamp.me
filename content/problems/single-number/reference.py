class Solution:
    def singleNumber(self, nums: list[int]) -> int:
        result = 0
        for x in nums:
            result ^= x
        return result


def validate(raw_input: str) -> None:
    from collections import Counter
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    counts = Counter(Ints(args[0], 1, 30_000, -30_000, 30_000))
    singles = 0
    for count in counts.values():
        Need(count <= 2)
        if count == 1:
            singles += 1
    Need(singles == 1)
