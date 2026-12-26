class Solution:
    def containsDuplicate(self, nums: list[int]) -> bool:
        a = sorted(nums)
        for i in range(1, len(a)):
            if a[i] == a[i - 1]:  # равные числа стоят рядом
                return True
        return False


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, -1_000_000_000, 1_000_000_000)
