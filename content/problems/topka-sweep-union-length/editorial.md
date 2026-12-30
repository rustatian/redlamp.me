### Разбор примера 1

Отрезки `[1, 4]`, `[4, 6]`, `[8, 10]` дают события после **Sorting**:

`(1, 0), (4, 0), (4, 1), (6, 1), (8, 0), (10, 1)`.

- `(1, 0)`: `active = 1`, `max_overlap = 1`;
- `(4, 0)`: до события `active = 1 > 0` -> `union_len += 4 - 1 = 3`; затем `active = 2`, `max_overlap = 2`;
- `(4, 1)`: `union_len += 4 - 4 = 0`, `active = 1`;
- `(6, 1)`: `union_len += 6 - 4 = 2` (итого `5`), `active = 0`;
- `(8, 0)`: `active = 0`, ничего не прибавляем; затем `active = 1`;
- `(10, 1)`: `union_len += 10 - 8 = 2` (итого `7`), `active = 0`.

Ответ `[7, 2]`.

::figure{id="ed-topka-sweep-union"}

### Решение. События Sweep Line

1. На каждый `[l, r]` добавляем `(l, 0)` и `(r, 1)`.
2. Сортируем список событий: `(x, 0)` гарантированно идёт раньше `(x, 1)`.
3. На каждом событии сначала прибавляем `x - prev_x` при `active > 0`, затем обновляем `active` и `max_overlap`, и сдвигаем `prev_x = x`.

```python no-run
class Solution:
    def coveredLengthAndPeak(self, segments: list[list[int]]) -> list[int]:
        events: list[tuple[int, int]] = []
        for l, r in segments:
            events.append((l, 0))
            events.append((r, 1))
        events.sort()
        active = 0
        prev_x = events[0][0]
        union_len = 0
        max_overlap = 0
        for x, kind in events:
            if active > 0:
                union_len += x - prev_x
            if kind == 0:
                active += 1
                if active > max_overlap:
                    max_overlap = active
            else:
                active -= 1
            prev_x = x
        return [union_len, max_overlap]
```

**Время:** O(n log n). **Дополнительная память:** O(n) на список событий `events`.

### Типичные ошибки

- **Поставить конец раньше начала (`(r, 0)` и `(l, 1)` или `(l, 1)` и `(r, 0)`).** В точке касания `[1, 4]` и `[4, 6]` пик перекрытий окажется `1` вместо `2`.
- **Обновлять `union_len` после изменения `active`.** Тогда на пустых промежутках или закрытиях длина посчитается неверно.
- **Пропускать вырожденные отрезки `[x, x]`.** Они дают длину `0`, но всё равно повышают `max_overlap` в точке `x`.
