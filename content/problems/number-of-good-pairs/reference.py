class Solution:
    def numIdenticalPairs(self, nums: list[int]) -> int:
        cnt = [0] * 101  # cnt[v] - сколько раз число v есть в nums
        for x in nums:
            cnt[x] += 1
        pairs = 0
        for k in cnt:
            pairs += k * (k - 1) // 2  # C(k, 2) пар из k равных чисел
        return pairs


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100, 1, 100)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, List, Mulberry32, Repeat, Span

    random = Mulberry32(seed)
    return [
        Call([1]),
        Call([100]),
        Call([7, 7]),
        Call([1, 2]),
        Call([100, 1, 100, 1, 100]),
        Call(Span(1, 100)),
        *Repeat(
            6,
            lambda: Call(
                List(random, Between(random, 2, 60), 1, Between(random, 2, 100))
            ),
        ),
        Call([100] * 100),
        Call(List(random, 100, 1, 100)),
    ]
