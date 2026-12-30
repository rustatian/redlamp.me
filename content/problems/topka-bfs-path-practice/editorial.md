### Разбор примера 1

Слои **BFS** от `s = 0`: слой `0` (`0`), слой `1` (`1, 2`), слой `2` (`3`), слой `3` (`4`). Расстояние до `t = 4` равно `3`.

::figure{id="ed-topka-bfs"}

### Решение. BFS на Deque

1. Если `s == t`, возвращаем `0`.
2. Строим списки смежности `adj`.
3. Кладём `s` в `deque`, ставим `dist[s] = 0` и расширяем непосещённых соседей `dist[v] == -1`.

```python no-run
from collections import deque


class Solution:
    def shortestPathEdges(self, n: int, edges: list[list[int]], s: int, t: int) -> int:
        if s == t:
            return 0
        adj: list[list[int]] = [[] for _ in range(n)]
        for u, v in edges:
            adj[u].append(v)
            adj[v].append(u)
        dist = [-1] * n
        dist[s] = 0
        q = deque([s])
        while q:
            u = q.popleft()
            for v in adj[u]:
                if dist[v] == -1:
                    if v == t:
                        return dist[u] + 1
                    dist[v] = dist[u] + 1
                    q.append(v)
        return -1
```

**Время:** O(n + m). **Дополнительная память:** O(n + m) на списки смежности, `dist` и **Deque**.

### Типичные ошибки

- **Помечать `dist[v]` только после `q.popleft()`.** Одна вершина попадёт в очередь много раз.
- **Использовать `list.pop(0)` вместо `deque.popleft()`.** Сдвиг списка даёт `O(n^2)`.
- **Забыть случай `s == t`.** Без раннего `return 0` ответ может ошибочно стать `-1`.
