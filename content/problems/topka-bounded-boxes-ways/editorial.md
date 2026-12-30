### Разбор примера 2

`n = 6, k = 3, limit = 3`. Нарушение `x_i >= 4`.

- `j = 0`: `C(3, 0) * C(6 + 2, 2) = 1 * 28 = +28`.
- `j = 1`: `C(3, 1) * C(2 + 2, 2) = 3 * 6 = -18`.
- `j = 2`: `2 * 4 = 8 > 6`, цикл завершается.

Итог: `28 - 18 = 10`.

::figure{id="ed-topka-bounded-boxes"}

### Решение. Stars and Bars и Inclusion-Exclusion по j

1. Если `n > k * limit`, сразу возвращаем `0`.
2. Строим `fact` и `inv_fact` до `max(n + k - 1, k)` (чтобы при `n = 0` безопасно обращаться к `fact[k]`).
3. Перебираем `j = 0, 1, ...`, пока `j <= k` и `j * (limit + 1) <= n`.
4. Прибавляем `C(k, j) * C(rem + k - 1, k - 1)` при чётном `j` и вычитаем при нечётном.

```python no-run
MOD = 10**9 + 7


class Solution:
    def countBoundedWays(self, n: int, k: int, limit: int) -> int:
        if n > k * limit:
            return 0
        max_n = max(n + k - 1, k)
        fact = [1] * (max_n + 1)
        for i in range(1, max_n + 1):
            fact[i] = fact[i - 1] * i % MOD
        inv_fact = [1] * (max_n + 1)
        inv_fact[max_n] = pow(fact[max_n], MOD - 2, MOD)
        for i in range(max_n, 0, -1):
            inv_fact[i - 1] = inv_fact[i] * i % MOD

        def ncr(a: int, b: int) -> int:
            if b < 0 or b > a:
                return 0
            return fact[a] * inv_fact[b] % MOD * inv_fact[a - b] % MOD

        ans = 0
        step = limit + 1
        j = 0
        while j <= k and j * step <= n:
            rem = n - j * step
            ways = ncr(k, j) * ncr(rem + k - 1, k - 1) % MOD
            if j & 1:
                ans = (ans - ways) % MOD
            else:
                ans = (ans + ways) % MOD
            j += 1
        return ans
```

**Время:** O(n + k + log MOD). **Дополнительная память:** O(n + k) на таблицы **Factorial**.

### Типичные ошибки

- **Вычитать `j * limit` вместо `j * (limit + 1)`.** Коробка со значением `limit` разрешена, нарушение начинается с `limit + 1`.
- **Забыть проверку `n > k * limit`.** При `n = 100, k = 2, limit = 0` таблицы бы строились зря (при `limit == 0` и `n == 0` ответ `1`).
- **Оставлять отрицательный остаток без `% MOD`.** В Python `(ans - ways) % MOD` всегда держит ответ в `[0, MOD - 1]`.
