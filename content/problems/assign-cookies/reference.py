class Solution:
    def findContentChildren(self, g: list[int], s: list[int]) -> int:
        children = sorted(g)
        cookies = sorted(s)
        i = 0
        for cookie in cookies:
            if i == len(children):
                break
            if cookie >= children[i]:
                i += 1
        return i


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 30_000, 1, 2_147_483_647)
    Ints(args[1], 0, 30_000, 1, 2_147_483_647)


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, List, Mulberry32
    random = Mulberry32(seed)
    max_int32 = 2_147_483_647
    inputs = Calls([
        [[1], []],
        [[5], [5]],
        [[5], [4]],
        [[1, 3], [1, 3]],
        [[2, 3, 5], [1, 2, 4]],
        [[max_int32, 1], [1, max_int32 - 1, max_int32]],
    ])
    for n, m in ((3, 0), (5, 5), (12, 8), (50, 80), (500, 400), (5000, 5000)):
        hi = 10000 if n >= 500 else 20
        inputs.append(Call(List(random, n, 1, hi), List(random, m, 1, hi)))
    return inputs
