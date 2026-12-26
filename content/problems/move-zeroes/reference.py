class Solution:
    def moveZeroes(self, nums: list[int]) -> None:
        write = 0
        for read in range(len(nums)):
            if nums[read] != 0:
                nums[write] = nums[read]  # write ≤ read: эту ячейку read уже прочитал
                write += 1
        for i in range(write, len(nums)):
            nums[i] = 0


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 10_000, -2_147_483_648, 2_147_483_647)
