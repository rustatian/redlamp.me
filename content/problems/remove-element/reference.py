class Solution:
    def removeElement(self, nums: list[int], val: int) -> int:
        i, end = 0, len(nums)
        while i < end:
            if nums[i] == val:
                end -= 1
                nums[i] = nums[end]  # число с конца ещё не проверено, поэтому i остаётся
            else:
                i += 1
        return end


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 0, 100, 0, 50)
    Int(args[1], 0, 100)
