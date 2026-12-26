class Solution:
    def minEatingSpeed(self, piles: list[int], h: int) -> int:
        lo, hi = 1, max(piles)
        while lo < hi:
            mid = (lo + hi) // 2
            hours = sum((p + mid - 1) // mid for p in piles)
            if hours <= h:
                hi = mid  # mid подходит: ответ не больше mid
            else:
                lo = mid + 1  # при скорости mid часов больше h: при меньшей скорости их тоже больше
        return lo


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    piles = Ints(args[0], 1, 10_000, 1, 1_000_000_000)
    Int(args[1], len(piles), 1_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1],
        [[1_000_000_000], 1],
        [[1_000_000_000], 1_000_000_000],
        [[1_000_000_000], 2],
        [[3, 6, 7, 11], 4],
        [[2, 2, 2], 1_000_000_000],
    ]
    for _ in range(4):
        n = Between(random, 1, 500)
        cases.append([
            List(random, n, 1, Between(random, 1, 1_000_000_000)),
            Between(random, n, 1_000_000_000),
        ])
    cases.extend([
        [List(random, 10_000, 1, 1_000_000_000), 10_000],
        [List(random, 10_000, 1, 1_000_000_000), 20_000],
        [List(random, 10_000, 1, 1_000_000_000), Between(random, 10_000, 1_000_000_000)],
    ])
    return Calls(cases)
