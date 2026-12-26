class Solution:
    def pivotIndex(self, nums: list[int]) -> int:
        n = len(nums)
        p = [0]  # p[i]: сумма первых i чисел
        for x in nums:
            p.append(p[-1] + x)
        for i in range(n):
            if p[i] == p[n] - p[i + 1]:
                return i
        return -1


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 10_000, -1000, 1000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, List, Mulberry32

    random = Mulberry32(seed)
    # Only index 9998 is a pivot: 4999 pairs (v, -v) with v > 0, then x < 0, then 0.
    late: list[int] = []
    for _ in range(4999):
        v = Between(random, 1, 1000)
        late.extend([v, -v])
    late.extend([Between(random, -1000, -1), 0])

    cases: list[list[object]] = [
        [[0]],
        [[1000]],
        [[-1000, 1000]],
        [[0, 0]],
        [[1, -1, 3]],
        [[1] * 9999],
        [[1] * 10_000],
        *From(4, lambda _: [List(random, Between(random, 2, 60), -3, 3)]),
        [List(random, 10_000, -1000, 1000)],
        [late],
    ]
    return Calls(cases)
