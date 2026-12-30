class Solution:
    def countSubarraysWithAndTarget(self, nums: list[int], target: int) -> int:
        prev: dict[int, int] = {}
        ans = 0
        for x in nums:
            cur: dict[int, int] = {x: 1}
            for val, cnt in prev.items():
                nv = val & x
                cur[nv] = cur.get(nv, 0) + cnt
            ans += cur.get(target, 0)
            prev = cur
        return ans


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = args[0]
    Need(isinstance(nums, (list, tuple)) and 1 <= len(nums) <= 40_000)
    lim = (1 << 30) - 1
    for x in nums:
        Int(x, 0, lim)
    Int(args[1], 0, lim)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    full = (1 << 30) - 1
    return Calls([
        [[0], 0],
        [[full], full],
        [[full] * 1000, full],
        [[1 << (i % 30) for i in range(1000)], 0],
        [[full ^ (1 << (i % 30)) for i in range(3000)], 0],
        [[7, 5, 3, 7, 5, 3, 1], 1],
        [[Between(random, 0, 15) for _ in range(2000)], 0],
        [[Between(random, 0, full) for _ in range(5000)], 0],
        [[full - i for i in range(2000)], full - 1999],
        [[(full & ~(1 << 5)) for _ in range(20_000)], full & ~(1 << 5)],
    ])
