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
