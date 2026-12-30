### Разбор примера 1

- `(3, 4)` имеет `LCA = 1` (самый глубокий). Берём его и помечаем всё поддерево `1` (`{1, 3, 4}`).
- `(3, 2)` и `(1, 0)` имеют `LCA = 0`, но их вершины `3` и `1` уже заняты.

Ответ: `1`.

::figure{id="ed-tr2-disj"}

### Решение. HLD + Euler Tour + разностный BIT

1. Строим `parent`, `depth`, `order`, `sub`, `heavy`.
2. В итеративном обходе по heavy-цепям считаем `head`, `tin`, `tout`.
3. Кладём каждую пару `(u, v)` в корзину `buckets[lca(u, v)]`.
4. Идём по `reversed(order)`: при первой свободной паре (`pref(tin[u]+1) == 0` и `pref(tin[v]+1) == 0`) прибавляем `+1` на `[tin[w]+1, tout[w]+1]`, увеличиваем ответ и делаем `break`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    m = int(data[1])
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
    tin = [0] * n
    tout = [0] * n
    timer = 0
    st = [(0, 0, 0)]
    while st:
        u, h, state = st.pop()
        if state == 1:
            tout[u] = timer - 1
            continue
        head[u] = h
        tin[u] = timer
        timer += 1
        st.append((u, h, 1))
        hv = heavy[u]
        for v in adj[u]:
            if v != parent[u] and v != hv:
                st.append((v, v, 0))
        if hv != -1:
            st.append((hv, h, 0))

    buckets: list[list[tuple[int, int]]] = [[] for _ in range(n)]
    for _ in range(m):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
        ua, ub = u, v
        while head[ua] != head[ub]:
            if depth[head[ua]] < depth[head[ub]]:
                ua, ub = ub, ua
            ua = parent[head[ua]]
        w = ua if depth[ua] < depth[ub] else ub
        buckets[w].append((u, v))

    bit = [0] * (n + 2)

    def add(i: int, d: int) -> None:
        while i <= n:
            bit[i] += d
            i += i & -i

    def pref(i: int) -> int:
        s = 0
        while i > 0:
            s += bit[i]
            i -= i & -i
        return s

    taken = 0
    for w in reversed(order):
        for u, v in buckets[w]:
            if pref(tin[u] + 1) == 0 and pref(tin[v] + 1) == 0:
                taken += 1
                add(tin[w] + 1, 1)
                add(tout[w] + 2, -1)
                break
    sys.stdout.write(f"{taken}\n")


if __name__ == "__main__":
    main()
```

**Время:** O((n + m) log n). **Дополнительная память:** O(n + m).

### Типичные ошибки

- **Помечать только `u` и `v`, а не всё поддерево `w`.** Поздний путь с более высоким `LCA` может пройти прямо через `w`!
- **Забыть `break` после принятия пары в корзине `w`.** Две пары с общим `LCA = w` всегда пересекаются в `w`.
- **Перепутать 0-индексацию `tin[u]` с 1-индексацией BIT.** Нужен сдвиг `+1` при чтении и `tout[w] + 2` при вычитании `-1`.
