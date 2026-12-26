class Solution:
    def maxProfit(self, prices: list[int]) -> int:
        profit = 0
        for i in range(1, len(prices)):
            if prices[i] > prices[i - 1]:
                profit += prices[i] - prices[i - 1]
        return profit


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 30_000, 0, 10_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, List, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[0]],
        [[5, 5, 5, 5]],
        [[0, 10000]],
        [[10000, 0]],
        [[1, 4, 7]],
        [[3, 1, 4, 1, 5, 9, 2, 6]],
    ])
    for n in (2, 6, 20, 100, 1000, 10000):
        inputs.append(Call(List(random, n, 0, 10000)))
    return inputs
