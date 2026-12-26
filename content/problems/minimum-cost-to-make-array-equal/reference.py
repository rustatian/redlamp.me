class Solution:
    def minCost(self, nums: list[int], cost: list[int]) -> int:
        pairs = list(zip(nums, cost))

        def eval_cost(target: int) -> int:
            return sum(abs(x - target) * c for x, c in pairs)

        lo = min(nums)
        hi = max(nums)
        while lo < hi:
            mid = (lo + hi) // 2
            if eval_cost(mid) <= eval_cost(mid + 1):
                hi = mid
            else:
                lo = mid + 1
        return eval_cost(lo)


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 100_000, 1, 1_000_000)
    cost = Ints(args[1], len(nums), len(nums), 1, 1_000_000)
    pairs = sorted(zip(nums, cost))
    half = (sum(cost) + 1) // 2
    acc = 0
    target = pairs[0][0]
    for v, c in pairs:
        acc += c
        if acc >= half:
            target = v
            break
    ans = sum(abs(v - target) * c for v, c in pairs)
    # Match the float64 exact integer ceiling from the Go reference.
    Need(ans <= (1 << 53) - 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32

    random = Mulberry32(seed)
    out = [
        "[[5],[10]]",
        "[[1,1000000],[1,1]]",
        "[[1,1000000],[1000000,1]]",
        "[[1,2,3,4],[5,5,5,5]]",
        "[[1,100,200],[1,1000,1]]",
    ]
    for n in (6, 30, 200, 1000, 5000, 12_000):
        out.append(Call(List(random, n, 1, 1_000_000), List(random, n, 1, 100_000)))
    return out
