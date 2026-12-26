class Solution:
    def numberOfSets(self, n: int, k: int) -> int:
        M = 10**9 + 7
        prev = [1] * n  # 0 отрезков: на точках от 0 до i один способ
        for j in range(1, k + 1):
            cur = [0] * n  # cur[i]: способы для j отрезков на точках от 0 до i
            s = 0  # prev[0] + ... + prev[i - 1]
            for i in range(1, n):
                s = (s + prev[i - 1]) % M
                # последний отрезок кончается до точки i или в точке i
                cur[i] = (cur[i - 1] + s) % M
            prev = cur
        return prev[n - 1]


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 2)
    n = Int(args[0], 2, 1_000)
    Int(args[1], 1, n - 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32
    random = Mulberry32(seed)

    def random_case() -> str:
        n = Between(random, 2, 1000)
        return Call(n, Between(random, 1, n - 1))

    return [
        Call(4, 2),
        Call(3, 1),
        Call(30, 7),
        Call(2, 1),
        Call(5, 4),
        Call(1000, 1),
        Call(1000, 999),
        *(random_case() for _ in range(3)),
        Call(1000, 500),
        Call(1000, 333),
    ]
