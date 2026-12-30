### Разбор примера 1

`phi[1] = 1`, `phi[2] = 1`, `phi[3] = 2`. Префиксные суммы:

- `pref[1] = 1`
- `pref[2] = 1 + 1 = 2`
- `pref[3] = 2 + 2 = 4`

Ответ равен `[1, 2, 4]`.

::figure{id="ed-topka-linear-phi"}

### Решение. Линейное решето Эйлера

1. Инициализируем `phi = [0] * (limit + 1)`, `phi[1] = 1` и список найденных простых `primes = []`.
2. Для каждого `i` от `2` до `limit`:
   - если `phi[i] == 0`, значит `i` простое: ставим `phi[i] = i - 1` и добавляем `i` в `primes`;
   - перебираем `p` из `primes`: если `i * p > limit`, выходим из внутреннего цикла.
   - Если `i % p == 0`, пишем `phi[i * p] = phi[i] * p` и делаем `break`, чтобы каждое число создавалось ровно один раз.
   - Иначе `gcd(i, p) == 1`, поэтому `phi[i * p] = phi[i] * (p - 1)`.

```python no-run
def build_phi(limit: int) -> list[int]:
    if limit < 1:
        return [0]
    phi = [0] * (limit + 1)
    phi[1] = 1
    primes: list[int] = []
    for i in range(2, limit + 1):
        if phi[i] == 0:
            phi[i] = i - 1
            primes.append(i)
        for p in primes:
            x = i * p
            if x > limit:
                break
            if i % p == 0:
                phi[x] = phi[i] * p
                break
            phi[x] = phi[i] * (p - 1)
    return phi


class Solution:
    def coprimePairsUpTo(self, queries: list[int]) -> list[int]:
        limit = max(queries)
        phi = build_phi(limit)
        pref = [0] * (limit + 1)
        for i in range(1, limit + 1):
            pref[i] = pref[i - 1] + phi[i]
        return [pref[q] for q in queries]
```

**Время:** O(M + q), где `M = max(queries)` и `q = len(queries)`. **Дополнительная память:** O(M) для `phi`, `primes` и `pref`.

### Типичные ошибки

- **Забыть `break` в ветке `if i % p == 0:`.** Тогда числа вроде `12 = 4 * 3` обработаются повторно, а формула `phi[4] * (3 - 1)` всё равно сработает случайно, но время вырастет и для других составных функций решето сломается.
- **Перепутать `phi[i] * p` и `phi[i] * (p - 1)`.** На `i = 2, p = 2` получится `phi[4] = 1` вместо `2`.
