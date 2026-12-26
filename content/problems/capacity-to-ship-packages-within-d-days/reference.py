class Solution:
    def shipWithinDays(self, weights: list[int], days: int) -> int:
        lo, hi = max(weights), sum(weights)
        while lo < hi:
            mid = (lo + hi) // 2
            used, load = 1, 0
            for w in weights:
                if load + w > mid:  # груз не помещается: начинаем новый день
                    used += 1
                    load = 0
                load += w
            if used <= days:
                hi = mid  # mid подходит: ответ не больше mid
            else:
                lo = mid + 1  # при ёмкости mid дней больше days: при меньшей их тоже больше
        return lo


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    weights = Ints(args[0], 1, 50_000, 1, 500)
    Int(args[1], 1, len(weights))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[7], 1],
        [[500], 1],
        [[1, 2, 3, 4], 4],
        [[5, 5, 5, 5], 1],
        [[1, 500, 1], 2],
        [[3, 2, 2, 4, 1, 4], 3],
    ]
    for _ in range(4):
        n = Between(random, 1, 1000)
        cases.append([List(random, n, 1, 500), Between(random, 1, n)])
    cases.extend([
        [List(random, 50_000, 1, 500), 1],
        [List(random, 50_000, 1, 500), 50],
        [List(random, 50_000, 1, 500), 50_000],
    ])
    return Calls(cases)
