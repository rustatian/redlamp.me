Разберём задачу на примере 2. В нём дана Matrix размером \(3 \times 3\): строки равны \([2, 7, 6]\), \([8, 5, 1]\), \([4, 3, 9]\). Суммы строк: \(15, 14, 16\). Суммы столбцов: \(14, 15, 16\). Общая сумма элементов равна \(45\). После любого обмена двух клеток общая сумма не меняется, поэтому если таблица стабильна с общей суммой строки и столбца \(T\), то сумма всех клеток равна и \(h \cdot T\), и \(w \cdot T\).

### Наблюдение о размерах и сумме

Если \(h \ne w\), то из равенства \(h \cdot T = w \cdot T\) следует \(T = 0\). Так как все числа неотрицательны, таблица может быть стабильной только когда все клетки равны \(0\). Тогда подходит обмен `(1, 1)` с `(1, 1)`.

Если \(h = w\), то \(T\) должно делиться нацело: сумма всех клеток должна быть кратна \(h\), и \(T = \frac{S}{h}\). Иначе ответ сразу `NO`.

В простой подзадаче \(h, w \le 3\) можно перебрать все пары клеток. Для \(h, w \le 1000\) это даёт O((hw)<sup>2</sup>) и слишком медленно.

### Решение 1. Разбор числа несовпадающих строк и столбцов

:::rule
**Правило.** Пусть \(dr_r = \text{sum}(\text{row } r) - T\) и \(dc_c = \text{sum}(\text{col } c) - T\). Один обмен клеток \((r_1, c_1)\) и \((r_2, c_2)\) с разностью \(d = s_{r_1, c_1} - s_{r_2, c_2}\) меняет не больше двух строк и не больше двух столбцов.
:::

Выпишем множества строк и столбцов с ненулевым отклонением. Возможны только четыре случая:

- **0 строк и 0 столбцов:** таблица уже стабильна, меняем `(1, 1)` с `(1, 1)`.
- **2 строки \(r_1, r_2\) и 2 столбца \(c_1, c_2\):** проверяем только две диагональные пары `(r1, c1)` с `(r2, c2)` и `(r1, c2)` с `(r2, c1)`. Обмен подходит, когда \(dr_{r_1} = -dr_{r_2} = dc_{c_1} = -dc_{c_2} = s_{r_1, c_1} - s_{r_2, c_2}\).
- **2 строки и 0 столбцов:** обмен обязан лежать в одном столбце \(c\). Проверяем все \(c\) за O(w): нужно \(dr_{r_1} = -dr_{r_2} = s_{r_1, c} - s_{r_2, c}\).
- **0 строк и 2 столбца:** симметрично проверяем все строки \(r\) за O(h): нужно \(dc_{c_1} = -dc_{c_2} = s_{r, c_1} - s_{r, c_2}\).

Во всех остальных случаях (например, 1 или 3 плохие строки) один обмен не может выровнять суммы, ответ `NO`.

На примере 2 плохие строки 2 и 3 (\(dr = [0, -1, 1]\)), плохие столбцы 1 и 3 (\(dc = [-1, 0, 1]\)). Для пары `(2, 1)` и `(3, 3)` разность \(8 - 9 = -1\) совпадает с \(dr_2 = -1\) и \(dc_1 = -1\).

::figure{id="swap-trace"}

```python no-run
import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    q = data[0]
    idx = 1
    out = []
    for _ in range(q):
        h = data[idx]
        w = data[idx + 1]
        idx += 2
        grid = []
        rsum = [0] * h
        csum = [0] * w
        total = 0
        for r in range(h):
            row = data[idx:idx + w]
            idx += w
            grid.append(row)
            s = sum(row)
            rsum[r] = s
            total += s
            for c, val in enumerate(row):
                csum[c] += val
        if h != w:
            if total == 0:
                out.append("YES\n1 1\n1 1")
            else:
                out.append("NO")
            continue
        if total % h != 0:
            out.append("NO")
            continue
        target = total // h
        bad_r = [r for r in range(h) if rsum[r] != target]
        bad_c = [c for c in range(w) if csum[c] != target]
        nr, nc = len(bad_r), len(bad_c)
        if nr == 0 and nc == 0:
            out.append("YES\n1 1\n1 1")
        elif nr == 2 and nc == 2:
            r1, r2 = bad_r
            c1, c2 = bad_c
            dr1, dr2 = rsum[r1] - target, rsum[r2] - target
            dc1, dc2 = csum[c1] - target, csum[c2] - target
            if dr1 == -dr2 == dc1 == -dc2 and grid[r1][c1] - grid[r2][c2] == dr1:
                out.append(f"YES\n{r1 + 1} {c1 + 1}\n{r2 + 1} {c2 + 1}")
            elif dr1 == -dr2 == dc2 == -dc1 and grid[r1][c2] - grid[r2][c1] == dr1:
                out.append(f"YES\n{r1 + 1} {c2 + 1}\n{r2 + 1} {c1 + 1}")
            else:
                out.append("NO")
        elif nr == 2 and nc == 0:
            r1, r2 = bad_r
            dr = rsum[r1] - target
            found = -1
            if dr == -(rsum[r2] - target):
                for c in range(w):
                    if grid[r1][c] - grid[r2][c] == dr:
                        found = c
                        break
            if found != -1:
                out.append(f"YES\n{r1 + 1} {found + 1}\n{r2 + 1} {found + 1}")
            else:
                out.append("NO")
        elif nr == 0 and nc == 2:
            c1, c2 = bad_c
            dc = csum[c1] - target
            found = -1
            if dc == -(csum[c2] - target):
                for r in range(h):
                    if grid[r][c1] - grid[r][c2] == dc:
                        found = r
                        break
            if found != -1:
                out.append(f"YES\n{found + 1} {c1 + 1}\n{found + 1} {c2 + 1}")
            else:
                out.append("NO")
        else:
            out.append("NO")
    sys.stdout.write("\n".join(out) + "\n")


solve()
```

**Время:** O(h · w) для одной таблицы и O(sum(h · w)) суммарно: каждую клетку читаем один раз, поиск пары в случаях `(2, 0)` и `(0, 2)` занимает O(w) или O(h), в случае `(2, 2)` проверяем две пары за O(1). **Дополнительная память:** O(h · w) на хранение текущей Matrix и её сумм строк и столбцов.

### Типичные ошибки

- **Забыть случай \(h \ne w\) с нулевой Matrix.** Такая таблица стабильна с \(T = 0\).
- **Перепутать знак разности \(s_{r_1, c_1} - s_{r_2, c_2}\).** Если из клетки \((r_1, c_1)\) уходит \(s_{r_1, c_1}\) и приходит \(s_{r_2, c_2}\), сумма строки \(r_1\) уменьшается на \(d = s_{r_1, c_1} - s_{r_2, c_2}\), значит требуется \(dr_{r_1} = d\).
