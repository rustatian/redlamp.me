from math import isqrt


class Solution:
    def countOfPeaks(self, nums: list[int], queries: list[list[int]]) -> list[int]:
        n = len(nums)
        b = max(1, isqrt(n))
        peak = [0] * n
        b_sum = [0] * ((n + b - 1) // b)

        def refresh(i: int) -> None:
            if i <= 0 or i >= n - 1:
                return
            want = 1 if nums[i] > nums[i - 1] and nums[i] > nums[i + 1] else 0
            if want != peak[i]:
                b_sum[i // b] += want - peak[i]
                peak[i] = want

        for i in range(1, n - 1):
            refresh(i)

        ans = []
        for q in queries:
            if q[0] == 1:
                lo, hi = q[1] + 1, q[2] - 1
                if lo > hi:
                    ans.append(0)
                    continue
                bl, br = lo // b, hi // b
                if bl == br:
                    ans.append(sum(peak[lo : hi + 1]))
                else:
                    total = sum(peak[lo : (bl + 1) * b])
                    for blk in range(bl + 1, br):
                        total += b_sum[blk]
                    total += sum(peak[br * b : hi + 1])
                    ans.append(total)
            else:
                idx, val = q[1], q[2]
                nums[idx] = val
                refresh(idx - 1)
                refresh(idx)
                refresh(idx + 1)
        return ans


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 3, 100_000, 1, 100_000)
    n = len(nums)
    raw_queries = args[1]
    Need(isinstance(raw_queries, (list, tuple)) and 1 <= len(raw_queries) <= 100_000)
    for item in raw_queries:
        Need(isinstance(item, (list, tuple)) and len(item) == 3)
        tp = Int(item[0], 1, 2)
        if tp == 1:
            lo = Int(item[1], 0, n - 1)
            Int(item[2], lo, n - 1)
        else:
            Int(item[1], 0, n - 1)
            Int(item[2], 1, 100_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, List, Mulberry32
    random = Mulberry32(seed)
    out = [
        "[[1,5,1],[[1,0,2],[1,0,1],[1,1,1],[2,1,1],[1,0,2]]]",
        "[[5,4,3,2,1],[[1,0,4],[2,2,10],[1,0,4],[1,1,3],[1,2,4]]]",
        "[[1,2,1,2,1,2,1],[[1,0,6],[1,1,5],[2,3,1],[1,0,6]]]",
        "[[3,3,3,3],[[1,0,3],[2,1,5],[1,0,3],[2,2,5],[1,0,3]]]",
    ]
    for n, q in ((12, 30), (50, 120), (200, 300), (800, 800), (2000, 1500), (4000, 2500)):
        nums = List(random, n, 1, 50)
        queries: list[list[int]] = []
        for i in range(q):
            if i == q - 1 or Between(random, 0, 1) == 0:
                left = Between(random, 0, n - 1)
                right = Between(random, left, n - 1)
                queries.append([1, left, right])
            else:
                queries.append([2, Between(random, 0, n - 1), Between(random, 1, 50)])
        out.append(Call(nums, queries))
    return out
