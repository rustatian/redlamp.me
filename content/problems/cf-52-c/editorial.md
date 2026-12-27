### Почему нельзя делать цикл по отрезку и как обработать кольцо

При \(n = 2 \cdot 10^5\) и \(m = 2 \cdot 10^5\) прямое прибавление `+v` или поиск минимума циклом на отрезке делает до \(4 \cdot 10^{10}\) шагов. А отличие от обычного отрезка здесь только в кольцевой нумерации (\(0..n - 1\)): если `lf <= rg`, мы работаем с одним обычным полуинтервалом `[lf, rg + 1)`; если же `lf > rg`, циклический отрезок распадается ровно на два обычных полуинтервала: `[lf, n)` и `[0, rg + 1)`. Проверим пример 1 (\(n = 4, a = [1, 2, 3, 4]\)): запрос `rmq(3, 0)` разбивается на \([3, 4)\) (\(4\)) и \([0, 1)\) (\(1\)), давая \(\min(4, 1) = 1\); затем `inc(3, 0, -1)` превращает \(a\) в \([0, 2, 3, 3]\), после чего `rmq(0, 1)` и `rmq(2, 1)` возвращают \(0\).

Обрати внимание на формат ввода: запрос минимума содержит 2 числа в строке, а запрос прибавления - 3 числа, поэтому вход нужно читать **построчно** (`splitlines()`), а не плоским `split()`.

### Итеративное Lazy Segment Tree: range_add и range_min

Храним два списка длины `2 * size`: минимум `mn` (неиспользуемые листья равны \(+\infty\)) и отложенную добавку `add` (изначально \(0\)). Когда ко всем элементам узла прибавляется `d`, его минимум увеличивается ровно на `d`: `mn[node] += d`, а для внутреннего узла `node < size` копим `add[node] += d`.

Перед каждым обновлением и каждым запросом минимума спускаем метки по двум граничным путям `push(l0)` и `push(r0 - 1)`, обрабатываем покрывающие узлы в цикле `while lc < rc`, а после обновления пересчитываем предков через `pull(l0)` и `pull(r0 - 1)`. Итог для `lf > rg` в `rmq` - это минимум из двух обычных запросов.

::figure{id="ed-cf52c-lazy"}

```python no-run
import sys


def solve() -> None:
    lines = sys.stdin.read().splitlines()
    n = int(lines[0])
    arr = list(map(int, lines[1].split()))
    m = int(lines[2])

    size, height = 1, 0
    while size < n:
        size <<= 1
        height += 1
    inf = 10**18
    mn = [inf] * (2 * size)
    add = [0] * (2 * size)
    for i, x in enumerate(arr):
        mn[size + i] = x
    for i in range(size - 1, 0, -1):
        left_v, right_v = mn[2 * i], mn[2 * i + 1]
        mn[i] = left_v if left_v < right_v else right_v

    def apply(node: int, d: int) -> None:
        mn[node] += d
        if node < size:
            add[node] += d

    def push(node: int) -> None:
        for shift in range(height, 0, -1):
            p = node >> shift
            d = add[p]
            if d:
                apply(2 * p, d)
                apply(2 * p + 1, d)
                add[p] = 0

    def pull(node: int) -> None:
        node >>= 1
        while node > 0:
            left_v, right_v = mn[2 * node], mn[2 * node + 1]
            mn[node] = (left_v if left_v < right_v else right_v) + add[node]
            node >>= 1

    def range_add(lo: int, hi: int, d: int) -> None:
        l0, r0 = lo + size, hi + size
        push(l0)
        push(r0 - 1)
        lc, rc = l0, r0
        while lc < rc:
            if lc & 1:
                apply(lc, d)
                lc += 1
            if rc & 1:
                rc -= 1
                apply(rc, d)
            lc >>= 1
            rc >>= 1
        pull(l0)
        pull(r0 - 1)

    def range_min(lo: int, hi: int) -> int:
        l0, r0 = lo + size, hi + size
        push(l0)
        push(r0 - 1)
        res = inf
        lc, rc = l0, r0
        while lc < rc:
            if lc & 1:
                if mn[lc] < res:
                    res = mn[lc]
                lc += 1
            if rc & 1:
                rc -= 1
                if mn[rc] < res:
                    res = mn[rc]
            lc >>= 1
            rc >>= 1
        return res

    out = []
    for i in range(3, 3 + m):
        parts = list(map(int, lines[i].split()))
        lf, rg = parts[0], parts[1]
        if len(parts) == 2:
            if lf <= rg:
                out.append(str(range_min(lf, rg + 1)))
            else:
                a = range_min(lf, n)
                b = range_min(0, rg + 1)
                out.append(str(a if a < b else b))
        else:
            v = parts[2]
            if lf <= rg:
                range_add(lf, rg + 1, v)
            else:
                range_add(lf, n, v)
                range_add(0, rg + 1, v)
    if out:
        sys.stdout.write("\n".join(out) + "\n")


solve()
```

**Время:** O(n + m log n) - сборка за O(n) и не больше двух запросов по O(log n) на каждую операцию. **Дополнительная память:** O(n) для списков `mn` и `add`.

### Типичные ошибки

- **Разбирать весь вход одним вызовом `sys.stdin.read().split()` вместо построчного `splitlines()`.** Запросы минимума содержат `2` числа в строке, а запросы прибавления `3` числа, поэтому плоский `split()` сотрёт границы строк и сломает разбор запросов.
- **Вычитать единицу из `lf` или забывать `+ 1` для правой границы `[lf, rg]`.** Индексы во входе уже начинаются с `0`, а правая граница `rg` включена: передача полуинтервала `(lf, rg)` без `+ 1` на запросе `0 0` сделает отрезок пустым и вернёт `inf`.
- **Брать `inf = 10**9` как бесконечность или забывать `pull` после `range_add`.** После `2 * 10^5` прибавлений по `10^6` значения элементов доходят до `2 * 10^11` (превышая `10^9`, поэтому нужен `10**18`), а без `pull(l0)` и `pull(r0 - 1)` предки в дереве сохранят старые минимумы.
