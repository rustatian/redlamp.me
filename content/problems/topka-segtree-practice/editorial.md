### Разбор примера 1

- `[2, 0, 3]`: `min(5, 2, 7) = 2`.
- `[2, 1, 5]`: `min(2, 7, 1, 4) = 1`.
- `[1, 3, 9]`: список становится `[5, 2, 7, 9, 4]`.
- `[2, 1, 5]`: `min(2, 7, 9, 4) = 2`.

::figure{id="ed-rb2-segtree"}

### Решение. Нижний итеративный Segment Tree

1. Находим `size = 2^k >= len(nums)` и заполняем пустые ячейки значением `+inf`.
2. Кладём `nums[i]` в `tree[size + i]` и строим родителей `size - 1 .. 1`.
3. `set_val` пересчитывает путь к корню (`i >>= 1`); `query` собирает минимум по `[l + size, r + size)`.

```python no-run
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
```

**Время:** O(n + q log n). **Дополнительная память:** O(n).

### Типичные ошибки

- **Инициализировать `ans = 0` вместо `10**18`.** Для положительных чисел ответ ошибочно станет `0`.
- **Проверять `r & 1` и читать `tree[r]` до `r -= 1`.** Полуинтервал `[l, r)` не включает `r`.
- **Забыть `i >>= 1` в конце `while i:` в `set_val`.** Цикл зависнет.
