class Solution:
    def maxSubarraySumCircular(self, nums: list[int]) -> int:
        total = 0
        cur_max = cur_min = 0
        best = worst = nums[0]
        for x in nums:
            cur_max = max(cur_max + x, x)  # лучшая сумма Subarray, который заканчивается на x
            best = max(best, cur_max)
            cur_min = min(cur_min + x, x)  # худшая сумма Subarray, который заканчивается на x
            worst = min(worst, cur_min)
            total += x
        if best < 0:  # все числа отрицательные: total - worst дало бы пустой Subarray
            return best
        return max(best, total - worst)


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 30_000, -30_000, 30_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    # Place 1000 values of -30_000 in the middle so the best subarray wraps around the end.
    wrap = List(random, 30_000, 1, 100)
    for i in range(14_500, 15_500):
        wrap[i] = -30_000
    cases: list[list[object]] = [
        [[1]],
        [[-1]],
        [[0, 0, 0]],
        [[30_000, 30_000, 30_000]],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 100, 3000), -100, 100)])
    alt = (30_000, -29_999)
    cases.extend([
        [List(random, 30_000, -30_000, 30_000)],
        [[-30_000] * 30_000],
        [wrap],
        [[alt[i % 2] for i in range(30_000)]],
    ])
    return Calls(cases)
