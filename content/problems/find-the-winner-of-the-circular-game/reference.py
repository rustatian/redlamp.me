class Solution:
    def findTheWinner(self, n: int, k: int) -> int:
        j = 0  # место победителя в круге из 1 друга, места с 0
        for s in range(2, n + 1):
            j = (j + k) % s
        return j + 1


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    m = Int(args[0], 1, 500)
    Int(args[1], 1, m)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [1, 1],
        [2, 1],
        [2, 2],
        [5, 2],
        [6, 5],
        [500, 1],
        [500, 500],
    ]
    for _ in range(4):
        n = Between(random, 2, 60)
        cases.append([n, Between(random, 1, n)])
    cases.extend([
        [500, Between(random, 2, 499)],
        [500, 499],
    ])
    return Calls(cases)
