class Solution:
    def hammingWeight(self, n: int) -> int:
        return n.bit_count()


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 2_147_483_647)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32

    random = Mulberry32(seed)
    max_int32 = 2_147_483_647
    edges = [1, 3, 16, 31, 0x55555555, 1 << 30, max_int32]
    tests = [Call(value) for value in edges]
    for _ in range(5):
        tests.append(Call(Between(random, 1, max_int32)))
    return tests
