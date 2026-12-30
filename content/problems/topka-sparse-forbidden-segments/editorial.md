### Разбор примера 1

`m = 5`, пары `(1, 3)` и `(3, 4)`.

- `r = 1..2`: запретов нет (`cur_l = 0`), хороших отрезков `1 + 2 = 3`.
- `r = 3`: сработала `(1, 3)`, `cur_l = 1`, хороших `3 - 1 = 2`.
- `r = 4..5`: сработала `(3, 4)`, `cur_l = 3`, хороших `(4 - 3) + (5 - 3) = 1 + 2 = 3`.

Ответ `3 + 2 + 3 = 8`.

::figure{id="ed-topka-sparse-forb"}

### Решение. Sweep Line по координатам v и арифметическая прогрессия

1. Группируем пары по правому концу `v`, храня только максимальное `u` (`by_r[v] = max(by_r[v], u)`).
2. Идём по отсортированным ключам `v`, поддерживая `cur_l` (максимальный запретный левый край до текущего `r`).
3. На промежутке `[prev_r, v - 1]` берём `a = max(prev_r, cur_l + 1)`, `b = v - 1`, и при `a <= b` прибавляем `(b - a + 1) * (a + b - 2 * cur_l) // 2`.
4. Не забываем обновить `cur_l` и после цикла обработать хвост `[prev_r, m]`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    m = int(data[0])
    k = int(data[1])
    by_r: dict[int, int] = {}
    pos = 2
    for _ in range(k):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
        if u > by_r.get(v, 0):
            by_r[v] = u

    def add_range(lo: int, hi: int, cur_l: int) -> int:
        a = lo if lo > cur_l + 1 else cur_l + 1
        if a > hi:
            return 0
        return (hi - a + 1) * (a + hi - 2 * cur_l) // 2

    cur_l = 0
    prev_r = 1
    ans = 0
    for v in sorted(by_r):
        ans += add_range(prev_r, v - 1, cur_l)
        if by_r[v] > cur_l:
            cur_l = by_r[v]
        prev_r = v
    ans += add_range(prev_r, m, cur_l)
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(k log k) независимо от `m`. **Дополнительная память:** O(k) на словарь `by_r`.

### Типичные ошибки

- **Забыть хвост `add_range(prev_r, m, cur_l)` после цикла.** Тогда потеряются все отрезки, оканчивающиеся на самой правой запрещённой координате и правее неё.
- **Перезаписывать `cur_l = by_r[v]` вместо `max`.** Новая пара может иметь меньшее `u`, чем более ранняя, и старое ограничение потеряется.
- **Вычитать отрицательное `r - cur_l` при запрещённой одиночной паре `(x, x)`.** Проверка `a = max(lo, cur_l + 1)` и `if a > hi: return 0` полностью защищает от этого.
