### Разбор примера 1

Запросы: `(4, 2)`, `(6, 3)`, `(5, 7)`, `(5, -1)`. Максимальное `n = 6`, поэтому строим `fact` и `inv_fact` длиной `7`:

- `C(4, 2) = 6`;
- `C(6, 3) = 20`;
- `C(5, 7) = 0` (`k > n`);
- `C(5, -1) = 0` (`k < 0`).

Итого `6 + 20 + 0 + 0 = 26`.

::figure{id="ed-topka-comb-table"}

### Решение. Таблицы Factorial и обратный проход

1. Прямой цикл заполняет `fact[i] = fact[i - 1] * i % mod`.
2. Один вызов `pow(fact[limit], mod - 2, mod)` даёт `inv_fact[limit]`.
3. Обратный цикл `for i in range(limit, 0, -1): inv_fact[i - 1] = inv_fact[i] * i % mod` восстанавливает все остальные обратные значения за `O(N)`.
4. В `ncr` обязательно проверяем `if k < 0 or k > n: return 0`.

```python no-run
MOD = 10**9 + 7


def build_fact_tables(limit: int, mod: int) -> tuple[list[int], list[int]]:
    fact = [1] * (limit + 1)
    for i in range(1, limit + 1):
        fact[i] = fact[i - 1] * i % mod
    inv_fact = [1] * (limit + 1)
    inv_fact[limit] = pow(fact[limit], mod - 2, mod)
    for i in range(limit, 0, -1):
        inv_fact[i - 1] = inv_fact[i] * i % mod
    return fact, inv_fact


def ncr(n: int, k: int, fact: list[int], inv_fact: list[int], mod: int) -> int:
    if k < 0 or k > n:
        return 0
    return fact[n] * inv_fact[k] % mod * inv_fact[n - k] % mod


class Solution:
    def sumCombinations(self, queries: list[list[int]]) -> int:
        max_n = max(q[0] for q in queries)
        fact, inv_fact = build_fact_tables(max_n, MOD)
        total = 0
        for n, k in queries:
            total = (total + ncr(n, k, fact, inv_fact, MOD)) % MOD
        return total
```

**Время:** O(N + Q + log MOD), где `N = max(n)` и `Q = len(queries)`. **Дополнительная память:** O(N) на таблицы `fact` и `inv_fact`.

### Типичные ошибки

- **Пропустить проверку `k < 0 or k > n`.** Тогда отрицательный индекс `inv_fact[-1]` вернёт мусор вместо `0`.
- **Вызывать `pow` на каждый запрос вместо обратного прохода.** Это даёт лишний множитель `log MOD` на каждом из `Q` запросов.
- **Умножать на `i - 1` в обратном цикле.** При `i = 1` тогда обнулится `inv_fact[0]`.
