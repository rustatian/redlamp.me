### Разбор примера 1

Для `nums = [1, 12, 30, 17]` строим `spf` до `limit = 30`.

- `x = 1`: цикл `while x > 1` не выполняется, сумма `0`.
- `x = 12`: `spf[12] = 2`, делим на `2` до конца (`12 -> 6 -> 3`), добавляем `2`. Затем `spf[3] = 3`, делим (`3 -> 1`), добавляем `3`. Сумма `2 + 3 = 5`.
- `x = 30`: `2 -> 15`, `3 -> 5`, `5 -> 1`. Сумма `2 + 3 + 5 = 10`.
- `x = 17`: `spf[17] = 17`, сумма `17`.

::figure{id="ed-topka-spf-trace"}

### Решение. Таблица SPF и пропуск повторов

1. В `build_spf(limit)` инициализируем `spf = list(range(limit + 1))`.
2. Перебираем `p` от `2` до `math.isqrt(limit)`. Если `spf[p] == p`, то `p` простое: идём по `m` от `p * p` до `limit` с шагом `p` и меняем `spf[m] = p` только при `spf[m] == m`.
3. В `distinct_primes(x, spf)` пока `x > 1`, берём `p = spf[x]`, добавляем `p` в результат и делим `x` на `p` циклом `while x % p == 0`.

```python no-run
import math


def build_spf(limit: int) -> list[int]:
    spf = list(range(limit + 1))
    for p in range(2, math.isqrt(limit) + 1):
        if spf[p] == p:
            for m in range(p * p, limit + 1, p):
                if spf[m] == m:
                    spf[m] = p
    return spf


def distinct_primes(x: int, spf: list[int]) -> list[int]:
    primes: list[int] = []
    while x > 1:
        p = spf[x]
        primes.append(p)
        while x % p == 0:
            x //= p
    return primes


class Solution:
    def sumDistinctPrimes(self, nums: list[int]) -> list[int]:
        spf = build_spf(max(nums))
        return [sum(distinct_primes(x, spf)) for x in nums]
```

**Время:** O(M log log M + n log M), где `n = len(nums)` и `M = max(nums)`. **Дополнительная память:** O(M) для `spf`.

### Типичные ошибки

- **Не пропускать кратность `p` в `distinct_primes`.** Если делать один `x //= p` вместо `while x % p == 0`, то на примере 2 для `x = 8` в сумму попадёт `2 + 2 + 2 = 6` вместо `2`.
- **Забыть `if spf[m] == m:` в `build_spf`.** Тогда `spf[12]` перезапишется на `3`, и разложение вернёт простые делители не по возрастанию.
