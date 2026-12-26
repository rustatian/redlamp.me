class Solution:
    def subarraysWithKDistinct(self, nums: list[int], k: int) -> int:
        return self.at_most(nums, k) - self.at_most(nums, k - 1)

    def at_most(self, nums: list[int], m: int) -> int:
        cnt = {}
        l = 0
        res = 0
        for r in range(len(nums)):
            cnt[nums[r]] = cnt.get(nums[r], 0) + 1
            while len(cnt) > m:
                cnt[nums[l]] -= 1
                if cnt[nums[l]] == 0:
                    del cnt[nums[l]]  # len(cnt) считает только числа окна
                l += 1
            res += r - l + 1
        return res


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 20_000, 1, 20_000)
    Need(max(nums) <= len(nums))
    Int(args[1], 1, len(nums))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32, Permutation

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1],
        [[1, 2], 1],
        [[1, 2], 2],
        [[2, 2, 2], 1],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 100, 2000), 1, 6), Between(random, 1, 6)])
    cases.extend([
        [List(random, 20_000, 1, 200), 100],
        [List(random, 20_000, 1, 3), 2],
        [Permutation(random, 20_000), 10_000],
        [[1] * 20_000, 1],
    ])
    return Calls(cases)
