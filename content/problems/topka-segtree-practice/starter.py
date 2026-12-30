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
        # TODO: обнови лист idx + self.size и пересчитай всех предков до корня 1.
        pass

    def query(self, l: int, r: int) -> int:
        # TODO: верни минимум на полуинтервале [l, r).
        pass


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
