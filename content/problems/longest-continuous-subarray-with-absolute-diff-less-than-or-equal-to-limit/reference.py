from collections import deque


class Solution:
    def longestSubarray(self, nums: list[int], limit: int) -> int:
        mx = deque()  # номера окна, их значения убывают
        mn = deque()  # номера окна, их значения растут
        l = 0
        best = 0
        for r, x in enumerate(nums):
            while mx and nums[mx[-1]] <= x:
                mx.pop()
            mx.append(r)
            while mn and nums[mn[-1]] >= x:
                mn.pop()
            mn.append(r)
            # nums[mx[0]] - максимум окна, nums[mn[0]] - минимум
            while nums[mx[0]] - nums[mn[0]] > limit:
                l += 1
                if mx[0] < l:
                    mx.popleft()
                if mn[0] < l:
                    mn.popleft()
            best = max(best, r - l + 1)
        return best


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 100_000, 1, 1_000_000_000)
    Int(args[1], 0, 1_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 0],
        [[1_000_000_000], 1_000_000_000],
        [[1, 1_000_000_000], 999_999_999],
        [[1, 1_000_000_000], 999_999_998],
        [[7, 7, 7, 7], 0],
        [[1, 2, 1, 2], 0],
        [[5, 1, 5, 1], 4],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 2, 60), 1, Between(random, 2, 30)), Between(random, 0, 10)])
    cases.extend([
        [List(random, 100_000, 1, 1_000_000_000), Between(random, 0, 1_000_000_000)],
        [List(random, 100_000, 1, 10), 9],
    ])
    return Calls(cases)
