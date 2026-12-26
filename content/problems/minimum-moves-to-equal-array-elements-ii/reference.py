class Solution:
    def minMoves2(self, nums: list[int]) -> int:
        nums.sort()
        med = nums[len(nums) // 2]
        return sum(abs(x - med) for x in nums)


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, -1_000_000_000, 1_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "[[0]]",
        "[[-1000000000,1000000000]]",
        "[[0,0,0,12]]",
        "[[7,7,7,7,7]]",
        "[[-5,-1,3,100]]",
    ]
    for n in (5, 30, 200, 1500, 10_000, 25_000):
        out.append(Call(List(random, n, -1_000_000_000, 1_000_000_000)))
    return out
