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
