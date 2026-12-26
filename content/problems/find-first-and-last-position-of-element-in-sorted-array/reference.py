class Solution:
    def searchRange(self, nums: list[int], target: int) -> list[int]:
        def lower(x):
            lo, hi = 0, len(nums)
            while lo < hi:
                mid = (lo + hi) // 2
                if nums[mid] >= x:
                    hi = mid  # mid может быть первым «да»
                else:
                    lo = mid + 1  # mid и числа левее него меньше x
            return lo

        left = lower(target)
        right = lower(target + 1)  # индекс первого числа больше target
        if left == right:
            return [-1, -1]
        return [left, right - 1]


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 0, 100_000, -1_000_000_000, 1_000_000_000)
    Need(all(nums[i - 1] <= nums[i] for i in range(1, len(nums))))
    Int(args[1], -1_000_000_000, 1_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)

    def sorted_values(n: int, lo: int, hi: int) -> list[int]:
        return sorted(List(random, n, lo, hi))

    def absent(nums: list[int], lo: int, hi: int) -> int:
        present = set(nums)
        while True:
            x = Between(random, lo, hi)
            if x not in present:
                return x

    wide = sorted_values(100_000, -1_000_000_000, 1_000_000_000)
    cases: list[list[object]] = [
        [[], 0],
        [[], -1_000_000_000],
        [[1], 1],
        [[1], 0],
        [[2, 2, 2, 2, 2], 2],
        [[1, 2, 3], 4],
    ]
    for _ in range(5):
        cases.append([sorted_values(Between(random, 1, 3000), -20, 20), Between(random, -22, 22)])
    cases.extend([
        [[7] * 100_000, 7],
        [wide, wide[Between(random, 0, len(wide) - 1)]],
        [wide, absent(wide, -1_000_000_000, 1_000_000_000)],
    ])
    return Calls(cases)
