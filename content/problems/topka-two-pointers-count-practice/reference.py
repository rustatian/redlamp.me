def analyze_windows(nums: list[int], limit: int) -> list[int]:
    l = 0
    cur = 0
    count = 0
    max_len = 0
    for r, x in enumerate(nums):
        cur += x
        while cur > limit:
            cur -= nums[l]
            l += 1
        win_len = r - l + 1
        count += win_len
        if win_len > max_len:
            max_len = win_len
    return [count, max_len]


class Solution:
    def countBoundedSubarrays(self, nums: list[int], limit: int) -> list[int]:
        return analyze_windows(nums, limit)


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 50_000, 0, 10**9)
    Int(args[1], 0, 10**15)


def generate_hidden(seed: int) -> list[str]:
    from gen import Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [[0], 0],
        [[1], 0],
        [[0] * 1000, 0],
        [[10**9] * 1000, 10**15],
        [[10**9] * 50, 10**9 - 1],
        [[10**9] * 50, 10**9],
        [List(random, 50, 0, 10), 15],
        [List(random, 500, 0, 100), 250],
        [List(random, 5000, 0, 1000), 10_000],
        [List(random, 50_000, 0, 100), 500],
        [[0, 0, 10, 0, 0, 0, 10, 0], 0],
        [List(random, 200, 1, 10**9), 5 * 10**9],
    ]
    return Calls(cases)
