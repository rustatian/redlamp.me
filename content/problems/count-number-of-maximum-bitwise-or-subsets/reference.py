class Solution:
    def countMaxOrSubsets(self, nums: list[int]) -> int:
        target = 0
        for x in nums:
            target |= x

        n = len(nums)
        count = 0
        for mask in range(1, 1 << n):
            value = 0
            for i in range(n):
                if mask & (1 << i):
                    value |= nums[i]
            if value == target:
                count += 1
        return count


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 16, 1, 100_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32

    random = Mulberry32(seed)
    inputs = [
        Call([1]),
        Call([100_000]),
        Call([1, 1]),
        Call([2, 1, 2]),
        Call([1, 2, 4, 8]),
        Call([7] * 16),
        Call([1 << i for i in range(16)]),
    ]
    for n in (2, 5, 8, 12, 16):
        inputs.append(Call(List(random, n, 1, 100_000)))
    return inputs
