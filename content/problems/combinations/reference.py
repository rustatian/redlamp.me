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
