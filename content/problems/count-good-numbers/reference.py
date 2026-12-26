class Solution:
    def countGoodNumbers(self, n: int) -> int:
        mod = 1_000_000_007

        def power(base: int, exponent: int) -> int:
            result = 1
            while exponent:
                if exponent % 2:
                    result = result * base % mod
                base = base * base % mod
                exponent //= 2
            return result

        even = (n + 1) // 2
        odd = n // 2
        return power(5, even) * power(4, odd) % mod


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 1_000_000_000_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)
    return Calls([
        [1],
        [2],
        [3],
        [4],
        [50],
        *([Between(random, 1_000_000, 1_000_000_000_000_000)] for _ in range(4)),
        [1 << 49],
        [1_000_000_000_000_000 - 1],
        [1_000_000_000_000_000],
    ])
