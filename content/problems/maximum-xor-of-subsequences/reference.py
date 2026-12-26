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


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "[[0,0]]",
        "[[0,1000000000]]",
        "[[1,2,4,8,16]]",
        "[[7,7,7,7]]",
        "[[5,2,3]]",
    ]
    for n in (5, 25, 200, 1500, 8000, 20_000):
        out.append(Call(List(random, n, 0, 1_000_000_000)))
    return out
