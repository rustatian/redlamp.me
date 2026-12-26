class Solution:
    def permute(self, nums: list[int]) -> list[list[int]]:
        a = sorted(nums)
        n = len(a)
        res = []
        while True:
            res.append(a[:])
            # самое правое i, где a[i] < a[i + 1]
            i = n - 2
            while i >= 0 and a[i] >= a[i + 1]:
                i -= 1
            if i < 0:
                return res
            # самое правое j, где a[j] > a[i]
            j = n - 1
            while a[j] <= a[i]:
                j -= 1
            a[i], a[j] = a[j], a[i]
            a[i + 1:] = a[i + 1:][::-1]


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    nums = Ints(args[0], 1, 6, -10, 10)
    Need(len(set(nums)) == len(nums))
