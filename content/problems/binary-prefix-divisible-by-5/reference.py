class Solution:
    def prefixesDivBy5(self, nums: list[int]) -> list[bool]:
        weights = (8, 4, 2, 1)
        total = 0
        answer = []
        for i, bit in enumerate(nums):
            total = (total + bit * weights[i % 4]) % 5
            answer.append(total == 0)
        return answer


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 0, 1)
