class Solution:
    def getGoodIndices(self, variables: list[list[int]], target: int) -> list[int]:
        answer = []
        for i, (a, b, c, m) in enumerate(variables):
            digit = 1
            for _ in range(b):
                digit = digit * a % 10
            value = 1
            for _ in range(c):
                value = value * digit % m
            if value == target:
                answer.append(i)
        return answer


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    variables = args[0]
    Need(isinstance(variables, (list, tuple)) and 1 <= len(variables) <= 100)
    Int(args[1], 0, 1_000)
    for item in variables:
        Ints(item, 4, 4, 1, 1_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32
    random = Mulberry32(seed)

    def four(n: int, fixed: dict[int, int] | None = None) -> list[list[int]]:
        out: list[list[int]] = []
        for _ in range(n):
            v = List(random, 4, 1, 1000)
            if fixed:
                for i, x in fixed.items():
                    v[i] = x
            out.append(v)
        return out

    last_digits = (0, 1, 5, 6)
    return Calls([
        [[[2, 3, 3, 10], [3, 3, 3, 1], [6, 1, 1, 4]], 2],
        [[[39, 3, 1000, 1000]], 17],
        [four(5, {3: 1}), 0],
        [four(5), 1000],
        [[[1000, 1000, 1000, 1000] for _ in range(3)], 0],
        [
            [
                [
                    10 * Between(random, 1, 99) + last_digits[i % 4],
                    Between(random, 1, 1000),
                    Between(random, 1, 1000),
                    Between(random, 1, 10),
                ]
                for i in range(20)
            ],
            Between(random, 0, 9),
        ],
        [four(10), Between(random, 0, 9)],
        [four(30), 1],
        [four(50, {3: 10}), Between(random, 0, 9)],
        [[[1000, 1000, 1000, 1000] for _ in range(100)], 0],
        [four(100), 1000],
        [four(100, {0: 2}), Between(random, 0, 9)],
    ])
