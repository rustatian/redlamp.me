class Solution:
    def lengthOfLIS(self, nums: list[int], k: int) -> int:
        max_v = max(nums)
        size = 1
        while size <= max_v:
            size <<= 1
        tree = [0] * (2 * size)

        for x in nums:
            lo = x - k if x - k > 1 else 1
            best = 0
            lc, rc = lo + size, x + size
            while lc < rc:
                if lc & 1:
                    if tree[lc] > best:
                        best = tree[lc]
                    lc += 1
                if rc & 1:
                    rc -= 1
                    if tree[rc] > best:
                        best = tree[rc]
                lc >>= 1
                rc >>= 1
            cand = best + 1
            pos = x + size
            if cand > tree[pos]:
                tree[pos] = cand
                pos >>= 1
                while pos > 0:
                    left_v = tree[2 * pos]
                    right_v = tree[2 * pos + 1]
                    tree[pos] = left_v if left_v > right_v else right_v
                    pos >>= 1
        return tree[1]


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args
    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 100_000, 1, 100_000)
    Int(args[1], 1, 100_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "[[1],1]",
        "[[5,4,3,2,1],10]",
        "[[1,2,3,4,5],1]",
        "[[1,1,1,1],5]",
        "[[1,100000],100000]",
        "[[1,100000],99998]",
    ]
    for n, max_v, k in ((15, 20, 3), (60, 50, 5), (300, 500, 20), (1500, 3000, 200), (5000, 10000, 500)):
        out.append(Call(List(random, n, 1, max_v), k))
    return out
