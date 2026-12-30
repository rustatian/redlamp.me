### Разбор примера 1

`n = 12`, `divs = [2, 3]`. Непустые **Bitmask**:

- `mask = 01` (`{2}`): `lcm = 2`, размер `1` (`+`), вклад `+6`;
- `mask = 10` (`{3}`): `lcm = 3`, размер `1` (`+`), вклад `+4`;
- `mask = 11` (`{2, 3}`): `lcm = 6`, размер `2` (`-`), вклад `-2`.

Плохих чисел `bad = 6 + 4 - 2 = 8`. Хороших `12 - 8 = 4`.

::figure{id="ed-topka-bitmask-ie"}

### Решение. Перебор непустых Bitmask и ранняя остановка

1. Для каждой маски `mask in range(1, 1 << m)` считаем `cur_lcm` всех выбранных элементов `divs[i]`.
2. Как только `cur_lcm > n`, делаем `break`, чтобы число не росло до тысяч цифр.
3. Если `cur_lcm <= n`, добавляем `n // cur_lcm` к `bad` при нечётном `mask.bit_count()` и вычитаем при чётном.
4. Возвращаем `n - bad`.

```python no-run
import math


def count_not_divisible(n: int, divs: list[int]) -> int:
    m = len(divs)
    bad = 0
    for mask in range(1, 1 << m):
        cur_lcm = 1
        for i in range(m):
            if mask & (1 << i):
                cur_lcm = math.lcm(cur_lcm, divs[i])
                if cur_lcm > n:
                    break
        if cur_lcm <= n:
            term = n // cur_lcm
            if mask.bit_count() & 1:
                bad += term
            else:
                bad -= term
    return n - bad


class Solution:
    def countNotDivisible(self, n: int, divs: list[int]) -> int:
        return count_not_divisible(n, divs)
```

**Время:** O(m * 2^m) (на практике быстрее благодаря раннему `break` при `cur_lcm > n`). **Дополнительная память:** O(1).

### Типичные ошибки

- **Перемножать делители `prod *= divs[i]` вместо `math.lcm`.** Например, для `divs = [4, 6]` произведение даёт `24`, хотя числа, кратные обоим, имеют период `lcm(4, 6) = 12`.
- **Забыть `if cur_lcm > n: break`.** Произведение 15 чисел до `10^6` разрастается и сильно тормозит Python.
- **Перепутать знак `mask.bit_count() & 1`.** Тогда вместо вычитания пересечений они будут снова прибавляться.
