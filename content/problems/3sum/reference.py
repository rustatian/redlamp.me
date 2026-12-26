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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[0, 0, 0]],
        [[0, 1, 1]],
        [[0, 0, 0, 0]],
        [[1, 2, 3]],
        [[-100_000, 50_000, 50_000]],
        [[-100_000, 0, 100_000]],
        [[-2, 0, 1, 1, 2]],
        [[-1, -1, -1, 2, 2, 2]],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 3, 60), -10, 10)])
    cases.append([List(random, 3000, -100_000, 100_000)])
    steps = [v * 50_000 for v in List(random, 3000, -2, 2)]
    cases.append([steps])
    return Calls(cases)
