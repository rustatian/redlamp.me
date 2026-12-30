### Разбор примера 1

- `(2, 3)`: путь `2(5) -> 1(-1) -> 0(2)` (`3` вершины) даёт `6`.
- `(4, 5)`: путь `4(-4) -> 3(3) -> 0(2) -> 1(-1) -> 2(5)` (`5` вершин) даёт `5`.
- `(0, 1)`: только вершина `0` даёт `2`.

::figure{id="ed-tr3-centq"}

### Решение. Offline Centroid Decomposition + префиксные топ-2 ветви

1. Ставим `ans[qi] = val[v]` и складываем запросы в `q_at[v]`.
2. Для каждого центроида `c` обходим его ветви `bi`, записывая `(u, d, s_u)` (`s_u` не включает `val[c]`) и обновляя топ-2 пары `(b1[d], b1_br[d], b2[d])` (с `(0, -1)` в `d = 0`).
3. Объединяем соседние глубины в префиксные топ-2 (различая ветви по `bi`).
4. Отвечаем на запросы в `c` (`val[c] + b1[min(x - 1, max_d)]`) и в ветвях `bi` (`s_u + val[c] + (b2 if b1_br == bi else b1)` при `x - d - 1 >= 0`).

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    q = int(data[1])
    val = [int(x) for x in data[2 : n + 2]]
    pos = n + 2
    adj: list[list[int]] = [[] for _ in range(n)]
    for _ in range(n - 1):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        adj[v].append(u)
    q_at: list[list[tuple[int, int]]] = [[] for _ in range(n)]
    ans = [0] * q
    for qi in range(q):
        v = int(data[pos])
        x = int(data[pos + 1])
        pos += 2
        ans[qi] = val[v]
        q_at[v].append((x, qi))

    neg_inf = -(10**18)
    removed = bytearray(n)
    parent = [-1] * n
    sub = [0] * n
    tasks = [0]
    while tasks:
        start = tasks.pop()
        order = [start]
        parent[start] = -1
        for u in order:
            sub[u] = 1
            for v in adj[u]:
                if v != parent[u] and not removed[v]:
                    parent[v] = u
                    order.append(v)
        comp_sz = len(order)
        if comp_sz <= 1:
            continue
        half = comp_sz // 2
        c = start
        for u in reversed(order):
            p = parent[u]
            if p != -1:
                sub[p] += sub[u]
            mx = comp_sz - sub[u]
            for v in adj[u]:
                if v != p and not removed[v] and sub[v] > mx:
                    mx = sub[v]
            if mx <= half:
                c = u

        b1 = [0]
        b1_br = [-1]
        b2 = [neg_inf]
        branches: list[list[tuple[int, int, int]]] = []
        for nb in adj[c]:
            if removed[nb]:
                continue
            bi = len(branches)
            nodes: list[tuple[int, int, int]] = []
            st = [(nb, c, 1, val[nb])]
            while st:
                u, pu, d, s_u = st.pop()
                nodes.append((u, d, s_u))
                while len(b1) <= d:
                    b1.append(neg_inf)
                    b1_br.append(-2)
                    b2.append(neg_inf)
                if s_u > b1[d]:
                    if b1_br[d] != bi:
                        b2[d] = b1[d]
                    b1[d] = s_u
                    b1_br[d] = bi
                elif b1_br[d] != bi and s_u > b2[d]:
                    b2[d] = s_u
                for v in adj[u]:
                    if v != pu and not removed[v]:
                        st.append((v, u, d + 1, s_u + val[v]))
            branches.append(nodes)

        max_d = len(b1) - 1
        for d in range(1, max_d + 1):
            cands = [(b1[d - 1], b1_br[d - 1]), (b2[d - 1], -3), (b1[d], b1_br[d]), (b2[d], -4)]
            best_v, best_b, sec_v = neg_inf, -2, neg_inf
            for cv, cb in cands:
                if cv > best_v:
                    if cb != best_b:
                        sec_v = best_v
                    best_v, best_b = cv, cb
                elif cb != best_b and cv > sec_v:
                    sec_v = cv
            b1[d], b1_br[d], b2[d] = best_v, best_b, sec_v

        for x, qi in q_at[c]:
            lim = x - 1 if x - 1 < max_d else max_d
            cand = val[c] + b1[lim]
            if cand > ans[qi]:
                ans[qi] = cand
        for bi, nodes in enumerate(branches):
            for u, d, s_u in nodes:
                for x, qi in q_at[u]:
                    rem = x - d - 1
                    if rem < 0:
                        continue
                    lim = rem if rem < max_d else max_d
                    other = b2[lim] if b1_br[lim] == bi else b1[lim]
                    if other > neg_inf:
                        cand = s_u + val[c] + other
                        if cand > ans[qi]:
                            ans[qi] = cand

        removed[c] = 1
        for nb in adj[c]:
            if not removed[nb]:
                tasks.append(nb)
    sys.stdout.write("\n".join(str(x) for x in ans) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O((n + q) log n). **Дополнительная память:** O(n + q).

### Типичные ошибки

- **Дважды учитывать `val[c]` в `s_u + val[c] + other`.** В `s_u` храни сумму ветви **без** центроида `c`.
- **Забыть `rem = x - d - 1` и написать `x - d`.** Путь от `u` до `c` уже занимает `d + 1` вершину.
- **Брать `b1[lim]` даже при `b1_br[lim] == bi`.** Тогда путь развернётся назад в свою же ветвь.
