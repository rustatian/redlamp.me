class Solution:
    def removeDuplicates(self, nums: list[int]) -> int:
        write = 1  # nums[0] остаётся всегда
        for read in range(1, len(nums)):
            if nums[read] != nums[write - 1]:  # равные числа идут подряд
                nums[write] = nums[read]
                write += 1
        return write


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    a = Ints(args[0], 1, 30_000, -100, 100)
    Need(all(a[i] <= a[i + 1] for i in range(len(a) - 1)))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    all_vals = list(range(-100, 101))
    cases: list[list[object]] = [
        [[7]],
        [[-100]],
        [[100, 100]],
        [[-100, 100]],
        [[1, 1, 1, 1]],
        [all_vals],
    ]
    for _ in range(4):
        lo = Between(random, -100, 100)
        hi = min(100, lo + Between(random, 0, 20))
        cases.append([sorted(List(random, Between(random, 2, 60), lo, hi))])
    cases.append([sorted(List(random, 30_000, -100, 100))])
    cases.append([[100] * 30_000])
    return Calls(cases)
