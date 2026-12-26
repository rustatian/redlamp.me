class Solution:
    def containsDuplicate(self, nums: list[int]) -> bool:
        a = sorted(nums)
        for i in range(1, len(a)):
            if a[i] == a[i - 1]:  # равные числа стоят рядом
                return True
        return False


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, -1_000_000_000, 1_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, From, List, Mulberry32

    random = Mulberry32(seed)

    def repeat_at_end() -> list[int]:
        a = Distinct(random, 100_000, -1_000_000_000, 1_000_000_000)
        a[-1] = a[0]
        return a

    def make_medium(i: int) -> list[object]:
        hi = 5 if i % 2 == 0 else 1_000_000_000
        return [List(random, Between(random, 1, 60), -hi, hi)]

    # Distinct values force a set solution to scan the whole input.
    cases: list[list[object]] = [
        [[0]],
        [[1_000_000_000, -1_000_000_000]],
        [[-1_000_000_000, -1_000_000_000]],
        [[1, 2, 1]],
        [[3, 1, 2]],
        *From(4, make_medium),
        [Distinct(random, 100_000, -1_000_000_000, 1_000_000_000)],
        [repeat_at_end()],
        [[1_000_000_000 - i for i in range(100_000)]],
    ]
    return Calls(cases)
