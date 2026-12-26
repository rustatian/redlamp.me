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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, List, Mulberry32, Repeat, Sample

    random = Mulberry32(seed)
    return [
        Call([0]),
        Call([5, 5]),
        Call([-10, -10, -10]),
        Call([1, 2, 2]),
        Call([3, 1, 2]),
        Call([2, 1, 2, 1]),
        Call([10] * 10),
        *Repeat(6, lambda: Call(List(random, Between(random, 3, 8), -3, 3))),
        Call(Sample(random, 10, -10, 10)),
        Call(List(random, 10, -10, 10)),
    ]
