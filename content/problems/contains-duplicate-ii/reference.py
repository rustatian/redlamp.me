class Solution:
    def containsNearbyDuplicate(self, nums: list[int], k: int) -> bool:
        last = {}  # last[x] - номер последнего места числа x
        for i, x in enumerate(nums):
            if x in last and i - last[x] <= k:
                return True
            last[x] = i
        return False


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 100_000, -1_000_000_000, 1_000_000_000)
    Int(args[1], 0, 100_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, List, Mulberry32

    random = Mulberry32(seed)

    # Return 100_000 values with one equal pair at distance gap.
    def pair(gap: int) -> list[int]:
        a = Distinct(random, 100_000, -1_000_000_000, 1_000_000_000)
        i = Between(random, 0, len(a) - 1 - gap)
        a[i + gap] = a[i]
        return a

    cases: list[list[object]] = [
        [[5], 0],
        [[5], 100_000],
        [[7, 7], 1],
        [[5, 6, 5], 1],
    ]
    bounds = (5, 50)
    for i in range(4):
        hi = bounds[i % 2]
        cases.append([List(random, Between(random, 100, 1000), -hi, hi), Between(random, 0, 20)])
    cases.extend([
        [Distinct(random, 100_000, -1_000_000_000, 1_000_000_000), 100_000],
        [pair(50_000), 50_000],
        [pair(50_001), 50_000],
        [List(random, 100_000, 1, 1000), 0],
    ])
    return Calls(cases)
