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
