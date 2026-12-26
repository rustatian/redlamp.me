class Solution:
    def singleNumber(self, nums: list[int]) -> int:
        result = 0
        for x in nums:
            result ^= x
        return result


def validate(raw_input: str) -> None:
    from collections import Counter
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    counts = Counter(Ints(args[0], 1, 30_000, -30_000, 30_000))
    singles = 0
    for count in counts.values():
        Need(count <= 2)
        if count == 1:
            singles += 1
    Need(singles == 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Distinct, Mulberry32, Permutation

    random = Mulberry32(seed)
    inputs = [
        Call([0]),
        Call([-30_000]),
        Call([1, 0, 1]),
        Call([0, -1, 0]),
        Call([30_000, -30_000, -30_000]),
    ]
    for pairs in (2, 3, 7, 20, 200, 14_999):
        values = Distinct(random, pairs + 1, -30_000, 30_000)
        # Position 1 selects the single value. Positions 2 and 3 select the first pair, and so on.
        nums = [values[position // 2] for position in Permutation(random, 2 * pairs + 1)]
        inputs.append(Call(nums))
    return inputs
