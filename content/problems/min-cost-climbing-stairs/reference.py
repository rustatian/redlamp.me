class Solution:
    def minCostClimbingStairs(self, cost: list[int]) -> int:
        prev2, prev1 = 0, 0
        for i in range(2, len(cost) + 1):
            cur = min(prev1 + cost[i - 1], prev2 + cost[i - 2])
            prev2, prev1 = prev1, cur
        return prev1


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 2, 1_000, 0, 999)


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, List, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[0, 0]],
        [[0, 1]],
        [[1, 0]],
        [[10, 15, 20]],
        [[999, 999, 999, 999]],
        [[1, 100, 1, 1, 1, 100, 1, 1, 100, 1]],
    ])
    for n in (2, 5, 15, 60, 250, 1000):
        inputs.append(Call(List(random, n, 0, 999)))
    return inputs
