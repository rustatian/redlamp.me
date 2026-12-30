### Разбор примера 1

Для цепочки из `6` вершин порог равен `6 // 2 = 3`. Удалив `2`, получаем части `{0, 1}` (`2`) и `{3, 4, 5}` (`3`). Удалив `3`, получаем `{0, 1, 2}` (`3`) и `{4, 5}` (`2`). Ответ: `[2, 3]`.

::figure{id="ed-tr3-cent"}

### Решение. Проверка размеров частей через sub[u]

1. Строим `parent`, `order` и `sub[u]` без рекурсии.
2. Для каждой вершины `u = 0..n-1` проверяем `n - sub[u] <= n // 2` и `sub[v] <= n // 2` для всех детей `v`.

```python no-run
class Solution:
    def findTreeCentroids(self, n: int, edges: list[list[int]]) -> list[int]:
        adj: list[list[int]] = [[] for _ in range(n)]
        for u, v in edges:
            adj[u].append(v)
            adj[v].append(u)
        parent = [-1] * n
        order = [0]
        for u in order:
            for v in adj[u]:
                if v == parent[u]:
                    continue
                parent[v] = u
                order.append(v)
        sub = [1] * n
        for u in reversed(order):
            p = parent[u]
            if p != -1:
                sub[p] += sub[u]
        half = n // 2
        res: list[int] = []
        for u in range(n):
            ok = (n - sub[u]) <= half
            if ok:
                for v in adj[u]:
                    if v != parent[u] and sub[v] > half:
                        ok = False
                        break
            if ok:
                res.append(u)
        return res
```

**Время:** O(n). **Дополнительная память:** O(n).

### Типичные ошибки

- **Забыть верхнюю часть `n - sub[u]`.** Она соответствует компоненте, в которой остался корень `0`.
- **Искать только один центроид.** При чётном `n` их может быть ровно два.
- **Забыть `if v != parent[u]`.** Иначе `sub[parent[u]]` ложно проверится как размер ребёнка.
