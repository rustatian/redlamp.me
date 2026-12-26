class Solution:
    def maxXorSubsequences(self, nums: list[int]) -> int:
        basis = [0] * 30
        for x in nums:
            while x:
                bit = x.bit_length() - 1
                if basis[bit] == 0:
                    basis[bit] = x
                    break
                x ^= basis[bit]

        ans = 0
        for bit in range(29, -1, -1):
            if (ans ^ basis[bit]) > ans:
                ans ^= basis[bit]
        return ans


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 2, 100_000, 0, 1_000_000_000)
