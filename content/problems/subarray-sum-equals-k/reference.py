class Solution:
    def subarraySum(self, nums: list[int], k: int) -> int:
        cnt = {0: 1}  # cnt[v] - сколько раз уже встретился префикс v
        s = 0  # сумма прочитанных чисел
        ans = 0
        for x in nums:
            s += x
            ans += cnt.get(s - k, 0)  # каждый более ранний префикс s - k даёт один Subarray
            cnt[s] = cnt.get(s, 0) + 1
        return ans


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 20_000, -1000, 1000)
    Int(args[1], -10_000_000, 10_000_000)
