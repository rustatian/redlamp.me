from collections import Counter


class Solution:
    def maxOperations(self, nums: List[int], k: int) -> int:
        cnt = Counter(nums)  # cnt[x] - сколько раз число x есть в nums
        ops = 0
        for x in cnt:
            y = k - x  # единственное число, которое даёт с x сумму k
            if x < y:
                ops += min(cnt[x], cnt[y])
            elif x == y:
                ops += cnt[x] // 2  # пара из двух равных чисел
        return ops


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 100_000, 1, 1_000_000_000)
    Int(args[1], 1, 1_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)

    # Set most values to x or k - x for a few random values x, and fill the rest with random noise up to hi.
    def make_input(n: int, k: int, kinds: int, hi: int) -> list[object]:
        xs = List(random, kinds, 1, k - 1)
        nums: list[int] = []
        for _ in range(n):
            x = xs[Between(random, 0, kinds - 1)]
            if random() < 0.2:
                nums.append(Between(random, 1, hi))
            elif random() < 0.5:
                nums.append(x)
            else:
                nums.append(k - x)
        return [nums, k]

    cases: list[list[object]] = [
        [[5], 10],
        [[1, 1], 2],
        [[1, 1, 1], 2],
        [[2, 2, 2, 2], 4],
        [[1, 1], 1],
        [[1_000_000_000, 1_000_000_000], 1_000_000_000],
        [[1, 999_999_999], 1_000_000_000],
    ]
    for _ in range(5):
        cases.append(
            make_input(
                Between(random, 2, 60),
                Between(random, 2, 20),
                Between(random, 1, 4),
                30,
            )
        )
    cases.append(
        make_input(100_000, Between(random, 2, 1_000_000_000), 50, 1_000_000_000)
    )
    cases.append(make_input(100_000, 1000, 500, 1000))
    return Calls(cases)
