class Solution:
    def subarraySum(self, nums: list[int], k: int) -> int:
        cnt = {0: 1}  # cnt[v] - сколько раз уже встретился префикс v
        s = 0  # сумма прочитанных чисел
        ans = 0
        for x in nums:
            s += x
            ans += cnt.get(s - k, 0)  # каждый более ранний префикс s - k даёт один Subarray
            cnt[s] = cnt.get(s, 0) + 1
        return ans


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 20_000, -1000, 1000)
    Int(args[1], -10_000_000, 10_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, List, Mulberry32

    random = Mulberry32(seed)
    # Brute force over all start indices performs n(n + 1) / 2 = 2 * 10^8 additions at n = 20,000.
    cases: list[list[object]] = [
        [[1], 1],
        [[-1000], -1000],
        [[1000], 0],
        [[0] * 20_000, 0],
        [[1000] * 20_000, 10_000_000],
        [[-1000, 1000] * 10_000, 0],
        *From(
            4,
            lambda _: [
                List(random, Between(random, 1, 60), -3, 3),
                Between(random, -5, 5),
            ],
        ),
        [List(random, 20_000, -1000, 1000), Between(random, -3000, 3000)],
        [List(random, 20_000, -2, 2), 1],
    ]
    return Calls(cases)
