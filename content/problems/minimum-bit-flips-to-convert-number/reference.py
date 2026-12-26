class Solution:
    def minBitFlips(self, start: int, goal: int) -> int:
        diff = start ^ goal
        return diff.bit_count()


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    Int(args[0], 0, 1_000_000_000)
    Int(args[1], 0, 1_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32

    random = Mulberry32(seed)
    inputs = Calls(
        [
            [0, 0],
            [0, 1],
            [1, 0],
            [1, 2],
            [42, 42],
            [(1 << 29) - 1, 1 << 29],
            [1_000_000_000, 0],
        ]
    )
    for _ in range(5):
        inputs.append(
            Call(
                Between(random, 0, 1_000_000_000),
                Between(random, 0, 1_000_000_000),
            )
        )
    return inputs
