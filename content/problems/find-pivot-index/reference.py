class Solution:
    def pivotIndex(self, nums: list[int]) -> int:
        n = len(nums)
        p = [0]  # p[i]: сумма первых i чисел
        for x in nums:
            p.append(p[-1] + x)
        for i in range(n):
            if p[i] == p[n] - p[i + 1]:
                return i
        return -1


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 10_000, -1000, 1000)
