### Разбор примера 1

`a = [4, 1, 6, 2]`, `x = 3`.

- **Prefix Sum** `P = [0, 4, 5, 11, 13]`.
- Сдвинутый список `b[i] = P[i] - 3 * i`: `[0, 1, -1, 2, 1]`.
- Строгие инверсии `b[i] > b[j]` при `i < j`: `(0, -1)` (индексы `0, 2` -> `[4, 1]`), `(1, -1)` (индексы `1, 2` -> `[1]`), `(2, 1)` (индексы `3, 4` -> `[2]`).

Итого `3`.

::figure{id="ed-topka-mean-below"}

### Решение. Сдвинутые Prefix Sum и итеративный Merge Sort

1. Условие `(P[j] - P[i]) / (j - i) < x` равносильно `P[i] - x * i > P[j] - x * j`.
2. Строим `b` длины `n + 1` с `b[0] = 0`, вычитая `x` на каждом шаге: `b[i + 1] = b[i] + a[i] - x`.
3. Считаем число строгих инверсий в `b` итеративным **Merge Sort** (на `b[i] <= b[j]` берём левый элемент).

```python no-run
import sys


def count_inversions(a: list[int]) -> int:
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


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    x = int(data[1])
    b = [0] * (n + 1)
    acc = 0
    for i in range(n):
        acc += int(data[2 + i]) - x
        b[i + 1] = acc
    sys.stdout.write(f"{count_inversions(b)}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n log n). **Дополнительная память:** O(n) на списки `b` и `buf`.

### Типичные ошибки

- **Забыть начальный элемент `b[0] = 0`.** Без него теряются все **Subarray**, начинающиеся с индекса `0`.
- **Посчитать нестрогие инверсии (`a[i] < a[j]` в `if`).** Тогда отрезки со средним ровно `x` (как `[1, 6, 2]` в примере 1) попадут в ответ.
- **Считать среднее в `float`.** Целые числа `b[i] = P[i] - x * i` полностью исключают ошибки округления.
