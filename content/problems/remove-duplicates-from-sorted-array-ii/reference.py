class Solution:
    def removeDuplicates(self, nums: list[int]) -> int:
        write = min(2, len(nums))  # первые два числа остаются всегда
        for read in range(2, len(nums)):
            if nums[read] != nums[write - 2]:  # равные числа идут подряд
                nums[write] = nums[read]
                write += 1
        return write


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    a = Ints(args[0], 1, 30_000, -10_000, 10_000)
    Need(all(a[i] <= a[i + 1] for i in range(len(a) - 1)))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[5]],
        [[5, 5]],
        [[5, 5, 5]],
        [[-10_000, -10_000, -10_000, 10_000, 10_000, 10_000]],
        [[1, 2, 3]],
        [[0, 0, 0, 0, 0, 0]],
        [[1, 1, 2, 2, 2, 3, 3, 3, 3]],
    ]
    for _ in range(4):
        lo = Between(random, -10_000, 9990)
        hi = lo + Between(random, 0, 10)
        cases.append([sorted(List(random, Between(random, 2, 60), lo, hi))])
    cases.append([sorted(List(random, 30_000, -10_000, 10_000))])
    cases.append([sorted(List(random, 30_000, -5, 5))])
    return Calls(cases)
