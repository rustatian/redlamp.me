### Разбор примера 1

Для `[[1, -2, 3], [4, 5, -1], [-3, 2, 2]]` максимальная сумма `11` достигается на всей **Matrix** (строки `0..2`, столбцы `0..2`): `(1 - 2 + 3) + (4 + 5 - 1) + (-3 + 2 + 2) = 2 + 8 + 1 = 11`.

::figure{id="ed-topka-max-submat"}

### Решение. Сжатие столбцов и 1D Kadane's Algorithm

1. Фиксируем `c1` от `0` до `w - 1` и сбрасываем `row_sum = [0] * h`.
2. Двигаем `c2` от `c1` до `w - 1`, добавляя `grid[r][c2]` к `row_sum[r]`.
3. Находим максимум непустого отрезка в `row_sum` через `kadane_1d` и обновляем `ans`.

```python no-run
def kadane_1d(vals: list[int]) -> int:
    cur = vals[0]
    best = vals[0]
    for x in vals[1:]:
        cur = x if x > cur + x else cur + x
        if cur > best:
            best = cur
    return best


class Solution:
    def maxSubmatrixSum(self, grid: list[list[int]]) -> int:
        h, w = len(grid), len(grid[0])
        ans = grid[0][0]
        for c1 in range(w):
            row_sum = [0] * h
            for c2 in range(c1, w):
                for r in range(h):
                    row_sum[r] += grid[r][c2]
                best = kadane_1d(row_sum)
                if best > ans:
                    ans = best
        return ans
```

**Время:** O(h * w^2). **Дополнительная память:** O(h) на `row_sum`.

### Типичные ошибки

- **Инициализировать `best = 0` и `cur = 0`.** На отрицательной **Matrix** `[[-5, -2], [-3, -4]]` вернётся `0` вместо `-2`.
- **Забыть сбросить `row_sum` при переходе к новому `c1`.** Тогда в сумму попадут столбцы левее `c1`.
- **Пересчитывать сумму полосы заново на каждом `c2`.** Это замедлит решение до `O(h * w^3)`.
