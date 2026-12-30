### Разбор примера 1

Три компоненты: `{0, 1, 2}` (размер `3`), `{3, 4}` (размер `2`) и `{5}` (размер `1`). Ответ: `[3, 3]`.

::figure{id="ed-topka-iter-comp"}

### Решение. Итеративный DFS на списке

1. Строим списки смежности `adj` и `visited = bytearray(n)`.
2. Для каждой непосещённой вершины `start` запускаем **DFS** с `st = [start]` и `visited[start] = 1`.
3. Накапливаем `comps += 1` и обновляем `max_size`.

```python no-run
class Solution:
    def componentStats(self, n: int, edges: list[list[int]]) -> list[int]:
        adj: list[list[int]] = [[] for _ in range(n)]
        for u, v in edges:
            adj[u].append(v)
            adj[v].append(u)
        visited = bytearray(n)
        comps = 0
        max_size = 0
        for start in range(n):
            if visited[start]:
                continue
            comps += 1
            visited[start] = 1
            st = [start]
            sz = 0
            while st:
                u = st.pop()
                sz += 1
                for v in adj[u]:
                    if not visited[v]:
                        visited[v] = 1
                        st.append(v)
            if sz > max_size:
                max_size = sz
        return [comps, max_size]
```

**Время:** O(n + m). **Дополнительная память:** O(n + m) на `adj`, `visited` и `Stack`.

### Типичные ошибки

- **Писать рекурсивный DFS.** На цепочке из `10 000` вершин Python упадёт с `RecursionError`.
- **Забыть изолированные вершины.** Цикл `for start in range(n)` должен обрабатывать и вершины без рёбер.
- **Ставить `visited[v] = 1` после `st.pop()`.** В плотном **Graph** вершина окажется в `st` многократно.
