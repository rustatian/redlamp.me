import heapq


class Solution:
    def maxSlidingWindow(self, nums: list[int], k: int) -> list[int]:
        h = []  # пары (-x, i): в h[0] наибольшее x
        res = []
        for i, x in enumerate(nums):
            heapq.heappush(h, (-x, i))
            while h[0][1] <= i - k:
                heapq.heappop(h)  # вершина вышла из окна
            if i >= k - 1:
                res.append(-h[0][0])
        return res


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 100_000, -10_000, 10_000)
    Int(args[1], 1, len(nums))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1],
        [[-10_000], 1],
        [[10_000, -10_000], 1],
        [[10_000, -10_000], 2],
        [[5, 5, 5, 5], 2],
        [[1, 2, 3, 4, 5], 3],
        [[5, 4, 3, 2, 1], 3],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([List(random, n, -Between(random, 0, 20), Between(random, 0, 20)), Between(random, 1, n)])
    cases.extend([
        [sorted(List(random, 100_000, -10_000, 10_000), reverse=True), 50_000],
        [List(random, 100_000, -10_000, 10_000), Between(random, 1, 100_000)],
    ])
    return Calls(cases)
