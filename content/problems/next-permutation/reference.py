class Solution:
    def nextPermutation(self, nums: list[int]) -> None:
        n = len(nums)
        # Справа налево: первое число, которое меньше правого соседа
        i = n - 2
        while i >= 0 and nums[i] >= nums[i + 1]:
            i -= 1
        if i >= 0:
            # Самое правое число хвоста, которое больше nums[i]
            j = n - 1
            while nums[j] <= nums[i]:
                j -= 1
            nums[i], nums[j] = nums[j], nums[i]
        # Хвост после i стоит по невозрастанию: разворот обменами ставит его по возрастанию
        left, right = i + 1, n - 1
        while left < right:
            nums[left], nums[right] = nums[right], nums[left]
            left += 1
            right -= 1


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100, 0, 100)
