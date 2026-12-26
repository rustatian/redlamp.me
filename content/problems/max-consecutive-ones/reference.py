class Solution:
    def findMaxConsecutiveOnes(self, nums: list[int]) -> int:
        l = 0
        best = 0
        for r in range(len(nums)):
            if nums[r] == 0:
                l = r + 1  # новая серия начинается правее нуля
            best = max(best, r - l + 1)
        return best


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 0, 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def bits(n: int, one: float) -> list[int]:
        return [1 if random() < one else 0 for _ in range(n)]

    ones = [1] * 100_000
    middle = ones.copy()
    middle[50_000] = 0
    cases: list[list[object]] = [
        [[0]],
        [[1]],
        [[0, 0, 0]],
        [[1] * 10],
    ]
    probs = (0.3, 0.7, 0.95)
    for i in range(4):
        cases.append([bits(Between(random, 100, 5000), probs[i % 3])])
    cases.extend([
        [ones],
        [bits(100_000, 0.5)],
        [middle],
        [[1 - i % 2 for i in range(100_000)]],
    ])
    return Calls(cases)
