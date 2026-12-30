def count_inversions(nums: list[int]) -> int:
    a = nums[:]
    n = len(a)
    buf = [0] * n
    inv = 0
    step = 1
    while step < n:
        for l in range(0, n - step, step * 2):
            m = l + step
            r = min(l + step * 2, n)
            if a[m - 1] <= a[m]:
                continue
            i, j, k = l, m, l
            while i < m and j < r:
                if a[i] <= a[j]:
                    buf[k] = a[i]
                    i += 1
                else:
                    buf[k] = a[j]
                    j += 1
                    inv += m - i
                k += 1
            if i < m:
                buf[k:r] = a[i:m]
            elif j < r:
                buf[k:r] = a[j:r]
            a[l:r] = buf[l:r]
        step *= 2
    return inv


def min_max_chunk_sum(nums: list[int], parts: int) -> int:
    lo = max(nums)
    hi = sum(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        used = 1
        load = 0
        for x in nums:
            if load + x > mid:
                used += 1
                load = x
            else:
                load += x
        if used <= parts:
            hi = mid
        else:
            lo = mid + 1
    return lo


class Solution:
    def countInversionsAndSplit(self, nums: list[int], parts: int) -> list[int]:
        return [count_inversions(nums), min_max_chunk_sum(nums, parts)]


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 30_000, 0, 10**9)
    Int(args[1], 1, len(nums))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32, Permutation

    random = Mulberry32(seed)
    cases = [
        [[0], 1],
        [[0, 0, 0, 0, 0], 3],
        [[10**9] * 5, 2],
        [list(range(100, 0, -1)), 5],
        [list(range(1, 201)), 10],
        [Permutation(random, 50), 7],
        [List(random, 200, 0, 50), 15],
        [List(random, 2000, 0, 10**9), 50],
        [List(random, 10_000, 0, 1000), 25],
        [[3, 2, 2, 4, 1, 4], 3],
        [[1, 100, 1, 100, 1, 100], 2],
        [List(random, 300, 0, 10**6), Between(random, 1, 300)],
    ]
    return Calls(cases)
