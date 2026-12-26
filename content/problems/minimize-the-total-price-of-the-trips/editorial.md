### Сначала отделим маршруты от выбора скидок

Наивный перебор всех допустимых независимых наборов вершин требует до O(2ⁿ) шагов: уже для \(n = 50\) это слишком много. Заметим, что между любыми двумя вершинами в Tree существует **единственный** простой путь, и выбор скидок не меняет сами маршруты.

Значит, достаточно один раз посчитать, сколько маршрутов проходит через каждую вершину `cnt[v]`. Тогда полный вклад вершины `v` во все маршруты равен `cnt[v] * price[v]`, а вклад со скидкой вдвое равен `cnt[v] * (price[v] // 2)`. Поскольку \(n \le 50\) и число маршрутов \(m \le 100\), для каждого маршрута `[a, b]` легко найти путь через обычный BFS от `a`.

### Два состояния на поддереве: full и half

Теперь нужно выбрать несоседние вершины для скидки, чтобы суммарная стоимость была минимальной. Это классический DP на Tree в порядке `reversed(order)`:

- `full[v]` - наименьшая стоимость поддерева `v`, если цену вершины `v` оставили полной: каждый ребёнок `c` может быть как полным, так и со скидкой - прибавляем `min(full[c], half[c])`.
- `half[v]` - наименьшая стоимость поддерева `v`, если цену `v` уменьшили вдвое: детей уменьшать нельзя - прибавляем `full[c]`.

::figure{id="ed-trips-dp"}

```python no-run
from collections import deque


class Solution:
    def minimumTotalPrice(
        self,
        n: int,
        edges: list[list[int]],
        price: list[int],
        trips: list[list[int]],
    ) -> int:
        adj = [[] for _ in range(n)]
        for u, v in edges:
            adj[u].append(v)
            adj[v].append(u)

        cnt = [0] * n
        for start, end in trips:
            par = [-1] * n
            seen = [False] * n
            seen[start] = True
            q = deque([start])
            while q:
                u = q.popleft()
                if u == end:
                    break
                for nxt in adj[u]:
                    if not seen[nxt]:
                        seen[nxt] = True
                        par[nxt] = u
                        q.append(nxt)
            cur = end
            while cur != -1:
                cnt[cur] += 1
                cur = par[cur]

        parent = [-1] * n
        order = [0]
        for u in order:
            for nxt in adj[u]:
                if nxt != parent[u]:
                    parent[nxt] = u
                    order.append(nxt)

        full = [cnt[i] * price[i] for i in range(n)]
        half = [cnt[i] * (price[i] // 2) for i in range(n)]
        for v in reversed(order):
            p = parent[v]
            if p != -1:
                full[p] += min(full[v], half[v])
                half[p] += full[v]
        return min(full[0], half[0])
```

**Время:** O(m · n) на \(m\) обходов BFS по \(n\) вершинам плюс O(n) на один проход DP. **Дополнительная память:** O(n) для списков смежности, BFS и таблиц `full` и `half`.
