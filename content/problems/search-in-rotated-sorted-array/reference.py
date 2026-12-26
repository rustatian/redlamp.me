class Solution:
    def search(self, nums: list[int], target: int) -> int:
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[lo] <= nums[mid]:  # отрезок [lo, mid] упорядочен
                if nums[lo] <= target < nums[mid]:
                    hi = mid - 1
                else:
                    lo = mid + 1
            else:  # отрезок [mid, hi] упорядочен
                if nums[mid] < target <= nums[hi]:
                    lo = mid + 1
                else:
                    hi = mid - 1
        return -1


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 5_000, -10_000, 10_000)
    Int(args[1], -10_000, 10_000)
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

    # Return a rotated array of n different numbers and the index of its minimum.
    def rotated(n: int, r: int) -> tuple[list[int], int]:
        return rotate(sorted_distinct(n, -10_000, 10_000), r), (n - r) % n

    at_min, p = rotated(5000, Between(random, 0, 4999))
    before_min, q = rotated(5000, Between(random, 1, 4999))
    missing, _ = rotated(5000, Between(random, 0, 4999))
    cases: list[list[object]] = [
        [[1], 0],
        [[1], 1],
        [[1, 3], 3],
        [[3, 1], 1],
        [[3, 1], 2],
        [[5, 1, 3], 5],
    ]
    for _ in range(4):
        n = Between(random, 3, 2000)
        nums, _ = rotated(n, Between(random, 0, n - 1))
        cases.append([nums, member_or_any(nums, -10_000, 10_000)])
    cases.extend([
        [at_min, at_min[p]],
        [before_min, before_min[q - 1]],
        [missing, absent(missing, -10_000, 10_000)],
    ])
    return Calls(cases)
