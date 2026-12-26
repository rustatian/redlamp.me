class Solution:
    def valueAfterKSeconds(self, n: int, k: int) -> int:
        M = 10**9 + 7
        a = [1] * n
        for _ in range(k):
            for i in range(1, n):
                # a[i - 1] уже новое: сумма a[0] + ... + a[i - 1]
                a[i] = (a[i] + a[i - 1]) % M
        return a[n - 1]


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 2)
    Int(args[0], 1, 1_000)
    Int(args[1], 1, 1_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32
    random = Mulberry32(seed)
    return [
        Call(4, 5),
        Call(5, 3),
        Call(1, 1),
        Call(1, 1000),
        Call(1000, 1),
        Call(2, 2),
        *(Call(Between(random, 2, 1000), Between(random, 2, 1000)) for _ in range(4)),
        Call(999, 1000),
        Call(1000, 1000),
    ]
