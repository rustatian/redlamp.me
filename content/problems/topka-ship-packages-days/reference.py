class Solution:
    def minShipCapacity(self, weights: list[int], days: int) -> int:
        lo = max(weights)
        hi = sum(weights)
        while lo < hi:
            mid = (lo + hi) // 2
            used = 1
            load = 0
            for w in weights:
                if load + w > mid:
                    used += 1
                    load = w
                else:
                    load += w
            if used <= days:
                hi = mid
            else:
                lo = mid + 1
        return lo


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    weights = Ints(args[0], 1, 50_000, 1, 10**9)
    Int(args[1], 1, len(weights))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [[1], 1],
        [[10**9] * 50, 1],
        [[10**9] * 50, 50],
        [[1] * 1000 + [10**9], 2],
        [[10**9, 1, 1, 1, 1, 10**9], 2],
        [list(range(1, 101)), 10],
        [List(random, 200, 1, 100), 15],
        [List(random, 2000, 1, 1000), 30],
        [List(random, 10_000, 1, 10**6), 100],
        [List(random, 50_000, 1, 10**9), 200],
        [List(random, 500, 1, 50), Between(random, 1, 500)],
        [[10**9, 10**9, 10**9, 1], 3],
    ]
    return Calls(cases)
