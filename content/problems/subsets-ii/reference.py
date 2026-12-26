from collections import Counter


class Solution:
    def subsetsWithDup(self, nums: list[int]) -> list[list[int]]:
        res = [[]]
        for v, f in sorted(Counter(nums).items()):
            old = len(res)
            # к каждому старому ответу добавляем 1, 2, ..., f копий v
            for k in range(old):
                for c in range(1, f + 1):
                    res.append(res[k] + [v] * c)
        return res


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 10, -10, 10)
