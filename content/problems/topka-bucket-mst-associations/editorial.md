### Разбор примера 1

- `p = 1`: `[1, 3]` -> соединяем `(1, 3)` (`+1`, `merges = 1`).
- `p = 2`: `[0, 1, 2]` -> соединяем `(0, 1)` (`+2`) и `(0, 2)` (`+2`, `merges = 3 = n - 1`).
- `p = 3`: `[2, 3]` -> уже не нужен.

Итого: `1 + 2 + 2 = 5`.

::figure{id="ed-topka-bucket-mst"}

### Решение. Цепочка в корзинах по возрастанию p

1. Если `n == 1`, возвращаем `0`.
2. Создаём **DSU** на `n` вершин.
3. Проходим `p = 1..len(groups)`: для группы `grp` с `len(grp) >= 2` соединяем `grp[0]` со всеми `grp[i]` для `i = 1..len(grp)-1`.
4. При каждом настоящем слиянии добавляем `p` к `total` и останавливаемся при `merges == n - 1`.

```python no-run
class Solution:
    def minGroupConnectCost(self, n: int, groups: list[list[int]]) -> int:
        if n == 1:
            return 0
        parent = list(range(n))
        size = [1] * n
        total = 0
        merges = 0
        for p, grp in enumerate(groups, start=1):
            if len(grp) < 2:
                continue
            anchor = grp[0]
            for i in range(1, len(grp)):
                ra, rb = anchor, grp[i]
                while parent[ra] != ra:
                    parent[ra] = parent[parent[ra]]
                    ra = parent[ra]
                while parent[rb] != rb:
                    parent[rb] = parent[parent[rb]]
                    rb = parent[rb]
                if ra != rb:
                    if size[ra] < size[rb]:
                        ra, rb = rb, ra
                    parent[rb] = ra
                    size[ra] += size[rb]
                    total += p
                    merges += 1
                    if merges == n - 1:
                        return total
        return -1
```

**Время:** O((n + k + S) * alpha(n)), где `S = sum |grp|`. **Дополнительная память:** O(n).

### Типичные ошибки

- **Строить все пары `(u, v)` внутри каждой группы.** Одна группа длины `50 000` даст `1.25 * 10^9` рёбер.
- **Использовать 0-индексацию `p = 0..k-1` вместо `1..k`.** По условию первый признак имеет вес `1`.
- **Забыть случай `n == 1` при пустом `groups`.** Ответ равен `0`, не `-1`.
