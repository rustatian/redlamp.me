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
