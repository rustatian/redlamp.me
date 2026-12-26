class Solution:
    def searchInsert(self, nums: list[int], target: int) -> int:
        lo, hi = 0, len(nums)
        while lo < hi:
            mid = (lo + hi) // 2
            if nums[mid] >= target:
                hi = mid  # mid может быть первым «да»
            else:
                lo = mid + 1  # mid и числа левее него меньше target
        return lo


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 10_000, -10_000, 10_000)
    for i in range(1, len(nums)):
        Need(nums[i - 1] < nums[i])
    Int(args[1], -10_000, 10_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, Mulberry32

    random = Mulberry32(seed)

    def sorted_distinct(n: int, lo: int, hi: int) -> list[int]:
        return sorted(Distinct(random, n, lo, hi))

    def absent(nums: list[int], lo: int, hi: int) -> int:
        present = set(nums)
        while True:
            x = Between(random, lo, hi)
            if x not in present:
                return x

    def member_or_any(nums: list[int], lo: int, hi: int) -> int:
        if random() < 0.5:
            return nums[Between(random, 0, len(nums) - 1)]
        return Between(random, lo, hi)

    low = sorted_distinct(10_000, -9999, 10_000)
    high = sorted_distinct(10_000, -10_000, 9999)
    middle = sorted_distinct(10_000, -10_000, 10_000)
    cases: list[list[object]] = [
        [[7], 7],
        [[7], -10_000],
        [[7], 10_000],
        [[-10_000, 10_000], 0],
        [[-10_000, 10_000], -10_000],
        [[-10_000, 10_000], 10_000],
    ]
    for _ in range(5):
        nums = sorted_distinct(Between(random, 2, 2000), -10_000, 10_000)
        cases.append([nums, member_or_any(nums, -10_000, 10_000)])
    cases.extend([
        [low, -10_000],
        [high, 10_000],
        [middle, absent(middle, -1000, 1000)],
    ])
    return Calls(cases)
