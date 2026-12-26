class Solution:
    def getFinalState(self, nums: list[int], k: int, multiplier: int) -> list[int]:
        for _ in range(k):
            j = 0
            for i in range(1, len(nums)):
                if nums[i] < nums[j]:  # строго меньше: из равных остаётся первый индекс
                    j = i
            nums[j] *= multiplier
        return nums


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 3)
    Ints(args[0], 1, 100, 1, 100)
    Int(args[1], 1, 10)
    Int(args[2], 1, 5)
