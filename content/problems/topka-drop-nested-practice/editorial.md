### Разбор примера 1

После **Sorting** по `(l, -r)`: `[[1, 5], [1, 3], [2, 4], [4, 7], [5, 6]]`. Проходим с `max_r = -1` и оставляем только `[1, 5]` и `[4, 7]`.

::figure{id="ed-dp2-drop"}

### Решение. Sorting по (l, -r) и фильтр r > max_r

1. Сортируем по `(s[0], -s[1])`.
2. Если `r > max_r`, добавляем `[l, r]` в ответ и обновляем `max_r = r`.

```python no-run
class Solution:
    def filterMaximalIntervals(self, segs: list[list[int]]) -> list[list[int]]:
        out: list[list[int]] = []
        max_r = -1
        for l, r in sorted(segs, key=lambda s: (s[0], -s[1])):
            if r > max_r:
                out.append([l, r])
                max_r = r
        return out
```

**Время:** O(m log m). **Дополнительная память:** O(m).

### Типичные ошибки

- **Сортировать по `(l, r)` вместо `(l, -r)`.** Короткий `[1, 3]` окажется раньше `[1, 5]`.
- **Использовать `r >= max_r`.** Тогда в ответе останутся одинаковые дубликаты `[1, 5], [1, 5]`.
- **Не учитывать пустой список `segs = []`.**
