class Solution:
    def maxArea(self, height: list[int]) -> int:
        l, r = 0, len(height) - 1
        best = 0
        while l < r:
            area = min(height[l], height[r]) * (r - l)
            best = max(best, area)
            if height[l] < height[r]:
                l += 1  # с линией l более узкая пара не больше area
            else:
                r -= 1  # с линией r более узкая пара не больше area
        return best


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 2, 100_000, 0, 10_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1, 1]],
        [[0, 0]],
        [[0, 10_000]],
        [[10_000, 10_000]],
        [[1, 2, 3, 4, 5]],
        [[5, 4, 3, 2, 1]],
        [[2, 2, 2, 2]],
        [[10_000, 0, 0, 0, 10_000]],
    ]
    for _ in range(4):
        cases.append(
            [List(random, Between(random, 3, 60), 0, Between(random, 1, 10_000))]
        )
    cases.append([List(random, 100_000, 0, 10_000)])
    cases.append([[10_000] * 100_000])
    return Calls(cases)
