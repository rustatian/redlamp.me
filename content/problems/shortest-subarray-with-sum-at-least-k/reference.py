import heapq


class Solution:
    def shortestSubarray(self, nums: list[int], k: int) -> int:
        n = len(nums)
        p = [0] * (n + 1)
        for i, x in enumerate(nums):
            p[i + 1] = p[i] + x
        best = n + 1
        heap = []  # пары (p[i], i) начал, которые ещё могут дать ответ
        for j in range(n + 1):
            # наименьший p даёт наибольшую сумму; подошедшее начало больше не нужно
            while heap and p[j] - heap[0][0] >= k:
                best = min(best, j - heapq.heappop(heap)[1])
            heapq.heappush(heap, (p[j], j))
        return best if best <= n else -1


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 100_000, -100_000, 100_000)
    Int(args[1], 1, 1_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 2],
        [[5], 5],
        [[-5], 1],
        [[1, 1, 1, 1, 1, 1000], 1000],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 100, 3000), -100, 100), Between(random, 1, 500)])
    cases.extend([
        [List(random, 100_000, -100_000, 100_000), 1_000_000],
        [List(random, 100_000, -100_000, 100_000), 1_000_000_000],
        [List(random, 100_000, -10, 100), 3_000_000],
        [[100_000] * 100_000, 1_000_000_000],
    ])
    return Calls(cases)
