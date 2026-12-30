### Разбор примера 1

`nums = [3, 1, 4, 2]`, `parts = 2`.

- В **Merge Sort**: слияние `[3]` и `[1]` даёт `1` инверсию (`[1, 3]`); слияние `[4]` и `[2]` даёт `1` инверсию (`[2, 4]`); слияние `[1, 3]` и `[2, 4]` даёт `1` инверсию `(3, 2)`. Всего `3`.
- В **Binary Search**: `lo = 4, hi = 10`. Проверка `mid = 5` требует `3` куска (`[3, 1]`, `[4]`, `[2]`), а `mid = 6` укладывается в `2` (`[3, 1]`, `[4, 2]`). Ответ `6`.

::figure{id="ed-topka-bsearch-merge"}

### Решение. Итеративный Merge Sort и нижний Binary Search

1. В `count_inversions` сливаем пары блоков размера `step`, пропуская уже отсортированные (`a[m - 1] <= a[m]`). На `a[i] > a[j]` прибавляем `m - i`.
2. В `min_max_chunk_sum` держим `lo = max(nums)` и `hi = sum(nums)` с нижней серединой `mid = (lo + hi) // 2`. Жадно считаем число кусков при лимите `mid`.

```python no-run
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
```

**Время:** O(n log n + n log S), где `S = sum(nums)`. **Дополнительная память:** O(n) на буфер **Merge Sort**.

### Типичные ошибки

- **Прибавлять `1` вместо `m - i` при взятии `a[j]`.** Тогда теряются все инверсии с оставшимися элементами левой половины.
- **Ставить `lo = 0` в `min_max_chunk_sum`.** Если `mid < max(nums)`, один элемент не влезет ни в один кусок.
- **Писать `a[i] < a[j]` вместо `a[i] <= a[j]`.** Равные элементы начнут ошибочно считаться строгими инверсиями.
