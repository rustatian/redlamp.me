class Solution:
    def continuousSubarrays(self, nums: list[int]) -> int:
        cnt = {}  # значение окна: сколько раз оно есть в окне
        l = 0
        total = 0
        for r, x in enumerate(nums):
            cnt[x] = cnt.get(x, 0) + 1
            # в cnt не больше 4 ключей, поэтому max и min читают не больше 4 чисел
            while max(cnt) - min(cnt) > 2:
                y = nums[l]
                cnt[y] -= 1
                if cnt[y] == 0:
                    del cnt[y]
                l += 1
            total += r - l + 1
        return total


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 1, 1_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1]],
        [[1_000_000_000]],
        [[1, 3]],
        [[1, 4]],
        [[2, 2, 2, 2]],
        [[1, 1_000_000_000, 1]],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 2, 60), 1, Between(random, 3, 8))])
    cases.extend([
        [List(random, 100_000, 1, 1_000_000_000)],
        [List(random, 100_000, 999_999_998, 1_000_000_000)],
    ])
    return Calls(cases)
