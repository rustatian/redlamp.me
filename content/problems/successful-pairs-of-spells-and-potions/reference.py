class Solution:
    def successfulPairs(self, spells: list[int], potions: list[int], success: int) -> list[int]:
        ordered = sorted(potions)
        m = len(ordered)
        by_strength = sorted(range(len(spells)), key=lambda i: spells[i])
        pairs = [0] * len(spells)
        j = m  # зелья ordered[j:] дают успешную пару с текущим заклинанием
        for i in by_strength:
            while j > 0 and spells[i] * ordered[j - 1] >= success:
                j -= 1
            pairs[i] = m - j
        return pairs


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 3)
    Ints(args[0], 1, 100_000, 1, 100_000)
    Ints(args[1], 1, 100_000, 1, 100_000)
    Int(args[2], 1, 10_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], [1], 1],
        [[1], [1], 2],
        [[100_000], [100_000], 10_000_000_000],
        [[99_999], [100_000], 10_000_000_000],
        [[1, 2, 3], [1, 2, 3], 1],
    ]
    for i in range(5):
        spells = List(random, Between(random, 1, 3000), 1, 100_000)
        potions = List(random, Between(random, 1, 3000), 1, 100_000)
        success = Between(random, 1, 10_000_000_000)
        if i % 2 == 1:
            success = spells[Between(random, 0, len(spells) - 1)] * potions[Between(random, 0, len(potions) - 1)]
        cases.append([spells, potions, success])
    cases.extend([
        [List(random, 100_000, 1, 100_000), List(random, 100_000, 1, 100_000), Between(random, 1, 10_000_000_000)],
        [List(random, 100_000, 1, 100_000), List(random, 100_000, 1, 100_000), 10_000_000_000],
        [List(random, 100_000, 1, 100_000), List(random, 100_000, 1, 100_000), 1],
    ])
    return Calls(cases)
