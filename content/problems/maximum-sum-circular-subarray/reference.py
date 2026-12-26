class Solution:
    def maxSubarraySumCircular(self, nums: list[int]) -> int:
        total = 0
        cur_max = cur_min = 0
        best = worst = nums[0]
        for x in nums:
            cur_max = max(cur_max + x, x)  # лучшая сумма Subarray, который заканчивается на x
            best = max(best, cur_max)
            cur_min = min(cur_min + x, x)  # худшая сумма Subarray, который заканчивается на x
            worst = min(worst, cur_min)
            total += x
        if best < 0:  # все числа отрицательные: total - worst дало бы пустой Subarray
            return best
        return max(best, total - worst)


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 30_000, -30_000, 30_000)
