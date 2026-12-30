### Разбор примера 1

`depth = [0, 1, 1, 2, 2]`:

- `(3, 4)`: `LCA = 1`, `2 + 2 - 2 * 1 = 2`.
- `(3, 2)`: `LCA = 0`, `2 + 1 - 0 = 3`.
- `(0, 4)`: `LCA = 0`, `0 + 2 - 0 = 2`.

::figure{id="ed-tr2-lca"}

### Решение. Итеративный HLD и расстояние через глубины

1. Считаем `parent`, `depth` и `order` через **BFS** от `0`.
2. В `reversed(order)` находим `sub[u]` и самого тяжёлого ребёнка `heavy[u]`.
3. Раздаём головы цепей `head[u]` итеративным обходом со **Stack** и отвечаем на запросы: `depth[u] + depth[v] - 2 * depth[lca(u, v)]`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    q = int(data[1])
    adj: list[list[int]] = [[] for _ in range(n)]
    pos = 2
    for _ in range(n - 1):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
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
    heavy = [-1] * n
    for u in reversed(order):
        best = 0
        for v in adj[u]:
            if v == parent[u]:
                continue
            sub[u] += sub[v]
            if sub[v] > best:
                best = sub[v]
                heavy[u] = v

    head = [0] * n
    st = [(0, 0)]
    while st:
        u, h = st.pop()
        head[u] = h
        hv = heavy[u]
        for v in adj[u]:
            if v != parent[u] and v != hv:
                st.append((v, v))
        if hv != -1:
            st.append((hv, h))

    out: list[str] = []
    for _ in range(q):
        a = int(data[pos])
        b = int(data[pos + 1])
        pos += 2
        ua, ub = a, b
        while head[ua] != head[ub]:
            if depth[head[ua]] < depth[head[ub]]:
                ua, ub = ub, ua
            ua = parent[head[ua]]
        w = ua if depth[ua] < depth[ub] else ub
        out.append(str(depth[a] + depth[b] - 2 * depth[w]))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n + q log n). **Дополнительная память:** O(n).

### Типичные ошибки

- **Вычитать `depth[w]` один раз вместо `2 * depth[w]`.** Общая часть от корня до `w` входит в обе глубины.
- **Сравнивать `depth[ua] < depth[ub]` вместо `depth[head[ua]] < depth[head[ub]]` в HLD.** Поднимать нужно вершину с более глубокой головой цепи!
- **Делать `a = parent[a]` вместо `a = parent[head[a]]`.** Тогда прыжок по цепи станет линейным `O(n)`.
