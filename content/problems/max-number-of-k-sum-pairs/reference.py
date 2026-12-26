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
