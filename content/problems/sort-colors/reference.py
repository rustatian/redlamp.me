class Solution:
    def sortColors(self, nums: list[int]) -> None:
        count = [0, 0, 0]
        for x in nums:
            count[x] += 1
        i = 0
        for color in range(3):
            for _ in range(count[color]):
                nums[i] = color
                i += 1


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 300, 0, 2)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[0]],
        [[1]],
        [[2]],
        [[2, 1, 0]],
        [[2, 2, 2]],
        [[0, 0, 1, 1]],
        [[1, 0]],
        [[2, 0, 2, 0]],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 2, 60), 0, 2)])
    cases.append([List(random, 300, 0, 2)])
    cases.append([[2] * 100 + [1] * 100 + [0] * 100])
    return Calls(cases)
