class Solution:
    def numberOfWays(self, startPos: int, endPos: int, k: int) -> int:
        M = 10**9 + 7
        if abs(endPos - startPos) > k:
            return 0
        # ways[i]: число путей в позицию startPos - k + i
        ways = [0] * (2 * k + 1)
        ways[k] = 1
        for _ in range(k):
            pad = [0] + ways + [0]
            ways = [(pad[i] + pad[i + 2]) % M for i in range(2 * k + 1)]
        return ways[endPos - startPos + k]


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 3)
    Int(args[0], 1, 1_000)
    Int(args[1], 1, 1_000)
    Int(args[2], 1, 1_000)
