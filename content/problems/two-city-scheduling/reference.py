class Solution:
    def twoCitySchedCost(self, costs: list[list[int]]) -> int:
        ordered = sorted(costs, key=lambda pair: pair[0] - pair[1])
        half = len(ordered) // 2
        total = 0
        for i, (a_cost, b_cost) in enumerate(ordered):
            if i < half:
                total += a_cost
            else:
                total += b_cost
        return total


def validate(raw_input: str) -> None:
    from constraints import Need, Pairs, parse_call_args
    args = parse_call_args(raw_input, 1)
    costs = Pairs(args[0], 2, 100, 1, 1_000)
    Need(len(costs) % 2 == 0)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[[10, 20], [30, 200]]],
        [[[1, 1], [1, 1]]],
        [[[1000, 1], [1, 1000]]],
        [[[10, 50], [20, 60], [30, 70], [40, 80]]],
        [[[100, 10], [90, 20], [80, 30], [70, 40]]],
    ])
    for n in (2, 6, 10, 20, 50, 100):
        costs = [[Between(random, 1, 1000), Between(random, 1, 1000)] for _ in range(n)]
        inputs.append(Call(costs))
    return inputs
