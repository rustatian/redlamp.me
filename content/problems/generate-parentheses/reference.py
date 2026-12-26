class Solution:
    def generateParenthesis(self, n: int) -> list[str]:
        dp = [['']]  # dp[k]: все правильные String с k парами
        for k in range(1, n + 1):
            cur = []
            for i in range(k):
                # i пар внутри первой пары скобок, k - 1 - i пар после неё
                for a in dp[i]:
                    for b in dp[k - 1 - i]:
                        cur.append('(' + a + ')' + b)
            dp.append(cur)
        return dp[n]


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 8)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, Shuffle

    random = Mulberry32(seed)
    tests = [Call(1), Call(2)]
    for n in Shuffle(random, [3, 4, 5, 6, 7]):
        tests.append(Call(n))
    tests.extend([Call(Between(random, 3, 7)), Call(8), Call(8)])
    return tests
