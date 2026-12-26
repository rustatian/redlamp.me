class Solution:
    def findMin(self, nums: list[int]) -> int:
        lo, hi = 0, len(nums) - 1
        while lo < hi:
            mid = (lo + hi) // 2
            if nums[mid] <= nums[-1]:
                hi = mid  # на mid «да»: первое «да» не правее mid
            else:
                lo = mid + 1  # на mid «нет»: индексы от lo до mid тоже «нет»
        return nums[lo]


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    nums = Ints(args[0], 1, 5_000, -5_000, 5_000)
    descents = 0
    for i in range(len(nums) - 1):
        Need(nums[i] != nums[i + 1])
        if nums[i] > nums[i + 1]:
            descents += 1
    # A rotated strictly increasing array drops at most once and ends below nums[0].
    Need(descents == 0 or (descents == 1 and nums[-1] < nums[0]))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, Mulberry32

    random = Mulberry32(seed)

    def sorted_distinct(n: int, lo: int, hi: int) -> list[int]:
        return sorted(Distinct(random, n, lo, hi))

    def rotate(a: list[int], r: int) -> list[int]:
        return a[r:] + a[:r]

    cases: list[list[object]] = [
        [[7]],
        [[2, 1]],
        [[1, 2]],
        [[-5000, 5000]],
        [[5000, -5000]],
    ]
    for _ in range(4):
        n = Between(random, 3, 2000)
        cases.append([rotate(sorted_distinct(n, -5000, 5000), Between(random, 0, n - 1))])
    cases.extend([
        [sorted_distinct(5000, -5000, 5000)],
        [rotate(sorted_distinct(5000, -5000, 5000), 1)],
        [rotate(sorted_distinct(5000, -5000, 5000), 4999)],
    ])
    return Calls(cases)
