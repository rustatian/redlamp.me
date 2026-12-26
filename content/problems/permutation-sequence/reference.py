class Solution:
    def getPermutation(self, n: int, k: int) -> str:
        a = list(range(1, n + 1))
        for _ in range(k - 1):
            # самое правое i, где a[i] < a[i + 1]
            i = n - 2
            while a[i] > a[i + 1]:
                i -= 1
            # самое правое j, где a[j] > a[i]
            j = n - 1
            while a[j] < a[i]:
                j -= 1
            a[i], a[j] = a[j], a[i]
            a[i + 1:] = a[i + 1:][::-1]
        return "".join(map(str, a))


def validate(raw_input: str) -> None:
    import math
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    size = Int(args[0], 1, 9)
    Int(args[1], 1, math.factorial(size))


def generate_hidden(seed: int) -> list[str]:
    import math
    from gen import Between, Call, Mulberry32, Repeat

    random = Mulberry32(seed)

    def pick(n: int) -> str:
        return Call(n, Between(random, 1, math.factorial(n)))

    return [
        Call(1, 1),
        Call(2, 1),
        Call(2, 2),
        Call(3, 6),
        Call(4, 24),
        Call(9, 1),
        Call(9, 362_880),
        *Repeat(6, lambda: pick(Between(random, 3, 8))),
        pick(9),
        pick(9),
    ]
