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
