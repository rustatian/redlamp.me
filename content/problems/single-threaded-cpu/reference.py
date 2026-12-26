import heapq


class Solution:
    def getOrder(self, tasks: list[list[int]]) -> list[int]:
        n = len(tasks)
        arr = sorted((a, d, i) for i, (a, d) in enumerate(tasks))  # по времени прихода
        h = []  # пришедшие задачи: (длительность, номер)
        order = []
        t = 0
        j = 0  # arr[j] - первая задача, которой ещё нет в h
        while len(order) < n:
            if not h:
                t = max(t, arr[j][0])  # процессор ждёт следующий приход
            while j < n and arr[j][0] <= t:
                a, d, i = arr[j]
                heapq.heappush(h, (d, i))
                j += 1
            d, i = heapq.heappop(h)
            order.append(i)
            t += d
        return order


def validate(raw_input: str) -> None:
    from constraints import Pairs, parse_call_args

    args = parse_call_args(raw_input, 1)
    Pairs(args[0], 1, 100_000, 1, 1_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def cpu_tasks(n: int, last: int, longest: int) -> list[list[int]]:
        return [[Between(random, 1, last), Between(random, 1, longest)] for _ in range(n)]

    cases: list[list[object]] = [
        [[[1, 1]]],
        [[[1_000_000_000, 1_000_000_000]]],
        [[[1, 5], [1, 5], [1, 5]]],
        [[[5, 1], [1, 10]]],
        [[[1, 1], [1_000_000_000, 1]]],
        [[[2, 3], [1, 3], [2, 1]]],
    ]
    for _ in range(2):
        cases.append([cpu_tasks(Between(random, 2, 60), 30, 10)])
    for _ in range(2):
        cases.append([cpu_tasks(Between(random, 2, 60), 1000, 20)])
    cases.extend([
        [cpu_tasks(100_000, 1, 10)],
        [cpu_tasks(100_000, 1_000_000_000, 10_000)],
    ])
    return Calls(cases)
