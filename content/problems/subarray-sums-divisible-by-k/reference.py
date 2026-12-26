class Solution:
    def subarraysDivByK(self, nums: list[int], k: int) -> int:
        freq = {0: 1}
        rem = 0
        for value in nums:
            rem = (rem + value) % k
            freq[rem] = freq.get(rem, 0) + 1

        answer = 0
        for size in freq.values():
            answer += size * (size - 1) // 2
        return answer


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args
    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 30_000, -10_000, 10_000)
    Int(args[1], 2, 10_000)
