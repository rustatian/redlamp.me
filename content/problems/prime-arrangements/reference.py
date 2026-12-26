class Solution:
    def numPrimeArrangements(self, n: int) -> int:
        is_prime = [True] * (n + 1)
        is_prime[0] = is_prime[1] = False
        p = 2
        while p * p <= n:
            if is_prime[p]:
                for multiple in range(p * p, n + 1, p):
                    is_prime[multiple] = False
            p += 1

        k = sum(is_prime)
        modulus = 10**9 + 7
        answer = 1
        for size in (k, n - k):
            for factor in range(2, size + 1):
                answer = answer * factor % modulus
        return answer


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 100)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32
    random = Mulberry32(seed)
    return Calls([
        [1],
        [2],
        [3],
        [4],
        [5],
        [10],
        [23],
        [97],
        *([Between(random, 11, 96)] for _ in range(3)),
        [98],
        [99],
        [100],
    ])
