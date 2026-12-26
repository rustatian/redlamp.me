class Solution:
    def findMaxLength(self, nums: list[int]) -> int:
        n = len(nums)
        first = [-1] * (2 * n + 1)  # first[b + n] - первая позиция с балансом b; значение -1: такого баланса ещё не было
        first[n] = 0
        b = 0
        best = 0
        for i, x in enumerate(nums, 1):
            b += 1 if x == 1 else -1
            if first[b + n] != -1:
                best = max(best, i - first[b + n])
            else:
                first[b + n] = i
        return best


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 0, 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, List, Mulberry32

    random = Mulberry32(seed)
    # Brute force over all subarrays performs n(n + 1) / 2 = 5 * 10^9 steps at n = 100,000.
    cases: list[list[object]] = [
        [[0]],
        [[1]],
        [[0, 1]],
        [[1, 1, 0, 0]],
        [[0] * 100_000],
        [[0, 1] * 50_000],
        [[1] * 50_000 + [0] * 50_000],
        *From(3, lambda _: [List(random, Between(random, 1, 60), 0, 1)]),
        [List(random, 100_000, 0, 1)],
        [From(100_000, lambda _: min(1, Between(random, 0, 4) // 2))],
    ]
    return Calls(cases)
