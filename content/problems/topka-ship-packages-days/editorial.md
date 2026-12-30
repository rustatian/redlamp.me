### Разбор примера 1

`weights = [3, 2, 2, 4, 1, 4]`, `days = 3`. Диапазон `[max(weights), sum(weights)] = [4, 16]`.

- `mid = 10` -> `2` дня `<= 3` (`hi = 10`).
- `mid = 7` -> `3` дня `<= 3` (`hi = 7`).
- `mid = 5` -> `4` дня `> 3` (`lo = 6`).
- `mid = 6` -> `3` дня `<= 3` (`hi = 6`).

Ответ `6`.

::figure{id="ed-topka-ship-days"}

### Решение. Binary Search по ответу и жадная проверка

1. Если вместимость `cap` достаточна, то любая большая вместимость тоже достаточна (монотонность).
2. Начинаем с `lo = max(weights)` и `hi = sum(weights)`.
3. На каждом шаге проверяем `mid = (lo + hi) // 2`: грузим коробки жадно, открывая новый день при `load + w > mid`.
4. Если `used <= days`, сдвигаем `hi = mid`, иначе `lo = mid + 1`.

```python no-run
class Solution:
    def minShipCapacity(self, weights: list[int], days: int) -> int:
        lo = max(weights)
        hi = sum(weights)
        while lo < hi:
            mid = (lo + hi) // 2
            used = 1
            load = 0
            for w in weights:
                if load + w > mid:
                    used += 1
                    load = w
                else:
                    load += w
            if used <= days:
                hi = mid
            else:
                lo = mid + 1
        return lo
```

**Время:** O(n log S), где `S = sum(weights) - max(weights)`. **Дополнительная память:** O(1).

### Типичные ошибки

- **Начинать `used` с `0` вместо `1`.** Первый день уже начат до первой коробки.
- **Сортировать `weights`.** Коробки нельзя переставлять: их грузят строго по порядку.
- **Ставить `lo = 1` вместо `max(weights)`.** При `mid < max(weights)` одна коробка сразу переполнит пустой день.
