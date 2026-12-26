import bisect


class Solution:
    def lastStoneWeight(self, stones: list[int]) -> int:
        a = sorted(stones)  # веса по возрастанию: самые тяжёлые в конце
        while len(a) > 1:
            y = a.pop()
            x = a.pop()
            if y != x:
                bisect.insort(a, y - x)  # остаток встаёт на своё место
        return a[0] if a else 0


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 30, 1, 1_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1]],
        [[1000]],
        [[1, 1]],
        [[1000, 1]],
        [[2, 2, 2]],
        [[5, 3, 2]],
        [[1000] * 30],
        [[i + 1 for i in range(30)]],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 2, 20), 1, Between(random, 2, 1000))])
    cases.extend([
        [List(random, 30, 1, 1000)],
        [List(random, 30, 990, 1000)],
    ])
    return Calls(cases)
