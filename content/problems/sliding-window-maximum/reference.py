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
