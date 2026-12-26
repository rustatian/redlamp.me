class Solution:
    def countSmaller(self, nums: list[int]) -> list[int]:
        shift = 10_000
        size = 20_001
        b = 142
        cnt = [0] * size
        b_sum = [0] * ((size + b - 1) // b)
        ans = [0] * len(nums)

        for i in range(len(nums) - 1, -1, -1):
            v = nums[i] + shift
            blk = v // b
            total = 0
            for j in range(blk):
                total += b_sum[j]
            start = blk * b
            for j in range(start, v):
                total += cnt[j]
            ans[i] = total
            cnt[v] += 1
            b_sum[blk] += 1
        return ans


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, -10_000, 10_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "[[0]]",
        "[[10000,-10000,0,10000,-10000]]",
        "[[1,2,3,4,5]]",
        "[[5,4,3,2,1]]",
        "[[0,0,0,0,0]]",
        "[[-5,-10,-5,-10]]",
    ]
    for n in (10, 40, 200, 1000, 3000):
        out.append(Call(List(random, n, -10000, 10000)))
    return out
