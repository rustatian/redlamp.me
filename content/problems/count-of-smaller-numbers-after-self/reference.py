class Solution:
    def countSmaller(self, nums: list[int]) -> list[int]:
        shift = 10_000
        size = 20_001
        b = 142
        cnt = [0] * size
        b_sum = [0] * ((size + b - 1) // b)
        ans = [0] * len(nums)

        for i in range(len(nums) - 1, -1, -1):
            v = nums[i] + shift
            blk = v // b
            total = 0
            for j in range(blk):
                total += b_sum[j]
            start = blk * b
            for j in range(start, v):
                total += cnt[j]
            ans[i] = total
            cnt[v] += 1
            b_sum[blk] += 1
        return ans


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, -10_000, 10_000)
