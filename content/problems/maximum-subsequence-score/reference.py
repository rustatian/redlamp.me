import heapq


class Solution:
    def maxScore(self, nums1: list[int], nums2: list[int], k: int) -> int:
        pairs = sorted(zip(nums2, nums1), reverse=True)  # nums2 по убыванию
        h = []  # Min-Heap: k наибольших nums1 среди пройденных пар
        total = 0  # сумма чисел в h
        best = 0
        for b, a in pairs:
            heapq.heappush(h, a)
            total += a
            if len(h) > k:
                total -= heapq.heappop(h)  # уходит самое маленькое nums1
            if len(h) == k:
                best = max(best, total * b)  # b не больше nums2 каждой пары из h
        return best


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 3)
    a = Ints(args[0], 1, 100_000, 0, 100_000)
    Ints(args[1], len(a), len(a), 0, 100_000)
    Int(args[2], 1, len(a))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[0], [0], 1],
        [[100_000], [100_000], 1],
        [[1, 2], [2, 1], 2],
        [[0, 0, 0], [1, 2, 3], 2],
        [[3, 3, 3], [3, 3, 3], 3],
        [[9, 1, 1], [1, 9, 9], 2],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        hi = Between(random, 1, 100_000)
        cases.append([List(random, n, 0, hi), List(random, n, 0, hi), Between(random, 1, n)])
    cases.extend([
        [List(random, 100_000, 0, 100_000), List(random, 100_000, 0, 100_000), 50_000],
        [List(random, 100_000, 0, 100_000), List(random, 100_000, 1, 10), 70_000],
    ])
    return Calls(cases)
