class Solution:
    def maxRaisingPrefix(self, countA: int, sumA: int, items: list[int]) -> int:
        desc = sorted(items, reverse=True)
        pref = 0
        best = 0
        for k, x in enumerate(desc, start=1):
            pref += x
            if pref * countA > k * sumA:
                best = k
            else:
                break
        return best


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 3)
    Int(args[0], 1, 10**9)
    Int(args[1], 0, 10**15)
    Ints(args[2], 1, 50_000, 0, 10**9)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [1, 0, [0]],
        [1, 0, [1]],
        [1, 10**9, [10**9] * 20],
        [10**9, 10**15 - 1, [10**6] * 50],
        [10**9, 10**15 + 0, [10**6 + 1] + [10**6 - 1] * 5],
        [3, 10, [1, 2, 3, 4, 5, 6, 7]],
        [100, 5000, List(random, 200, 0, 100)],
        [10**6, 10**11, List(random, 5000, 90_000, 110_000)],
        [500, 500_000, List(random, 10_000, 0, 2000)],
        [10**9, 10**14, List(random, 50_000, 50_000, 150_000)],
        [10, 0, [0, 0, 0, 1, 0, 0]],
        [Between(random, 1, 1000), Between(random, 1, 10**6), List(random, 100, 0, 2000)],
    ]
    return Calls(cases)
