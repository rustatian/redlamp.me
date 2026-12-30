class SegTree:
    def __init__(self, nums: list[int]) -> None:
        size = 1
        while size < len(nums):
            size <<= 1
        self.size = size
        self.inf = 10**18
        self.tree = [self.inf] * (2 * size)
        for i, v in enumerate(nums):
            self.tree[size + i] = v
        for i in range(size - 1, 0, -1):
            a = self.tree[i << 1]
            b = self.tree[(i << 1) | 1]
            self.tree[i] = a if a < b else b

    def set_val(self, idx: int, val: int) -> None:
        i = idx + self.size
        self.tree[i] = val
        i >>= 1
        while i:
            a = self.tree[i << 1]
            b = self.tree[(i << 1) | 1]
            self.tree[i] = a if a < b else b
            i >>= 1

    def query(self, l: int, r: int) -> int:
        l += self.size
        r += self.size
        ans = self.inf
        while l < r:
            if l & 1:
                if self.tree[l] < ans:
                    ans = self.tree[l]
                l += 1
            if r & 1:
                r -= 1
                if self.tree[r] < ans:
                    ans = self.tree[r]
            l >>= 1
            r >>= 1
        return ans


class Solution:
    def segmentTreeRangeMin(self, nums: list[int], ops: list[list[int]]) -> list[int]:
        st = SegTree(nums)
        ans: list[int] = []
        for op, a, b in ops:
            if op == 1:
                st.set_val(a, b)
            else:
                ans.append(st.query(a, b))
        return ans


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = args[0]
    Need(isinstance(nums, (list, tuple)) and 1 <= len(nums) <= 40_000)
    n = len(nums)
    for x in nums:
        Int(x, -10**9, 10**9)
    ops = args[1]
    Need(isinstance(ops, (list, tuple)) and 1 <= len(ops) <= 40_000)
    for item in ops:
        Need(isinstance(item, (list, tuple)) and len(item) == 3)
        op = Int(item[0], 1, 2)
        if op == 1:
            Int(item[1], 0, n - 1)
            Int(item[2], -10**9, 10**9)
        else:
            l = Int(item[1], 0, n - 1)
            Int(item[2], l + 1, n)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def rand_ops(n: int, q: int) -> list[list[int]]:
        out = []
        for _ in range(q):
            if Between(random, 0, 1) == 0:
                out.append([1, Between(random, 0, n - 1), Between(random, -10**9, 10**9)])
            else:
                l = Between(random, 0, n - 1)
                r = Between(random, l + 1, n)
                out.append([2, l, r])
        return out

    return Calls([
        [[10], [[2, 0, 1], [1, 0, -5], [2, 0, 1]]],
        [[1, 2, 3], [[2, 0, 1], [2, 1, 2], [2, 2, 3], [1, 0, 10], [2, 0, 3]]],
        [[10**9] * 8, [[2, 0, 8], [1, 7, -10**9], [2, 0, 8], [2, 0, 7]]],
        [[Between(random, -100, 100) for _ in range(50)], rand_ops(50, 100)],
        [[Between(random, -10**9, 10**9) for _ in range(5000)], rand_ops(5000, 5000)],
        [[i for i in range(10_000)], [[2, 0, 10_000], [1, 0, 20_000]] * 2000],
        [[100] * 10_000, [[1, i, -i] for i in range(5000)] + [[2, 0, 10_000]] * 2000],
        [[Between(random, -10**9, 10**9) for _ in range(15_000)], rand_ops(15_000, 6000)],
        [[-i for i in range(3000)], [[2, i, 3000] for i in range(3000)]],
        [[1, -1] * 5000, [[2, 0, 10_000], [1, 1, 100]] * 1000],
    ])
