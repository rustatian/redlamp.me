### Разбор примера 1

Для `k = 4`:

- `d = 0`: `1`.
- `d = 1`: `4` (любой из `4` углов).
- `d = 2`: `4 * 2` (обе в одном углу) `+ C(4, 2) = 6` (по одной в двух углах) `= 14`.

::figure{id="ed-dp1-kcorner"}

### Решение. k проходов разбиений

1. Заводим `dp = [0] * (dMax + 1)`, `dp[0] = 1`.
2. Повторяем `k` раз цикл `for s_part in range(1, dMax + 1): for s in range(s_part, dMax + 1): dp[s] = (dp[s] + dp[s - s_part]) % mod`.

```python no-run
class Solution:
    def countKCornerCuts(self, dMax: int, k: int, mod: int) -> list[int]:
        dp = [0] * (dMax + 1)
        dp[0] = 1
        for _ in range(k):
            for part in range(1, dMax + 1):
                for s in range(part, dMax + 1):
                    dp[s] = (dp[s] + dp[s - part]) % mod
        return dp
```

**Время:** O(k * dMax^2). **Дополнительная память:** O(dMax).

### Типичные ошибки

- **Умножить `p[d]` на `k`.** При `d = 2` клетки могут быть распределены сразу по двум углам (`14 != 4 * 2`).
- **Обнулить `dp` между проходами.** Каждый новый угол добавляется поверх уже накопленного `dp`.
- **Забыть `% mod` при сложении.** Ответ быстро перерастёт модуль.
