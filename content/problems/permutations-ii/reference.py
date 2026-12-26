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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, List, Mulberry32, Repeat, Sample

    random = Mulberry32(seed)
    tests = [
        Call([0]),
        Call([1, 1]),
        Call([2, 2, 2]),
        Call([1, 1, 2]),
        Call([-10, 10]),
        Call([-3] * 8),
        *Repeat(6, lambda: Call(List(random, Between(random, 3, 6), -2, 2))),
    ]
    # 8 different values produce 40,320 permutations, which exceeds the 1,000,000-character output limit.
    # One repeated value halves the count. 8 values in [-3, 3] always repeat a value.
    values = Sample(random, 7, -10, 10)
    return [
        *tests,
        Call([values[0], *values]),
        Call(List(random, 8, -3, 3)),
    ]
