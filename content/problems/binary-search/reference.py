class Solution:
    def search(self, nums: list[int], target: int) -> int:
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[mid] < target:
                lo = mid + 1  # слева от mid числа не больше nums[mid]: target там нет
            else:
                hi = mid - 1  # справа от mid числа не меньше nums[mid]: target там нет
        return -1


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 10_000, -9999, 9999)
    for i in range(1, len(nums)):
        Need(nums[i - 1] < nums[i])
    Int(args[1], -9999, 9999)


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

    first = sorted_distinct(10_000, -9999, 9999)
    last = sorted_distinct(10_000, -9999, 9999)
    missing = sorted_distinct(10_000, -9999, 9999)
    cases: list[list[object]] = [
        [[5], 5],
        [[5], -9999],
        [[-9999], 9999],
        [[1, 3], 0],
        [[1, 3], 3],
        [[1, 3], 2],
    ]
    for _ in range(5):
        nums = sorted_distinct(Between(random, 2, 2000), -9999, 9999)
        cases.append([nums, member_or_any(nums, -9999, 9999)])
    cases.extend([
        [first, first[0]],
        [last, last[-1]],
        [missing, absent(missing, -9999, 9999)],
    ])
    return Calls(cases)
