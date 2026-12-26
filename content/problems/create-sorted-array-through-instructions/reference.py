class Solution:
    def createSortedArray(self, instructions: list[int]) -> int:
        mod = 10**9 + 7
        max_v = max(instructions)
        size = 1
        while size <= max_v:
            size <<= 1
        tree = [0] * (2 * size)

        def range_sum(lo: int, hi: int) -> int:
            ans = 0
            lc, rc = lo + size, hi + size
            while lc < rc:
                if lc & 1:
                    ans += tree[lc]
                    lc += 1
                if rc & 1:
                    rc -= 1
                    ans += tree[rc]
                lc >>= 1
                rc >>= 1
            return ans

        cost = 0
        for x in instructions:
            less = range_sum(1, x)
            greater = range_sum(x + 1, max_v + 1)
            cost = (cost + (less if less < greater else greater)) % mod
            pos = x + size
            tree[pos] += 1
            pos >>= 1
            while pos > 0:
                tree[pos] = tree[2 * pos] + tree[2 * pos + 1]
                pos >>= 1
        return cost


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 1, 100_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "[[1]]",
        "[[5,5,5,5,5]]",
        "[[1,2,3,4,5,6]]",
        "[[6,5,4,3,2,1]]",
        "[[100000,1,50000,25000,75000]]",
    ]
    for n, max_v in ((12, 10), (50, 25), (250, 100), (1000, 2000), (3000, 50000)):
        out.append(Call(List(random, n, 1, max_v)))
    # Total raw cost equals 32000 * 31999 = 1_023_968_000 > 10^9 + 7 to test the modulo step.
    mod_case: list[int] = []
    for k in range(32000):
        mod_case.append(k + 1)
        mod_case.append(100000 - k)
    out.append(Call(mod_case))
    return out
