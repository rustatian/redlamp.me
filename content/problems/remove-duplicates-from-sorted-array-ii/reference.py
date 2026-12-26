class Solution:
    def removeDuplicates(self, nums: list[int]) -> int:
        write = min(2, len(nums))  # первые два числа остаются всегда
        for read in range(2, len(nums)):
            if nums[read] != nums[write - 2]:  # равные числа идут подряд
                nums[write] = nums[read]
                write += 1
        return write


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    a = Ints(args[0], 1, 30_000, -10_000, 10_000)
    Need(all(a[i] <= a[i + 1] for i in range(len(a) - 1)))
