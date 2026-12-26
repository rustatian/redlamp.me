class Solution:
    def rob(self, nums: list[int]) -> int:
        prev2, prev1 = 0, 0
        for money in nums:
            prev2, prev1 = prev1, max(prev1, prev2 + money)
        return prev1


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100, 0, 400)


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, List, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[0]],
        [[400]],
        [[2, 1, 1, 2]],
        [[3, 5, 4]],
        [[0, 0, 0, 0]],
        [[2, 7, 9, 3, 1]],
    ])
    for n in (2, 6, 15, 35, 70, 100):
        inputs.append(Call(List(random, n, 0, 400)))
    return inputs
