class Solution:
    def maximumSubarraySum(self, nums: list[int], k: int) -> int:
        cnt = {}  # число -> сколько раз оно стоит в окне
        total = 0  # сумма окна
        best = 0
        for r, x in enumerate(nums):
            cnt[x] = cnt.get(x, 0) + 1
            total += x
            if r >= k:  # в окне k + 1 чисел: самое левое число уходит
                y = nums[r - k]
                cnt[y] -= 1
                if cnt[y] == 0:
                    del cnt[y]  # ключ со счётчиком 0 исказил бы len(cnt)
                total -= y
            if len(cnt) == k:  # k чисел и k разных ключей: все числа разные
                best = max(best, total)
        return best


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 100_000, 1, 100_000)
    Int(args[1], 1, len(nums))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32, Permutation

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 1],
        [[2, 2], 1],
        [[1, 1], 2],
        [[100_000, 99_999, 100_000], 2],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 50, 2000), 1, 20), Between(random, 1, 8)])
    cases.extend([
        [List(random, 100_000, 1, 100_000), 300],
        [Permutation(random, 100_000), 50_000],
        [List(random, 100_000, 1, 1000), 2000],
        [List(random, 100_000, 1, 100_000), 100_000],
    ])
    return Calls(cases)
