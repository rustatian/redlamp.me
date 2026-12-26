class Solution:
    def climbStairs(self, n: int) -> int:
        prev2, prev1 = 1, 1
        for _ in range(n - 1):
            prev2, prev1 = prev1, prev2 + prev1
        return prev1


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 45)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32
    random = Mulberry32(seed)
    inputs = [Call(n) for n in (1, 2, 3, 4, 5, 10, 20, 45)]
    for _ in range(4):
        inputs.append(Call(Between(random, 6, 44)))
    return inputs
