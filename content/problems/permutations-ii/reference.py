class Solution:
    def permuteUnique(self, nums: list[int]) -> list[list[int]]:
        nums.sort()  # первый вариант в Lexicographic Order
        n = len(nums)
        result = [nums[:]]
        while True:
            i = n - 2
            while i >= 0 and nums[i] >= nums[i + 1]:
                i -= 1
            if i < 0:
                return result  # весь nums не возрастает: это последний вариант
            j = n - 1
            while nums[j] <= nums[i]:
                j -= 1
            nums[i], nums[j] = nums[j], nums[i]
            nums[i + 1:] = nums[i + 1:][::-1]
            result.append(nums[:])


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 8, -10, 10)
