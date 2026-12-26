class Solution:
    def threeSum(self, nums: list[int]) -> list[list[int]]:
        a = sorted(nums)
        n = len(a)
        res = []
        for i in range(n - 2):
            if i > 0 and a[i] == a[i - 1]:
                continue
            seen = set()  # значения a[i + 1], ..., a[j - 1]
            last = None  # третье число последней тройки с этим a[i]
            for j in range(i + 1, n):
                need = -a[i] - a[j]
                if need in seen and a[j] != last:
                    res.append([a[i], need, a[j]])
                    last = a[j]
                seen.add(a[j])
        return res


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 3, 3000, -100_000, 100_000)
