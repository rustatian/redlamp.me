class Solution:
    def combine(self, n: int, k: int) -> list[list[int]]:
        c = list(range(1, k + 1))  # первый набор: 1, 2, ..., k
        res = []
        while True:
            res.append(c[:])
            # самое правое место i, где число ещё можно увеличить
            i = k - 1
            while i >= 0 and c[i] == n - k + i + 1:
                i -= 1
            if i < 0:
                return res
            c[i] += 1
            for j in range(i + 1, k):
                c[j] = c[j - 1] + 1


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    top = Int(args[0], 1, 20)
    Int(args[1], 1, top)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, Repeat

    random = Mulberry32(seed)

    def random_pair() -> str:
        n = Between(random, 3, 12)
        return Call(n, Between(random, 1, n))

    # The answer for k from 6 to 15 exceeds the output limit of the judge (1,000,000 characters).
    return [
        Call(1, 1),
        Call(2, 1),
        Call(2, 2),
        Call(20, 1),
        Call(20, 20),
        Call(6, 6),
        *Repeat(6, random_pair),
        Call(20, 5),
        Call(20, 16),
    ]
