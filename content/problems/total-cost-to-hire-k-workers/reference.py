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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1, 1],
        [[100_000], 1, 1],
        [[1, 2], 2, 1],
        [[2, 1], 1, 1],
        [[3, 2, 7, 7, 1, 2], 2, 2],
        [[1, 1, 1, 1], 4, 4],
        [[5, 4, 3, 2, 1], 5, 1],
        [[1, 2], 2, 2],
        [[3, 1, 2, 3], 2, 1],
        [[2, 2, 1, 3, 3, 2], 2, 2],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([List(random, n, 1, 20), Between(random, 1, n), Between(random, 1, n)])
    cases.extend([
        [List(random, 100_000, 1, 100_000), 100_000, 25_000],
        [List(random, 100_000, 1, 10), 50_000, 50_000],
    ])
    return Calls(cases)
