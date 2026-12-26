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
