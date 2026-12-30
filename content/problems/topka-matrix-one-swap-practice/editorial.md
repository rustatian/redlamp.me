### Разбор примера 1

Для `[[2, 1, 1], [1, 5, 4], [1, 4, 2]]` суммы строк `[4, 10, 7]`, суммы столбцов `[4, 10, 7]`, `total = 21`, `T = 7`.

Плохие строки `bad_r = [0, 1]` (`dr = [-3, +3]`), плохие столбцы `bad_c = [0, 1]` (`dc = [-3, +3]`). Обмен `(0, 0)=2` и `(1, 1)=5` даёт `2 - 5 = -3 = dr0` -> все суммы становятся `7`. Ответ: `True`.

::figure{id="ed-topka-mat-swap"}

### Решение. Инвариант суммы и 4 случая

1. Если `h != w`, возвращаем `total == 0`.
2. Если `total % h != 0`, возвращаем `False`. Иначе `t = total // h`.
3. Собираем `bad_r` и `bad_c`.
4. Проверяем `(0, 0)` -> `True`, `(2, 2)` -> обе диагонали, `(2, 0)` -> скан по столбцу `c`, `(0, 2)` -> скан по строке `r`.

```python no-run
class Solution:
    def canBalanceOneSwap(self, grid: list[list[int]]) -> bool:
        h, w = len(grid), len(grid[0])
        rsum = [sum(row) for row in grid]
        csum = [sum(grid[r][c] for r in range(h)) for c in range(w)]
        total = sum(rsum)
        if h != w:
            return total == 0
        if total % h != 0:
            return False
        t = total // h
        bad_r = [r for r in range(h) if rsum[r] != t]
        bad_c = [c for c in range(w) if csum[c] != t]
        if not bad_r and not bad_c:
            return True
        if len(bad_r) == 2 and len(bad_c) == 2:
            r1, r2 = bad_r
            c1, c2 = bad_c
            dr1, dr2 = rsum[r1] - t, rsum[r2] - t
            dc1, dc2 = csum[c1] - t, csum[c2] - t
            if dr1 == -dr2 == dc1 == -dc2 and grid[r1][c1] - grid[r2][c2] == dr1:
                return True
            if dr1 == -dr2 == dc2 == -dc1 and grid[r1][c2] - grid[r2][c1] == dr1:
                return True
            return False
        if len(bad_r) == 2 and not bad_c:
            r1, r2 = bad_r
            dr1 = rsum[r1] - t
            if dr1 == -(rsum[r2] - t):
                return any(grid[r1][c] - grid[r2][c] == dr1 for c in range(w))
            return False
        if not bad_r and len(bad_c) == 2:
            c1, c2 = bad_c
            dc1 = csum[c1] - t
            if dc1 == -(csum[c2] - t):
                return any(grid[r][c1] - grid[r][c2] == dc1 for r in range(h))
            return False
        return False
```

**Время:** O(h * w). **Дополнительная память:** O(h + w) на `rsum`, `csum`, `bad_r` и `bad_c`.

### Типичные ошибки

- **Сразу возвращать `False` при `h != w`.** Неквадратная **Matrix** из одних нулей сбалансирована (`T = 0`).
- **Перепутать знак `grid[r1][c1] - grid[r2][c2] == dr1`.** Строка `r1` теряет `grid[r1][c1]` и получает `grid[r2][c2]`.
- **Забыть случаи `(2, 0)` и `(0, 2)`.** Обмен внутри одного столбца или одной строки тоже допустим.
