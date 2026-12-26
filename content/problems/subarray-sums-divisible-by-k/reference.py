class Solution:
    def subarraysDivByK(self, nums: list[int], k: int) -> int:
        freq = {0: 1}
        rem = 0
        for value in nums:
            rem = (rem + value) % k
            freq[rem] = freq.get(rem, 0) + 1

        answer = 0
        for size in freq.values():
            answer += size * (size - 1) // 2
        return answer


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args
    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 30_000, -10_000, 10_000)
    Int(args[1], 2, 10_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32
    random = Mulberry32(seed)
    return Calls([
        [[4, 5, 0, -2, -3, 1], 5],
        [[5], 9],
        [[0, 0, 0], 2],
        [[7] * 5, 7],
        [[(1 - 2 * (i % 2)) * Between(random, 1, 10000) for i in range(20)], Between(random, 2, 20)],
        [[Between(random, -10000, 10000)], 10000],
        *(
            [List(random, n, -10000, 10000), Between(random, 2, max_k)]
            for n, max_k in ((100, 20), (1000, 200), (10000, 10000))
        ),
        [[2 * Between(random, -5000, 5000) for _ in range(30000)], 2],
        [List(random, 30000, -10000, 10000), 10000],
        [[-10000] * 30000, 9999],
    ])
