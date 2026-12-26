class Solution:
    def longestOnes(self, nums: list[int], k: int) -> int:
        l = 0
        zeros = 0
        best = 0
        for r in range(len(nums)):
            if nums[r] == 0:
                zeros += 1
            while zeros > k:
                if nums[l] == 0:
                    zeros -= 1
                l += 1
            best = max(best, r - l + 1)
        return best


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 100_000, 0, 1)
    Int(args[1], 0, len(nums))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def bits(n: int, one: float) -> list[int]:
        return [1 if random() < one else 0 for _ in range(n)]

    cases: list[list[object]] = [
        [[0], 0],
        [[0], 1],
        [[1], 0],
        [[0, 0, 0, 0], 0],
    ]
    for _ in range(5):
        n = Between(random, 100, 5000)
        cases.append([bits(n, random()), Between(random, 0, n // 10)])
    cases.extend([
        [bits(100_000, 0.5), 1000],
        [[0] * 100_000, 50_000],
        [bits(100_000, 0.5), 0],
        [bits(100_000, 0.9), 100_000],
    ])
    return Calls(cases)
