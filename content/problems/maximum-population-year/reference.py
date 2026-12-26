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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, Mulberry32

    random = Mulberry32(seed)

    def people(n: int, lo: int) -> list[list[int]]:
        out: list[list[int]] = []
        for _ in range(n):
            birth = Between(random, lo, 2049)
            out.append([birth, Between(random, birth + 1, 2050)])
        return out

    cases: list[list[object]] = [
        [[[1950, 2050]]],
        [[[2049, 2050]]],
        [[[1950, 1951], [2049, 2050]]],
        [[[1950, 2050] for _ in range(100)]],
        *From(4, lambda _: [people(Between(random, 2, 60), 1950)]),
        [people(100, 1950)],
        [people(100, 2030)],
    ]
    return Calls(cases)
