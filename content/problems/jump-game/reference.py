class Solution:
    def canJump(self, nums: list[int]) -> bool:
        reach = 0
        last = len(nums) - 1
        for i, step in enumerate(nums):
            if i > reach:
                return False
            if i + step > reach:
                reach = i + step
            if reach >= last:
                return True
        return True


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 10_000, 0, 100_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[0]],
        [[0, 1]],
        [[1, 0]],
        [[2, 0, 0]],
        [[1, 0, 1, 0]],
        [[2, 5, 0, 0]],
        [[100000, 0, 0, 0, 0]],
    ])
    for n, reachable in ((5, True), (8, False), (30, True), (200, False), (2000, True), (10000, True)):
        if reachable:
            nums = [Between(random, 1, 4) for _ in range(n)]
        else:
            nums = [Between(random, 0, 2) for _ in range(n)]
            if n >= 4:
                cut = n // 2
                nums[cut] = 0
                for i in range(cut):
                    if i + nums[i] > cut:
                        nums[i] = cut - i
        inputs.append(Call(nums))
    return inputs
