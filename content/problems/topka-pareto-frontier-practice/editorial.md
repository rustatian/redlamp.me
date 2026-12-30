### Разбор примера 1

После **Sorting**: `[[2, 3], [2, 5], [4, 4], [5, 2], [6, 3]]`. Оставляем только строго убывающие по `edits`: `[[2, 3], [5, 2]]`.

::figure{id="ed-dp3-pareto"}

### Решение. Sorting + строго убывающий best_e

1. Идём по `sorted(pairs)`.
2. При `e >= ub` пропускаем.
3. При `e < best_e` добавляем `[c, e]` и ставим `best_e = e`.

```python no-run
class Solution:
    def pruneParetoFrontier(self, pairs: list[list[int]], ub: int) -> list[list[int]]:
        out: list[list[int]] = []
        best_e = ub
        for c, e in sorted(pairs):
            if e < best_e:
                out.append([c, e])
                best_e = e
        return out
```

**Время:** O(m log m). **Дополнительная память:** O(m).

### Типичные ошибки

- **Использовать `e <= best_e`.** Тогда останутся дубликаты и доминируемые пары с большим `cost`.
- **Начинать `best_e = ub + 1`.** Пары с `edits == ub` должны быть отброшены.
- **Сортировать только по `cost`, игнорируя `edits`.** Тогда `[2, 5]` может встать перед `[2, 3]`.
