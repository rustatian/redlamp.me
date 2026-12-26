class Solution:
    def findComplement(self, num: int) -> int:
        width = num.bit_length()
        mask = (1 << width) - 1
        return num ^ mask


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 2_147_483_647)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32

    random = Mulberry32(seed)
    max_int32 = 2_147_483_647
    edges = [1, 2, 3, 8, 15, 42, 1 << 30, max_int32]
    tests = [Call(value) for value in edges]
    for _ in range(5):
        tests.append(Call(Between(random, 1, max_int32)))
    return tests
