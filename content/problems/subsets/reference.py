class Solution:
    def subsets(self, nums: list[int]) -> list[list[int]]:
        n = len(nums)
        res = []
        for mask in range(1 << n):
            # бит i числа mask равен 1: берём nums[i]
            res.append([nums[i] for i in range(n) if mask >> i & 1])
        return res


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    nums = Ints(args[0], 1, 10, -10, 10)
    Need(len(set(nums)) == len(nums))
