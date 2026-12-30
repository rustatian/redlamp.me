def build_phi(limit: int) -> list[int]:
    if limit < 1:
        return [0]
    phi = [0] * (limit + 1)
    phi[1] = 1
    primes: list[int] = []
    for i in range(2, limit + 1):
        if phi[i] == 0:
            phi[i] = i - 1
            primes.append(i)
        for p in primes:
            x = i * p
            if x > limit:
                break
            if i % p == 0:
                phi[x] = phi[i] * p
                break
            phi[x] = phi[i] * (p - 1)
    return phi


class Solution:
    def coprimePairsUpTo(self, queries: list[int]) -> list[int]:
        limit = max(queries)
        phi = build_phi(limit)
        pref = [0] * (limit + 1)
        for i in range(1, limit + 1):
            pref[i] = pref[i - 1] + phi[i]
        return [pref[q] for q in queries]


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 50_000, 1, 300_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Calls, List, Mulberry32

    random = Mulberry32(seed)
    return Calls([
        [[1]],
        [[2]],
        [[30]],
        [list(range(1, 50))],
        [[12, 24, 36, 48, 60, 120, 360, 720, 2310]],
        [List(random, 500, 1, 10_000)],
        [List(random, 5000, 1, 50_000)],
        [[300_000] * 500],
        [List(random, 20_000, 1, 200_000)],
        [List(random, 50_000, 1, 300_000)],
    ])
