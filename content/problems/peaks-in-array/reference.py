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
