### Разбор примера 1

После **Sorting** по весу берём `(0, 1, 1)`, `(1, 2, 2)` и `(1, 3, 3)` (`merges = 3 = n - 1`). Вес: `1 + 2 + 3 = 6`.

::figure{id="ed-topka-kruskal"}

### Решение. Kruskal's Algorithm поверх DSU

1. Если `n == 1`, возвращаем `0`.
2. Сортируем рёбра по весу `e[2]`.
3. Проходим по рёбрам: при `ru != rv` объединяем компоненты, прибавляем `w` к `total` и увеличиваем `merges`.
4. При `merges == n - 1` возвращаем `total`, иначе `-1`.

```python no-run
class Solution:
    def minSpanningTreeCost(self, n: int, edges: list[list[int]]) -> int:
        if n == 1:
            return 0
        parent = list(range(n))
        size = [1] * n
        total = 0
        merges = 0
        for u, v, w in sorted(edges, key=lambda e: e[2]):
            ru, rv = u, v
            while parent[ru] != ru:
                parent[ru] = parent[parent[ru]]
                ru = parent[ru]
            while parent[rv] != rv:
                parent[rv] = parent[parent[rv]]
                rv = parent[rv]
            if ru != rv:
                if size[ru] < size[rv]:
                    ru, rv = rv, ru
                parent[rv] = ru
                size[ru] += size[rv]
                total += w
                merges += 1
                if merges == n - 1:
                    return total
        return -1
```

**Время:** O(m log m + n). **Дополнительная память:** O(n + m).

### Типичные ошибки

- **Забыть случай `n == 1` при `edges = []`.** Без раннего `return 0` вернётся `-1`.
- **Считать ответ `total == 0` признаком несвязности.** В связном **Graph** все веса могут быть нулями (`w = 0`).
- **Забыть проверить `merges == n - 1`.** На несвязном **Graph** алгоритм вернёт вес **Spanning Forest** вместо `-1`.
