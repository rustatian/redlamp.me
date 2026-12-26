class Solution:
    def moveZeroes(self, nums: list[int]) -> None:
        write = 0
        for read in range(len(nums)):
            if nums[read] != 0:
                nums[write] = nums[read]  # write ≤ read: эту ячейку read уже прочитал
                write += 1
        for i in range(write, len(nums)):
            nums[i] = 0


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 10_000, -2_147_483_648, 2_147_483_647)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    min_int32 = -2_147_483_648
    max_int32 = 2_147_483_647

    def make_input(n: int, zeros: float, lo: int, hi: int) -> list[object]:
        nums = [
            Between(random, lo, hi) if random() >= zeros else 0 for _ in range(n)
        ]
        return [nums]

    cases: list[list[object]] = [
        [[0]],
        [[1]],
        [[0, 0, 0]],
        [[1, 2, 3]],
        [[min_int32, 0, max_int32]],
        [[0, 0, 1]],
        [[1, 0, 0]],
        [[0, -1, 0, -2]],
    ]
    for _ in range(4):
        cases.append(make_input(Between(random, 1, 60), random(), -1000, 1000))
    cases.append(make_input(10_000, 0.3, min_int32, max_int32))
    cases.append([[0] * 5000 + List(random, 5000, 1, max_int32)])
    return Calls(cases)
