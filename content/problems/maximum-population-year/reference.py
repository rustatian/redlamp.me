class Solution:
    def maximumPopulation(self, logs: list[list[int]]) -> int:
        best, year = 0, 1950
        for y in range(1950, 2051):
            alive = 0  # население года y
            for birth, death in logs:
                if birth <= y < death:
                    alive += 1
            if alive > best:
                best, year = alive, y
        return year


def validate(raw_input: str) -> None:
    from constraints import Need, Pairs, parse_call_args

    args = parse_call_args(raw_input, 1)
    for birth, death in Pairs(args[0], 1, 100, 1950, 2050):
        Need(birth < death)
