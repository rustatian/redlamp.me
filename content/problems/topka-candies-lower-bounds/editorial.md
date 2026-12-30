### Разбор примера 1

`n = 4`, `mins = [1, 0, 2]`, `k = 3`. Сначала выдаём минимумы (`1 + 0 + 2 = 3`). Осталась `rem = 4 - 3 = 1` свободная конфета.

По методу **Stars and Bars** ставим `k - 1 = 2` перегородки среди `rem + k - 1 = 1 + 3 - 1 = 3` позиций: \(C_3^2 = 3\).

::figure{id="ed-topka-candies-lb"}

### Решение. Сдвиг минимумов и Stars and Bars

1. Вычисляем `rem = n - sum(mins)`. Если `rem < 0`, вернуть `0`.
2. Если `k == 1` или `rem == 0`, способ ровно `1`.
3. Иначе вычисляем `C(rem + k - 1, min(rem, k - 1)) % MOD` одним циклом числителя и знаменателя без лишней памяти.

```python no-run
MOD = 10**9 + 7


class Solution:
    def countDistributions(self, n: int, mins: list[int]) -> int:
        k = len(mins)
        rem = n - sum(mins)
        if rem < 0:
            return 0
        total = rem + k - 1
        r = min(rem, k - 1)
        num = 1
        den = 1
        for i in range(1, r + 1):
            num = num * (total - r + i) % MOD
            den = den * i % MOD
        return num * pow(den, MOD - 2, MOD) % MOD
```

**Время:** O(min(rem, k) + log MOD). **Дополнительная память:** O(1).

### Типичные ошибки

- **Прибавлять `sum(mins)` вместо вычитания.** Обязательные конфеты забираются из запаса `n`.
- **Забыть случай `rem < 0`.** Без проверки получится отрицательный аргумент в биномиальном коэффициенте.
- **Считать `C(rem + k - 1, k)` вместо `C(rem + k - 1, k - 1)`.** Для `k` коробок нужна ровно `k - 1` перегородка.
