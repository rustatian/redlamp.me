### Разбор примера 1

Для `a = [2, 10]` и `b = [5, 4]`:

- `(a, b)`: `10 * 2 + 4 * (2 + 5) = 20 + 28 = 48`.
- `(b, a)`: `4 * 5 + 10 * (5 + 2) = 20 + 70 = 90`.

Минимум равен `48`.

::figure{id="ed-topka-weighted-wait"}

### Решение. Доказательство обменом и cmp_to_key

1. Порядок `(a, b)` лучше `(b, a)`, когда `d_a * w_b < d_b * w_a`.
2. Сортируем `jobs` с точной целочисленной функцией сравнения через `functools.cmp_to_key`.
3. Накапливаем текущее время `t += d` и сумму `ans += w * t`.

```python no-run
from functools import cmp_to_key


class Solution:
    def minWeightedCompletion(self, jobs: list[list[int]]) -> int:
        def cmp(a: list[int], b: list[int]) -> int:
            lhs = a[0] * b[1]
            rhs = b[0] * a[1]
            if lhs < rhs:
                return -1
            if lhs > rhs:
                return 1
            return 0

        t = 0
        ans = 0
        for d, w in sorted(jobs, key=cmp_to_key(cmp)):
            t += d
            ans += w * t
        return ans
```

**Время:** O(n log n). **Дополнительная память:** O(n) на отсортированную копию.

### Типичные ошибки

- **Сортировать только по `d` или только по `w`.** На `[[2, 1], [3, 100]]` порядок по `d` даст `2 + 500 = 502` вместо `300 + 5 = 305`.
- **Делить `d / w` через `float`.** Для больших близких дробей `float` может ошибиться; целое сравнение `d_a * w_b - d_b * w_a` всегда точно.
- **Считать штраф по времени старта вместо времени завершения `T_i`.** По условию штраф равен `w_i * T_i` (уже после прибавления `d`).
