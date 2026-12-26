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
