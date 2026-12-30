:::lead
В задаче из Полена `ro25-1d` нужно отвечать на `200 000` запросов о максимальной сумме простого пути длины не более `x` от вершины `v` (веса могут быть отрицательными!). Обычный обход от каждого `v` даёт \(O(n \cdot q)\). В этой главе ты освоишь **Centroid Decomposition** и научишься обрабатывать все пути через центроиды за \(O((n + q) \log n)\).
:::

## 1. Центроид и глубина не больше log2(n) {#s1}

**Центроид** дерева размера `S` это такая вершина `c`, после удаления которой размер **каждой** оставшейся компоненты не превышает `S // 2` (у дерева из `S` вершин центроидов всегда один или два).

Проверим на цепочке из `5` вершин `0 - 1 - 2 - 3 - 4` (`S = 5`, порог `5 // 2 = 2`):

- Удалив `0`: компонента `{1, 2, 3, 4}` размера `4 > 2` (не подходит).
- Удалив `1`: компоненты `{0}` (`1`) и `{2, 3, 4}` (`3 > 2`, не подходит).
- Удалив `2`: компоненты `{0, 1}` (`2`) и `{3, 4}` (`2`), обе `<= 2`! Вершина `2` это единственный центроид.

Если удалить центроид `c` и рекурсивно (или через явную очередь задач!) повторить ту же операцию для каждой оставшейся компоненты, то на каждом уровне размер компоненты уменьшается **минимум вдвое**. Поэтому каждый узел попадает не более чем в \(\lfloor \log_2 n \rfloor + 1\) компонент!

::figure{id="tr3-centroid-split"}

Запусти код и найди центроиды для цепочки `n = 5` и `n = 6`:

```python
def find_centroids(n: int, edges: list[tuple[int, int]]) -> list[int]:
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


print("chain5:", find_centroids(5, [(0, 1), (1, 2), (2, 3), (3, 4)]))
print("chain6:", find_centroids(6, [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5)]))
```

## 2. Подсчёт путей длины k через центроиды {#s2}

Любой простой путь `(a, b)` в **Tree** проходит через **единственный** центроид верхнего уровня, который впервые разделяет вершины `a` и `b` по разным компонентам (или совпадает с одной из них).

Поэтому, обрабатывая компоненту с центроидом `c`, достаточно:

1. Завести словарь или список частот `cnt` (`cnt[0] = 1` для самого центроида `c`).
2. Для **каждого** соседа `nb` (одной ветви от `c`) сначала собрать расстояния `dists` внутри этой ветви.
3. Прибавить `cnt[k - d]` для всех `d` из `dists` (второй конец лежит в **уже обработанной** ветви или в самом `c`).
4. Только **после** подсчёта прибавить все `d` из `dists` в `cnt`.
5. Пометить `removed[c] = 1` и положить соседей `nb` в список задач `stack`!

Вся работа по сумме размеров всех компонент равна \(O(n \log n)\), потому что каждая вершина участвует не более чем в `log2(n) + 1` уровнях.

```python
def count_paths_len_k(n: int, edges: list[tuple[int, int]], k: int) -> int:
    adj: list[list[int]] = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    removed = bytearray(n)
    parent = [-1] * n
    sub = [0] * n
    tasks = [0]
    total = 0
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
        if comp_sz <= k:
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
        cnt: dict[int, int] = {0: 1}
        for nb in adj[c]:
            if removed[nb]:
                continue
            br = [(nb, c, 1)]
            dists: list[int] = []
            while br:
                u, pu, d = br.pop()
                if d <= k:
                    dists.append(d)
                    for v in adj[u]:
                        if v != pu and not removed[v]:
                            br.append((v, u, d + 1))
            for d in dists:
                total += cnt.get(k - d, 0)
            for d in dists:
                cnt[d] = cnt.get(d, 0) + 1
        removed[c] = 1
        for nb in adj[c]:
            if not removed[nb]:
                tasks.append(nb)
    return total


print("pairs_k2:", count_paths_len_k(5, [(0, 1), (0, 2), (1, 3), (1, 4)], 2))
```

## 3. Топ-2 ветви и префиксные максимумы (мост к ro25-1d) {#s3}

В задаче из Полена `ro25-1d` каждый запрос `(v, x)` просит найти максимальную сумму простого пути, **начинающегося** в вершине `v` и содержащего от `1` до `x` вершин (веса могут быть отрицательными!).

Для каждого центроида `c` мы считаем не счётчик `cnt[d]`, а **две лучшие суммы** из **разных** ветвей на глубине `d` (при `d = 0` кладём `(0, -1)` для самого центроида `c`!). Затем превращаем эти пары в **префиксные топ-2** `b1[d], b1_br[d], b2[d]` для всех глубин `<= d`:

- Для запроса `(c, x)` добавляем `val[c] + b1[min(x - 1, max_d)]`.
- Для запроса `(u, x)` внутри ветви `br_id` с глубиной `d` и суммой пути от `u` до `c` без самого `c` (`s_u`): если `x - d - 1 >= 0`, добавляем `s_u + val[c] + (b2[lim] if b1_br[lim] == br_id else b1[lim])`, где `lim = min(x - d - 1, max_d)`.

::figure{id="tr3-top2-branches"}

Запусти код на маленьком **Tree** с отрицательными весами и сверь с прямым обходом:

```python
def centroid_best_queries(
    val: list[int], edges: list[tuple[int, int]], queries: list[tuple[int, int]]
) -> list[int]:
    n = len(val)
    adj: list[list[int]] = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    q_at: list[list[tuple[int, int]]] = [[] for _ in range(n)]
    ans = [val[v] for v, _ in queries]
    for qi, (v, x) in enumerate(queries):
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
            best_v, best_b = neg_inf, -2
            sec_v = neg_inf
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
    return ans


print("best:", centroid_best_queries([2, -1, 5, 3, -4], [(0, 1), (1, 2), (0, 3), (3, 4)], [(2, 3), (4, 5), (0, 1)]))
```

:::rule
**Правило двух лучших ветвей в центроиде.** Когда объединяешь префиксные максимумы `(b1, b1_br, b2)` для глубины `d`, обновляй `b2` только из кандидата с **другим** идентификатором ветви `cb != best_b`.
:::

## 4. Что нужно запомнить {#s4}

- У **Tree** из `n` вершин всегда есть хотя бы один центроид (а если `n` чётное, их может быть два).
- При слиянии префиксных `b1` и `b2` нельзя считать две суммы из одной ветви `bi` двумя разными ветвями.
- В Python строим **Centroid Decomposition** итеративно через список задач `tasks`, чтобы избежать `RecursionError`.

## 5. Как решать задачи этой главы {#s5}

1. В тренажёре **Тренажёр: найди центроиды Tree** верни отсортированный список всех центроидов.
2. В задаче о числе пар на расстоянии `k` реализуй итеративный **Centroid Decomposition**.
3. В задаче о запросах максимальной суммы пути с ограничением `x` примени префиксные топ-2 ветвей.
4. Переходи к задаче из Полена `ro25-1d`.
