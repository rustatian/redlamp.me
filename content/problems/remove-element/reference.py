class Solution:
    def removeElement(self, nums: list[int], val: int) -> int:
        i, end = 0, len(nums)
        while i < end:
            if nums[i] == val:
                end -= 1
                nums[i] = nums[end]  # число с конца ещё не проверено, поэтому i остаётся
            else:
                i += 1
        return end


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 0, 100, 0, 50)
    Int(args[1], 0, 100)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)

    # Pick val from nums in most inputs.
    def make_input(n: int, hi: int) -> list[object]:
        nums = List(random, n, 0, hi)
        if random() < 0.8:
            return [nums, nums[Between(random, 0, n - 1)]]
        return [nums, Between(random, 0, 100)]

    cases: list[list[object]] = [
        [[], 0],
        [[], 100],
        [[1], 1],
        [[1], 2],
        [[50, 50, 50], 50],
        [[0, 1, 2], 100],
        [[0, 0, 1], 0],
    ]
    for _ in range(4):
        cases.append(make_input(Between(random, 1, 30), Between(random, 0, 50)))
    cases.append(make_input(100, 50))
    cases.append([[37] * 100, 37])
    return Calls(cases)
