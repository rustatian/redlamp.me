class Solution:
    def canArrange(self, arr: list[int], k: int) -> bool:
        waiting = {}
        for x in arr:
            r = x % k
            other = (-r) % k
            if other in waiting:
                waiting[other] -= 1
                if waiting[other] == 0:
                    del waiting[other]
            else:
                waiting[r] = waiting.get(r, 0) + 1
        return not waiting


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    arr = Ints(args[0], 1, 100_000, -1_000_000_000, 1_000_000_000)
    Need(len(arr) % 2 == 0)
    Int(args[1], 1, 100_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32, Shuffle
    random = Mulberry32(seed)

    def pairs(n: int, k: int) -> list[int]:
        a: list[int] = []
        for _ in range(n // 2):
            x = Between(random, -1_000_000_000, 1_000_000_000)
            r = (-x) % k
            partner = k * Between(random, -((1_000_000_000 + r) // k), (1_000_000_000 - r) // k) + r
            a.append(x)
            a.append(partner)
        Shuffle(random, a)
        return a

    def broken(a: list[int]) -> list[int]:
        b = list(a)
        i = Between(random, 0, len(b) - 1)
        if b[i] == 1_000_000_000:
            b[i] -= 1
        else:
            b[i] += 1
        return b

    k = Between(random, 2, 100)
    medium = pairs(1000, k)
    return Calls([
        [[1, 2, 3, 4, 5, 10, 6, 7, 8, 9], 5],
        [[1, 2, 3, 4, 5, 6], 7],
        [[1, 2, 3, 4, 5, 6], 10],
        [[-7, 5], 1],
        [[0] * 6, 7],
        [[3, 3, 3, 0, 1, 5], 6],
        [[-1, -9, -2, -8, -3, -7, -5, -10], 5],
        [medium, k],
        [broken(medium), k],
        [pairs(100000, 100000), 100000],
        [List(random, 100000, -1_000_000_000, 1_000_000_000), 2],
        [broken(pairs(100000, 99999)), 99999],
    ])
