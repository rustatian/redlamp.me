### Разбор примера 1

Для таблицы `[[1, 2, 3], [4, 5, 6]]` строим `pref` размером `3 x 4`:

- `pref[0] = [0, 0, 0, 0]`
- `pref[1] = [0, 1, 3, 6]`
- `pref[2] = [0, 5, 12, 21]`

Запрос `[1, 1, 1, 2]`: `pref[2][3] - pref[1][3] - pref[2][1] + pref[1][1] = 21 - 6 - 5 + 1 = 11`.

::figure{id="ed-topka-prefix2d"}

### Решение. 2D Prefix Sum с нулевым отступом

1. Создаём `pref = [[0] * (cols + 1) for _ in range(rows + 1)]`.
2. Каждая ячейка `pref[r + 1][c + 1]` складывает верхнюю и левую суммы, вычитает дважды учтённый угол `pref[r][c]` и прибавляет `grid[r][c]`.
3. На запросе `[r1, c1, r2, c2]` вычитаем полосы сверху и слева и возвращаем один раз `pref[r1][c1]`.

```python no-run
def build_prefix_2d(grid: list[list[int]]) -> list[list[int]]:
    rows = len(grid)
    cols = len(grid[0])
    pref = [[0] * (cols + 1) for _ in range(rows + 1)]
    for r in range(rows):
        for c in range(cols):
            pref[r + 1][c + 1] = (
                pref[r][c + 1] + pref[r + 1][c] - pref[r][c] + grid[r][c]
            )
    return pref


def rect_sum(pref: list[list[int]], r1: int, c1: int, r2: int, c2: int) -> int:
    return (
        pref[r2 + 1][c2 + 1]
        - pref[r1][c2 + 1]
        - pref[r2 + 1][c1]
        + pref[r1][c1]
    )


class Solution:
    def querySubmatrices(
        self, grid: list[list[int]], queries: list[list[int]]
    ) -> list[int]:
        pref = build_prefix_2d(grid)
        return [rect_sum(pref, r1, c1, r2, c2) for r1, c1, r2, c2 in queries]
```

**Время:** O(R * C + Q). **Дополнительная память:** O(R * C) на таблицу `pref`.

### Типичные ошибки

- **Создать таблицу через `[[0] * (cols + 1)] * (rows + 1)`.** Тогда все строки ссылаются на один и тот же список, и запись в одну строку портит все остальные.
- **Забыть вернуть `+ pref[r1][c1]`.** Верхний левый угол вычитается дважды, поэтому ответ будет занижен.
- **Сдвинуть `r1` и `c1` на `+1` в формуле запроса.** Границы `r1` и `c1` включительные, поэтому вычитаем `pref[r1][...]`, а не `pref[r1 + 1][...]`.
