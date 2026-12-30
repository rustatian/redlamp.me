### Разбор примера 1

Для рёбер `[0-1, 0-2, 1-3, 1-4]`:

- `order = [0, 1, 2, 3, 4]`, `depth = [0, 1, 1, 2, 2]`.
- В обратном порядке дети `3, 4` прибавляют по `1` к `1` (`sub[1] = 3`), затем `1, 2` прибавляют `3` и `1` к `0` (`sub[0] = 5`).

::figure{id="ed-tr1-order"}

### Решение. Итеративный BFS order + обратный проход

1. Строим списки смежности `adj`.
2. Обходим от корня `0` через список `order = [0]`, пропуская `v == parent[u]`.
3. В `reversed(order)` прибавляем `sub[u]` к `sub[parent[u]]`.

```python no-run
class Solution:
    def subtreeSizesAndDepths(self, n: int, edges: list[list[int]]) -> list[list[int]]:
        adj: list[list[int]] = [[] for _ in range(n)]
        for u, v in edges:
            adj[u].append(v)
            adj[v].append(u)
        parent = [-1] * n
        depth = [0] * n
        order = [0]
        for u in order:
            for v in adj[u]:
                if v == parent[u]:
                    continue
                parent[v] = u
                depth[v] = depth[u] + 1
                order.append(v)
        sub = [1] * n
        for u in reversed(order):
            p = parent[u]
            if p != -1:
                sub[p] += sub[u]
        return [[sub[i], depth[i]] for i in range(n)]
```

**Время:** O(n). **Дополнительная память:** O(n).

### Типичные ошибки

- **Использовать рекурсивный DFS.** На бамбуке из `10 000` вершин Python упадёт с `RecursionError`.
- **Забыть `if v == parent[u]: continue`.** Без этой проверки цикл `for u in order` станет бесконечным.
- **Инициализировать `sub = [0] * n` вместо `[1] * n`.** Сама вершина всегда входит в своё поддерево.
