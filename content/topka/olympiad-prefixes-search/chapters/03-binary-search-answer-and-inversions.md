:::lead
Когда прямой ответ найти трудно, а проверить «подойдёт ли число `X`?» легко, на помощь приходит **Binary Search** по ответу. А если неравенство «среднее **Subarray** меньше `X`» переписать через сдвинутые **Prefix Sum**, вся задача превращается в подсчёт инверсий в итеративном **Merge Sort**! В этой главе ты освоишь обе техники и научишься никогда не зацикливаться на выборе середины `mid`.
:::

## 1. Binary Search по ответу: нижняя и верхняя граница {#s1}

Вспомни две вечные формы **Binary Search** на отрезке `[lo, hi]`:

1. **Минимум** `X`, для которого `ok(X)` равно `True` (`FFF...TTT`):
   - `mid = (lo + hi) // 2` (округляем **вниз**);
   - если `ok(mid)`: `hi = mid`, иначе `lo = mid + 1`.
2. **Максимум** `X`, для которого `ok(X)` равно `True` (`TTT...FFF`):
   - `mid = (lo + hi + 1) // 2` (округляем **вверх**);
   - если `ok(mid)`: `lo = mid`, иначе `hi = mid - 1`.

Почему в максимуме нельзя писать `(lo + hi) // 2`? Проверь на отрезке из двух чисел `lo = 4, hi = 5`, где `ok(4) = True`, `ok(5) = False`:

- с `(4 + 5) // 2 = 4` ветка `if ok(mid): lo = mid` присвоит `lo = 4` и уйдёт в **бесконечный цикл**!
- с `(4 + 5 + 1) // 2 = 5` ветка `else: hi = mid - 1` сделает `hi = 4`, цикл `while lo < hi` сразу остановится на `4`.

::figure{id="op3-bsearch-bounds"}

Проверь этот принцип на классической задаче: перевезти коробки `weights = [3, 2, 2, 4, 1, 4]` по порядку за `days = 3` дня на корабле **минимальной** вместимости `cap`:

```python
def can_ship(weights: list[int], days: int, cap: int) -> bool:
    used = 1
    load = 0
    for w in weights:
        if load + w > cap:
            used += 1
            load = w
        else:
            load += w
    return used <= days


weights = [3, 2, 2, 4, 1, 4]
days = 3
lo = max(weights)
hi = sum(weights)
while lo < hi:
    mid = (lo + hi) // 2
    if can_ship(weights, days, mid):
        hi = mid
    else:
        lo = mid + 1
print("min cap:", lo, "ok(lo-1):", can_ship(weights, days, lo - 1))
```

Код печатает `min cap: 6 ok(lo-1): False` (`[3, 2]`, `[2, 4]`, `[1, 4]` -> ровно `3` дня). Заметь нижнюю границу `lo = max(weights)`: корабль вместимостью меньше самой тяжёлой коробки не увезёт её вообще!

## 2. Итеративный Merge Sort и подсчёт инверсий {#s2}

**Инверсия** - это пара индексов `(i, j)` с \(i < j\) и `a[i] > a[j]` (строгое неравенство). Например, в `[3, 1, 2]` инверсий `2`: `(3, 1)` и `(3, 2)`.

Как посчитать их быстрее, чем за \(O(n^2)\)? В **Merge Sort** мы сливаем две уже отсортированные половины `left = a[l..m-1]` и `right = a[m..r-1]`:

- если `a[i] <= a[j]`, берём левый элемент `a[i]` (равные элементы **не создают** инверсию!);
- если `a[i] > a[j]`, то `a[j]` строго меньше не только `a[i]`, но и **всех оставшихся** элементов левой половины `a[i..m-1]`! Значит, сразу прибавляем `m - i` к числу инверсий и берём `a[j]`.

Итеративная версия (снизу вверх, `step = 1, 2, 4, ...`) не использует **Recursion** и не упрётся в лимит глубины **Call Stack** Python `1000`. А проверка `if a[m - 1] <= a[m]: continue` ещё и пропускает уже отсортированные пары половин!

::figure{id="op3-merge-inversions"}

Запусти код и сравни число инверсий с полным перебором:

```python
def count_inversions(nums: list[int]) -> int:
    a = nums[:]
    n = len(a)
    buf = [0] * n
    inv = 0
    step = 1
    while step < n:
        for l in range(0, n - step, step * 2):
            m = l + step
            r = min(l + step * 2, n)
            if a[m - 1] <= a[m]:
                continue
            i, j, k = l, m, l
            while i < m and j < r:
                if a[i] <= a[j]:
                    buf[k] = a[i]
                    i += 1
                else:
                    buf[k] = a[j]
                    j += 1
                    inv += m - i
                k += 1
            if i < m:
                buf[k:r] = a[i:m]
            elif j < r:
                buf[k:r] = a[j:r]
            a[l:r] = buf[l:r]
        step *= 2
    return inv


sample = [3, 1, 4, 1, 5, 2]
brute = sum(
    1
    for i in range(len(sample))
    for j in range(i + 1, len(sample))
    if sample[i] > sample[j]
)
print("merge:", count_inversions(sample), "brute:", brute)
```

Оба способа выводят `6`.

## 3. Как посчитать Subarray со средним меньше X {#s3}

В сложной задаче `ro24-2c` нужно найти `k`-е по величине среднее значение **Subarray** (округлённое вниз). Ключевой шаг - по заданному `x` быстро узнать, сколько **Subarray** `[l..r]` имеют среднее **строго меньше `x`**.

Перепишем неравенство через **Prefix Sum** `P` (`P[0] = 0`):

\[
\frac{P[r] - P[l - 1]}{r - (l - 1)} < x
\]

Умножаем на положительную длину `r - (l - 1)`:

\[
P[r] - P[l - 1] < x \cdot r - x \cdot (l - 1)
\]

Переносим слагаемые с `r` влево, а с `l - 1` вправо:

\[
P[r] - x \cdot r < P[l - 1] - x \cdot (l - 1)
\]

Обозначим `b[i] = P[i] - x * i` для `i = 0..n`. Тогда условие превращается в \(b[i] > b[j]\) при \(i < j\) - то есть ровно в **число инверсий** в списке `b`!

Запусти код и проверь на `nums = [4, 1, 6, 2]`, `x = 3`:

```python
import itertools

nums = [4, 1, 6, 2]
x = 3
p = list(itertools.accumulate(nums, initial=0))
b = [p[i] - x * i for i in range(len(p))]
inv = sum(1 for i in range(len(b)) for j in range(i + 1, len(b)) if b[i] > b[j])
brute = sum(
    1
    for l in range(len(nums))
    for r in range(l, len(nums))
    if sum(nums[l : r + 1]) < x * (r - l + 1)
)
print("b:", b, "inv:", inv, "brute:", brute)
```

Оба способа дают `3` (`[1]`, `[2]` и `[4, 1]` со средним `2.5 < 3`). И всё это работает за \(O(n \log n)\) без единого `float`!

:::rule
**Правило Binary Search и Merge Sort.** Для минимума `ok(X)` бери `mid = (lo + hi) // 2` (`hi = mid` / `lo = mid + 1`), для максимума бери `mid = (lo + hi + 1) // 2` (`lo = mid` / `hi = mid - 1`). При подсчёте строгих инверсий в **Merge Sort** на равенстве `a[i] <= a[j]` бери **левый** элемент, а при `a[i] > a[j]` прибавляй `m - i`.
:::

**Время:** \(O(n \log S)\) для **Binary Search** по ответу (где `S` - ширина диапазона), \(O(n \log n)\) для подсчёта инверсий в **Merge Sort**. **Дополнительная память:** \(O(1)\) для проверки `can_ship`, \(O(n)\) для буфера `buf` в **Merge Sort**.

## 4. Что нужно запомнить {#s4}

- Выбор середины `mid` в **Binary Search** зависит от того, какую ветку присваиваешь как `lo = mid` (верхняя середина `(lo + hi + 1) // 2`) или `hi = mid` (нижняя середина `(lo + hi) // 2`).
- В `can_ship` и разбиении на `parts` групп нижняя граница `lo` равна `max(nums)`, а верхняя `hi` - `sum(nums)`.
- Итеративный **Merge Sort** работает снизу вверх (`step = 1, 2, 4, ...`), не тратит **Call Stack** и пропускает готовые пары проверкой `a[m - 1] <= a[m]`.
- Сдвинутый **Prefix Sum** `b[i] = P[i] - x * i` превращает подсчёт **Subarray** со средним строго меньше `x` в обычный подсчёт строгих инверсий в `b`.

## 5. Как решать задачи этой главы {#s5}

1. В тренажёре **Тренажёр: допиши Merge Sort и Binary Search по ответу** напиши `count_inversions` и `min_max_chunk_sum` руками, не забывая границу `lo = max(nums)`.
2. В задаче про корабль (`topka-ship-packages-days`) напиши проверку `can_ship` за один линейный проход и примени нижнюю середину `(lo + hi) // 2`.
3. В задаче про **Subarray** со средним меньше `x` построй `b[i] = P[i] - x * i` (длины `n + 1`, включая `b[0] = 0`) и вызови `count_inversions(b)`.
4. Затем переходи к `ro24-2c` из Полена: там эта же функция `count_inversions(b)` становится проверкой внутри верхнего **Binary Search** по целому ответу `mid`.
