:::lead
В лекции «Префиксы, указатели и Binary Search» ты научился считать сумму любого прямоугольника за \(O(1)\). Но если прямоугольников \(O(h^2 w^2)\), перебирать все четыре границы слишком медленно. Здесь работает **сжатие Matrix по паре столбцов**: фиксируем левый столбец `c1` и двигаем правый `c2`, превращая двумерную задачу в одномерную за \(O(h \cdot w^2)\).
:::

## 1. Сжатие по паре столбцов и 2D Kadane's Algorithm {#s1}

Пусть дана **Matrix** размера `h x w`, и `w <= 250`. Переберём левый столбец `c1 = 0..w-1`, заведём список `row_sum = [0] * h`, а затем будем расширять правый столбец `c2 = c1..w-1`. На каждом шаге просто прибавим `grid[r][c2]` к `row_sum[r]` (за \(O(h)\) без пересчёта заново!).

Теперь любая пара строк `[r1, r2]` даёт сумму прямоугольника `(r1..r2, c1..c2)`, равную сумме **Subarray** `row_sum[r1..r2]`. Значит, максимум по всем `(r1, r2)` для текущих столбцов `(c1, c2)` находится за \(O(h)\) одномерным **Kadane's Algorithm**:

```python no-run
cur = row_sum[0]
best = row_sum[0]
for x in row_sum[1:]:
    cur = max(x, cur + x)
    if cur > best:
        best = cur
```

Инициализация `cur = best = row_sum[0]` критична: если **вся** **Matrix** отрицательна, алгоритм честно вернёт самый большой (наименее отрицательный) элемент, а не `0`!

::figure{id="sm3-col-compress"}

Запусти код и сверь 2D **Kadane's Algorithm** с полным перебором всех четырёх границ:

```python
def max_submatrix(grid: list[list[int]]) -> int:
    h, w = len(grid), len(grid[0])
    ans = grid[0][0]
    for c1 in range(w):
        row_sum = [0] * h
        for c2 in range(c1, w):
            for r in range(h):
                row_sum[r] += grid[r][c2]
            cur = row_sum[0]
            best = row_sum[0]
            for x in row_sum[1:]:
                cur = x if x > cur + x else cur + x
                if cur > best:
                    best = cur
            if best > ans:
                ans = best
    return ans


mat = [
    [1, -2, 3],
    [4, 5, -1],
    [-3, 2, 2],
]
h, w = len(mat), len(mat[0])
brute = max(
    sum(mat[r][c] for r in range(r1, r2 + 1) for c in range(c1, c2 + 1))
    for r1 in range(h)
    for r2 in range(r1, h)
    for c1 in range(w)
    for c2 in range(c1, w)
)
print("max_submatrix:", max_submatrix(mat), "ok:", max_submatrix(mat) == brute)
```

Общее время \(O(h \cdot w^2)\), память \(O(h)\). При `h > w` выгодно идти по столбцам, а если наоборот `w > h` (при `h <= 250`), точно так же можно фиксировать пару строк `(r1, r2)`.

## 2. Прямоугольник из единиц через гистограмму {#s2}

Иногда можно сделать ещё быстрее, \(O(h \cdot w)\). Если в **Matrix** только `0` и `1` и нужно найти наибольший по площади **Submatrix** целиком из `1`, представим каждую строку `r` как основание гистограммы: `heights[c]` равно числу подряд идущих единиц вверх от `(r, c)`. Если `grid[r][c] == '1'`, делаем `heights[c] += 1`, иначе сбрасываем `heights[c] = 0`. Затем запускаем функцию `max_hist_area(heights)` из главы 1 лекции «Монотонный Stack, скобки и сжатие матриц»!

```python
def max_ones_rect(grid: list[str]) -> int:
    w = len(grid[0])
    heights = [0] * w
    best = 0
    for row in grid:
        for c, ch in enumerate(row):
            heights[c] = heights[c] + 1 if ch == "1" else 0
        st: list[int] = []
        for i in range(w + 1):
            val = heights[i] if i < w else 0
            while st and heights[st[-1]] >= val:
                hh = heights[st.pop()]
                left = st[-1] if st else -1
                area = hh * (i - left - 1)
                if area > best:
                    best = area
            st.append(i)
    return best


bin_grid = ["10100", "10111", "11111", "10010"]
print("max_ones_rect:", max_ones_rect(bin_grid))
```

На последней строке прямоугольник из единиц ширины `3` и высоты `2` (столбцы `2..4`, строки `1..2`) даёт площадь `6`.

## 3. Двумерные скобочные Submatrix (мост к ro26-2c) {#s3}

В задаче из Полена (`ro26-2c`) дана **Matrix** из `'('` (`+1`) и `')'` (`-1`), причём `w <= 250` и `h * w <= 10^5`. Нужно посчитать число **Submatrix**, чьё чтение построчно слева направо образует правильную скобочную строку.

Снова фиксируем пару столбцов `(c1, c2)`. Для каждой строки `r` храним **две** величины на отрезке `[c1, c2]`:

- `row_sum[r]` - суммарный баланс этой строки;
- `row_min[r]` - минимальный префиксный баланс внутри этой строки (всегда `<= 0`, так как пустой префикс имеет баланс `0`).

Когда прибавляем столбец `c2` к строке `r`, обе величины обновляются за \(O(1)\):

```python no-run
delta = 1 if grid[r][c2] == "(" else -1
row_sum[r] += delta
if row_sum[r] < row_min[r]:
    row_min[r] = row_sum[r]
```

Теперь идём по строкам `r = 0..h-1` и держим знакомый из главы 2 **Stack** пар `[bal, cnt]` для стартовых префиксов `pref` (перед началом строки `r`). Важный порядок внутри шага `r`:

1. **Сначала** добавляем текущий старт `pref` в `st` (или увеличиваем `st[-1][1]`, если вершина равна `pref`). Это старт `r1 = r`, он ещё должен пройти проверку строки `r`!
2. Затем **снимаем** все пары с вершины, у которых `st[-1][0] > pref + row_min[r]`: внутри строки `r` баланс провалился ниже их стартового уровня!
3. Сдвигаем `pref += row_sum[r]`.
4. Если на вершине `st` оказалась пара с `st[-1][0] == pref`, прибавляем `st[-1][1]` к ответу!

::figure{id="sm3-row-min-stack"}

Запусти код и проверь совпадение с полным перебором всех **Submatrix**:

```python
def count_bracket_submatrices(grid: list[str]) -> int:
    h, w = len(grid), len(grid[0])
    ans = 0
    for c1 in range(w):
        row_sum = [0] * h
        row_min = [0] * h
        for c2 in range(c1, w):
            st: list[list[int]] = []
            pref = 0
            for r in range(h):
                delta = 1 if grid[r][c2] == "(" else -1
                row_sum[r] += delta
                if row_sum[r] < row_min[r]:
                    row_min[r] = row_sum[r]
                if st and st[-1][0] == pref:
                    st[-1][1] += 1
                else:
                    st.append([pref, 1])
                limit = pref + row_min[r]
                while st and st[-1][0] > limit:
                    st.pop()
                pref += row_sum[r]
                if st and st[-1][0] == pref:
                    ans += st[-1][1]
    return ans


def brute_bracket_submatrices(grid: list[str]) -> int:
    h, w = len(grid), len(grid[0])
    ans = 0
    for r1 in range(h):
        for r2 in range(r1, h):
            for c1 in range(w):
                for c2 in range(c1, w):
                    bal = 0
                    ok = True
                    for r in range(r1, r2 + 1):
                        for c in range(c1, c2 + 1):
                            bal += 1 if grid[r][c] == "(" else -1
                            if bal < 0:
                                ok = False
                                break
                        if not ok:
                            break
                    if ok and bal == 0:
                        ans += 1
    return ans


g = ["(())", ")()("]
fast = count_bracket_submatrices(g)
print("count:", fast, "ok:", fast == brute_bracket_submatrices(g))
```

Обрати внимание: в отличие от 1D версии, здесь `st` **пустеет** после `pop` при провале `limit`, но так как мы сначала положили `pref`, а потом сняли всё `> pref + row_min[r]`, новый уровень `pref` и все предыдущие старты строго упорядочены по возрастанию. А сам поиск ответа делается только при совпадении вершины `st[-1][0] == pref` (после `pref += row_sum[r]`, ведь `pref + row_sum[r] >= pref + row_min[r]`, значит всё, что осталось в `st`, не превышает `pref + row_min[r] <= pref`!).

:::rule
**Правило сжатия Matrix.** Когда одна сторона мала (`w <= 250`), фиксируй пару `(c1, c2)` и обновляй параметры каждой строки инкрементально за \(O(1)\) при сдвиге `c2`. После этого решай одномерную задачу по строкам: **Kadane's Algorithm** для максимума, **Prefix Sum** с **Hash Table** для точной суммы или монотонный **Stack** для скобочного баланса.
:::

## 4. Что нужно запомнить {#s4}

- В 2D **Kadane's Algorithm** инициализируй `cur = best = row_sum[0]`, чтобы правильно работать с **Matrix** из одних отрицательных чисел.
- Сбрасывай `row_sum` (и `row_min`) в нули при каждом новом `c1`, а при увеличении `c2` только дописывай новый столбец.
- Для скобочной **Matrix** порядок внутри строки `r` строгий: сначала добавь старт `pref`, затем сними всё `> pref + row_min[r]`, потом сдвинь `pref += row_sum[r]` и проверь `st[-1][0] == pref`.
- Подсчёт числа **Submatrix** с заданной суммой `target` использует ту же схему сжатия + `dict` префиксных сумм строки.

## 5. Как решать задачи этой главы {#s5}

1. В тренажёре **Тренажёр: допиши сжатие матрицы и 2D Kadane's Algorithm** реализуй цикл `(c1, c2)` и одномерный `kadane_1d`.
2. В задаче о прямоугольнике из единиц сведи каждую строку к гистограмме высот и примени решение из главы 1.
3. В задаче о **Submatrix** с суммой `target` объедини сжатие `(c1, c2)` с подсчётом пар **Prefix Sum** в `dict`.
4. Переходи к задаче из Полена `ro26-2c`: там ровно `count_bracket_submatrices` из раздела 3.
