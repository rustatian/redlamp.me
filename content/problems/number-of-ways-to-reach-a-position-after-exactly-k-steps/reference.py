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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32
    random = Mulberry32(seed)

    def reachable() -> str:
        start = Between(random, 1, 1000)
        end = Between(random, 1, 1000)
        d = abs(start - end)
        return Call(start, end, d + 2 * Between(random, max(0, 1 - d), (1000 - d) // 2))

    return [
        Call(1, 2, 3),
        Call(2, 5, 10),
        Call(5, 5, 2),
        Call(1, 1000, 999),
        Call(7, 3, 6),
        Call(1000, 1, 1),
        Call(1, 1, 1),
        *(reachable() for _ in range(3)),
        Call(500, 500, 1000),
        Call(1, 1000, 1000),
        Call(400, 600, 1000),
    ]
