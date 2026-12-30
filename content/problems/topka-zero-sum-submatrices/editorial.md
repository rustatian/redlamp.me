### Разбор примера 1

Для `target = 0` в матрице `[[0, 1, 0], [1, 1, 1], [0, 1, 0]]` отрицательных чисел нет, поэтому нулевую сумму дают только 4 угловых клетки `(0, 0), (0, 2), (2, 0), (2, 2)`.

::figure{id="ed-topka-zero-submat"}

### Решение. Сжатие столбцов + Prefix Sum в dict

1. Фиксируем левый столбец `c1`, обнуляем `row_sum = [0] * h`.
2. Двигаем `c2 = c1..w-1` и прибавляем `grid[r][c2]` к `row_sum[r]`.
3. В `row_sum` ведём `pref = 0` и `seen = {0: 1}`: сначала прибавляем `seen.get(pref - target, 0)`, потом обновляем `seen[pref]`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    h = int(data[0])
    w = int(data[1])
    target = int(data[2])
    pos = 3
    grid: list[list[int]] = []
    for _ in range(h):
        grid.append([int(x) for x in data[pos : pos + w]])
        pos += w

    ans = 0
    for c1 in range(w):
        row_sum = [0] * h
        for c2 in range(c1, w):
            seen: dict[int, int] = {0: 1}
            pref = 0
            for r in range(h):
                row_sum[r] += grid[r][c2]
                pref += row_sum[r]
                need = pref - target
                if need in seen:
                    ans += seen[need]
                seen[pref] = seen.get(pref, 0) + 1
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(h * w^2) в среднем. **Дополнительная память:** O(h) на `row_sum` и `seen`.

### Типичные ошибки

- **Добавлять `seen[pref]` до проверки `pref - target`.** При `target = 0` пустой отрезок посчитается как ответ.
- **Забыть начальную запись `{0: 1}`.** Тогда потеряются все **Submatrix**, начинающиеся со строки `r1 = 0`.
- **Использовать `Two Pointers` вместо `dict`.** В **Matrix** бывают отрицательные числа, поэтому префиксная сумма не монотонна.
