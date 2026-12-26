import heapq


class Solution:
    def totalCost(self, costs: list[int], k: int, candidates: int) -> int:
        n = len(costs)
        l = candidates
        r = max(l, n - candidates) - 1  # середина l..r: работники, которых ещё нет в Heap
        left = [(costs[i], i) for i in range(l)]
        right = [(costs[i], i) for i in range(r + 1, n)]
        heapq.heapify(left)
        heapq.heapify(right)
        total = 0
        for _ in range(k):
            if right and (not left or right[0] < left[0]):
                cost, i = heapq.heappop(right)
                if l <= r:
                    heapq.heappush(right, (costs[r], r))  # пополнение с той же стороны
                    r -= 1
            else:
                cost, i = heapq.heappop(left)
                if l <= r:
                    heapq.heappush(left, (costs[l], l))
                    l += 1
            total += cost
        return total


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 3)
    costs = Ints(args[0], 1, 100_000, 1, 100_000)
    Int(args[1], 1, len(costs))
    Int(args[2], 1, len(costs))
