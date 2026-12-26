from collections import deque


class Solution:
    def maximumRobots(self, chargeTimes: list[int], runningCosts: list[int], budget: int) -> int:
        dq = deque()  # номера окна, не обязательно все; их chargeTimes убывают
        s = 0  # сумма runningCosts окна от l до r
        l = 0
        best = 0
        for r, x in enumerate(chargeTimes):
            while dq and chargeTimes[dq[-1]] <= x:
                dq.pop()
            dq.append(r)
            s += runningCosts[r]
            # максимум окна: chargeTimes[dq[0]], число роботов: r - l + 1
            while l <= r and chargeTimes[dq[0]] + (r - l + 1) * s > budget:
                s -= runningCosts[l]
                l += 1
                if dq[0] < l:
                    dq.popleft()
            best = max(best, r - l + 1)
        return best


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 3)
    charge = Ints(args[0], 1, 50_000, 1, 100_000)
    Ints(args[1], len(charge), len(charge), 1, 100_000)
    Int(args[2], 1, 1_000_000_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], [1], 1],
        [[1], [1], 2],
        [[100_000], [100_000], 1_000_000_000_000_000],
        [[3, 1], [1, 1], 4],
        [[1, 1, 1, 1], [1, 1, 1, 1], 17],
        [[10, 1, 1, 1], [1, 1, 1, 1], 13],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([
            List(random, n, 1, 100_000),
            List(random, n, 1, 100_000),
            Between(random, 1, 100_000 + n * n * 100_000),
        ])
    cases.extend([
        [
            List(random, 50_000, 1, 100_000),
            List(random, 50_000, 1, 100_000),
            Between(random, 1_000_000_000, 1_000_000_000_000),
        ],
        [[100_000] * 50_000, [100_000] * 50_000, 1_000_000_000_000_000],
    ])
    return Calls(cases)
