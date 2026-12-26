import heapq


class Solution:
    def maxResult(self, nums: list[int], k: int) -> int:
        best = nums[0]
        h = [(-best, 0)]  # пары (-dp, i): в h[0] наибольший dp
        for i in range(1, len(nums)):
            while h[0][1] < i - k:
                heapq.heappop(h)  # вершина вне окна
            best = nums[i] - h[0][0]
            heapq.heappush(h, (-best, i))
        return best


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 100_000, -10_000, 10_000)
    Int(args[1], 1, 100_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[5], 1],
        [[1, 2], 1],
        [[-1, -2], 1],
        [[1, -1, 1], 5],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 100, 3000), -100, 100), Between(random, 1, 50)])
    cases.extend([
        [List(random, 100_000, -10_000, 10_000), 50_000],
        [List(random, 100_000, -10_000, 10_000), 100_000],
        [[-10_000] * 100_000, 3],
        [List(random, 100_000, -10_000, 10_000), 1],
    ])
    return Calls(cases)
