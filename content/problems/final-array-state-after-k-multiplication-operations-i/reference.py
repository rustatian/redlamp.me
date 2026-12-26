class Solution:
    def getFinalState(self, nums: list[int], k: int, multiplier: int) -> list[int]:
        for _ in range(k):
            j = 0
            for i in range(1, len(nums)):
                if nums[i] < nums[j]:  # строго меньше: из равных остаётся первый индекс
                    j = i
            nums[j] *= multiplier
        return nums


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 3)
    Ints(args[0], 1, 100, 1, 100)
    Int(args[1], 1, 10)
    Int(args[2], 1, 5)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1, 1],
        [[100], 10, 5],
        [[1, 1], 10, 2],
        [[7, 7, 7], 2, 3],
        [[2, 1, 3], 10, 1],
        [[100, 1], 10, 5],
        [[1] * 100, 10, 5],
    ]
    for _ in range(4):
        cases.append([
            List(random, Between(random, 2, 60), 1, Between(random, 2, 100)),
            Between(random, 1, 10),
            Between(random, 1, 5),
        ])
    cases.extend([
        [List(random, 100, 1, 100), 10, Between(random, 2, 5)],
        [[100] * 100, 10, 5],
    ])
    return Calls(cases)
