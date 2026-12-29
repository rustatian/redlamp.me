Разберём пример 1 на небольшом дереве из \(n = 8\) вершин с ценностями `[8, -7, 5, 1, 1, -5, 3, 6]`.

Посмотри на правила движения паразитов. В первый день они обязательно съедают стартовую теплицу `v`. Затем на каждом шаге они либо переходят в ещё не посещённую соседнюю теплицу, либо остаются на месте (или возвращаются в уже съеденную теплицу) и сразу погибают на следующее утро. Повторно посетить вершину без гибели нельзя, а остановиться можно в любой день с `1`-го по `x`-й.

:::rule
**Правило.** Максимальный ущерб в запросе \((v, x)\) равен максимальной сумме весов вершин на простом пути в Tree, который начинается в \(v\) и содержит от \(1\) до \(x\) вершин включительно.
:::

Проверим на примере 1:

- Для `(1, 3)` путь `1 -> 3` содержит `2 <= 3` вершины и даёт `8 + 5 = 13`.
- Для `(6, 2)` единственный сосед вершины `6` имеет ценность `-7`, поэтому лучше остановиться сразу в день `1` и получить `-5`.
- Для `(8, 4)` путь `8 -> 7 -> 4 -> 5` из `4` вершин даёт `6 + 3 + 1 + 1 = 11`.

### От простых подзадач к разделению дерева

В подзадаче `n, q <= 2000` каждый запрос `(v, x)` можно обработать отдельным DFS от `v` на глубину не больше `x - 1` за O(n) на запрос. В подзадаче с бамбуком (цепью) задача сводится к максимуму Prefix Sum в окне длины `x` слева и справа от `v`.

В общем Tree при \(n, q \le 2 \cdot 10^5\) простой путь от \(v\) может идти в любую сторону, а число путей квадратично. Применим Divide and Conquer на Tree (центроидную декомпозицию).

### Решение 1. Итеративная центроидная декомпозиция и два лучших максимума по глубине

В каждой связной компоненте размера \(S\) существует вершина \(c\) (центроид), удаление которой разбивает компоненту на поддеревья размера не больше \(\lfloor S / 2 \rfloor\). Любой простой путь в текущей компоненте либо целиком лежит внутри одной из веток после удаления \(c\), либо проходит через \(c\) (включая пути, которые начинаются или заканчиваются в \(c\)).

Сначала инициализируем ответы всех запросов значением `cost[v]` (путь длины `1`). При обработке компоненты с центроидом `c`:

1. Обходим каждую ветку `b` от соседа `c` итеративным DFS, записывая для каждой вершины `u` её расстояние в рёбрах `d` от `c` и сумму весов `s_u` на пути от `c` до `u` без самой вершины `c`.
2. Для каждой глубины `d = 0..max_depth` находим две лучшие суммы `top1[d]` и `top2[d]` из **разных** веток (для глубины `0` записываем `(0, ветка c)`, что соответствует остановке в самом центроиде `c`).
3. Одним проходом по `d = 0..max_depth` превращаем пары `(top1[d], top2[d])` в префиксные максимумы `(b1[d], b2[d])` из двух разных веток на глубинах не больше `d`.
4. Для запроса `(c, x)` в самом центроиде обновляем ответ значением `cost[c] + b1_val[min(x - 1, max_depth)]`.
5. Для запроса `(u, x)` в ветке `b` на глубине `d` путь через `c` в другую ветку имеет длину `d + 1 + d_w <= x`, значит допустимая глубина второго конца равна `lim = min(x - d - 1, max_depth)`. Если `lim >= 0`, берём `b2_val[lim]` при совпадении ветки `b1_br[lim] == b` и `b1_val[lim]` иначе, обновляя ответ суммой `s_u + cost[c] + other`.

После этого помечаем `c` удалённой и кладём корни всех веток в Stack компонент. Поскольку размер компоненты на каждом уровне уменьшается минимум вдвое, каждая вершина и каждый запрос обрабатываются не более \(\lceil \log_2 n \rceil + 1\) раз. Все обходы написаны итеративно, поэтому на длинной цепи (подзадача 5) нет переполнения Stack вызовов Python.

::figure{id="centroid-prefix"}

```python no-run
import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n = data[0]
    cost = data[1 : 1 + n]
    idx = 1 + n

    adj: list[list[int]] = [[] for _ in range(n + 1)]
    for _ in range(n - 1):
        u = data[idx]
        v = data[idx + 1]
        idx += 2
        adj[u].append(v)
        adj[v].append(u)

    q_cnt = data[idx]
    idx += 1
    ans = [0] * q_cnt
    q_at: list[list[tuple[int, int]]] = [[] for _ in range(n + 1)]
    for qi in range(q_cnt):
        v = data[idx]
        x = data[idx + 1]
        idx += 2
        ans[qi] = cost[v - 1]
        q_at[v].append((x, qi))

    removed = [False] * (n + 1)
    parent = [0] * (n + 1)
    sub = [0] * (n + 1)
    neg_inf = -(10**18)

    comp_stack = [1]
    while comp_stack:
        root = comp_stack.pop()
        if removed[root]:
            continue

        order = [root]
        parent[root] = 0
        pos = 0
        while pos < len(order):
            u = order[pos]
            pos += 1
            pu = parent[u]
            for nb in adj[u]:
                if nb != pu and not removed[nb]:
                    parent[nb] = u
                    order.append(nb)

        comp_size = len(order)
        if comp_size == 1:
            removed[root] = True
            continue

        for u in order:
            sub[u] = 1
        for i in range(comp_size - 1, 0, -1):
            u = order[i]
            sub[parent[u]] += sub[u]

        half = comp_size >> 1
        centroid = root
        for u in order:
            if comp_size - sub[u] > half:
                continue
            ok = True
            pu = parent[u]
            for nb in adj[u]:
                if nb != pu and not removed[nb] and sub[nb] > half:
                    ok = False
                    break
            if ok:
                centroid = u
                break

        c_cost = cost[centroid - 1]
        branches: list[list[tuple[int, int, int]]] = []
        branch_roots: list[int] = []
        max_depth = 0

        for nb in adj[centroid]:
            if removed[nb]:
                continue
            branch_roots.append(nb)
            nodes: list[tuple[int, int, int]] = []
            st = [(nb, centroid, 1, cost[nb - 1])]
            while st:
                u, pu, d, s_u = st.pop()
                nodes.append((u, d, s_u))
                if d > max_depth:
                    max_depth = d
                for nxt in adj[u]:
                    if nxt != pu and not removed[nxt]:
                        st.append((nxt, u, d + 1, s_u + cost[nxt - 1]))
            branches.append(nodes)

        top1_val = [neg_inf] * (max_depth + 1)
        top1_br = [-2] * (max_depth + 1)
        top2_val = [neg_inf] * (max_depth + 1)
        top2_br = [-2] * (max_depth + 1)
        top1_val[0] = 0
        top1_br[0] = -1

        for b_idx, nodes in enumerate(branches):
            for _, d, s_u in nodes:
                if s_u > top1_val[d]:
                    if top1_br[d] != b_idx:
                        top2_val[d] = top1_val[d]
                        top2_br[d] = top1_br[d]
                        top1_br[d] = b_idx
                    top1_val[d] = s_u
                elif top1_br[d] != b_idx and s_u > top2_val[d]:
                    top2_val[d] = s_u
                    top2_br[d] = b_idx

        b1_val = [neg_inf] * (max_depth + 1)
        b1_br = [-2] * (max_depth + 1)
        b2_val = [neg_inf] * (max_depth + 1)
        b2_br = [-2] * (max_depth + 1)
        cur1_v, cur1_b = 0, -1
        cur2_v, cur2_b = neg_inf, -2
        b1_val[0], b1_br[0] = cur1_v, cur1_b
        b2_val[0], b2_br[0] = cur2_v, cur2_b

        for d in range(1, max_depth + 1):
            for tv, tb in ((top1_val[d], top1_br[d]), (top2_val[d], top2_br[d])):
                if tb == -2:
                    continue
                if tb == cur1_b:
                    if tv > cur1_v:
                        cur1_v = tv
                elif tv > cur1_v:
                    cur2_v, cur2_b = cur1_v, cur1_b
                    cur1_v, cur1_b = tv, tb
                elif tb == cur2_b:
                    if tv > cur2_v:
                        cur2_v = tv
                elif tv > cur2_v:
                    cur2_v, cur2_b = tv, tb
            b1_val[d], b1_br[d] = cur1_v, cur1_b
            b2_val[d], b2_br[d] = cur2_v, cur2_b

        for x, qi in q_at[centroid]:
            lim = x - 1
            if lim > max_depth:
                lim = max_depth
            cand = c_cost + b1_val[lim]
            if cand > ans[qi]:
                ans[qi] = cand

        for b_idx, nodes in enumerate(branches):
            for u, d, s_u in nodes:
                qu = q_at[u]
                if not qu:
                    continue
                base = s_u + c_cost
                for x, qi in qu:
                    lim = x - d - 1
                    if lim < 0:
                        continue
                    if lim > max_depth:
                        lim = max_depth
                    other = b2_val[lim] if b1_br[lim] == b_idx else b1_val[lim]
                    cand = base + other
                    if cand > ans[qi]:
                        ans[qi] = cand

        removed[centroid] = True
        for nb in branch_roots:
            comp_stack.append(nb)

    sys.stdout.write("\n".join(str(x) for x in ans) + "\n")


solve()
```

**Время:** O((n + q) log n) в худшем случае: при центроидной декомпозиции каждая вершина и каждый запрос попадают не более чем в O(log n) уровней, а обход компоненты и подсчёт двух лучших префиксных максимумов по глубинам занимают линейное время от её размера. **Дополнительная память:** O(n + q) на хранение Tree, списков запросов в вершинах и временных Array текущей компоненты.

### Типичные ошибки

- **Инициализировать ответ нулём.** В первый день паразиты всегда уничтожают теплицу `v`, поэтому при отрицательных ценностях ответ может быть отрицательным (например, `-5` для запроса `(6, 2)` в примере 1).
- **Разрешать двум половинам пути лежать в одной ветке центроида.** Такой маршрут повторно прошёл бы по одному ребру, что запрещено. Хранение двух лучших веток `b1` и `b2` исключает совпадение веток за O(1).
- **Использовать рекурсивный DFS в Python.** На дереве в виде цепи длиной \(2 \cdot 10^5\) рекурсия переполнит Stack вызовов; итеративный обход полностью снимает это ограничение.
