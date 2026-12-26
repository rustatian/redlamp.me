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
