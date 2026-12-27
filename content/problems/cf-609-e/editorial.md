### Разбор примера 1

В примере 1 заданы \(n = 5\) вершин и \(m = 7\) рёбер: `(1,2):3`, `(1,3):1`, `(1,4):5`, `(2,3):2`, `(2,5):3`, `(3,4):2`, `(4,5):4`.

Сначала построим обычное Minimum Spanning Tree (**MST**) алгоритмом **Kruskal** с **Union Find**. После Sorting по весу алгоритм берёт рёбра `(1,3):1`, `(2,3):2`, `(3,4):2`, `(2,5):3`. Их суммарный вес равен `8`.

- Если ребро уже попало в MST (например, `(1,3):1`), то Minimum Spanning Tree с этим ребром - это само MST, ответ `8`.
- Если ребро не попало в MST (например, `(1,4):5`), то его добавление к MST создаёт ровно один цикл: `1 - 3 - 4 - 1`. Чтобы снова получить Tree и сохранить `(1,4):5`, надо удалить одно из старых рёбер цикла: либо `(1,3):1`, либо `(3,4):2`. Выгодно убрать самое тяжёлое (`2`): получаем вес \(8 - 2 + 5 = 11\).

### Почему замена на максимум всегда оптимальна

Представим, что мы запускаем Kruskal с самого начала, но насильно берём ребро \(e = (u, v, w)\) первым, до всех остальных рёбер. Затем Kruskal идёт по обычному порядку весов и принимает ровно те же рёбра MST, пока впервые не встретит ребро, которое в обычном MST соединяло Connected Components вершин `u` и `v`.

В обычном MST путь между `u` и `v` состоит только из рёбер MST, и последнее добавленное среди них ребро как раз имеет наибольший вес на этом пути, обозначим его \(M(u, v)\). В новом запуске именно это ребро теперь образует цикл и пропускается, а все остальные рёбра MST снова принимаются. Поэтому вес Minimum Spanning Tree, содержащего \(e\), строго равен:

\[\text{ans}(e) = W_{\text{MST}} - M(u, v) + w.\]

Для рёбер самого MST выполняется \(M(u, v) = w\), так что формула даёт \(W_{\text{MST}}\).

::figure{id="ed-cf609e-mst"}

### Медленные подходы и переход к Binary Lifting

Запускать Kruskal заново для каждого из \(m\) рёбер стоит O(m<sup>2</sup> log m), что слишком медленно при \(m = 2 \cdot 10^5\). Искать максимум \(M(u, v)\) простым обходом пути по построенному MST стоит O(n · m), так как Tree может выродиться в бамбук (длинную цепочку).

Чтобы отвечать на каждый запрос за O(log n), используем **Binary Lifting**:

1. Запускаем итеративный **DFS** от корня `1` (без рекурсии, чтобы не получить `RecursionError` на длинной цепочке) и запоминаем `depth[v]`, родителя `up[0][v]` и вес ребра до родителя `mx[0][v]`.
2. Для степеней \(k = 1, \dots, \text{log} - 1\) заполняем таблицы прыжков на \(2^k\) шагов вверх: `up[k][v] = up[k - 1][mid]` и `mx[k][v] = max(mx[k - 1][v], mx[k - 1][mid])`, где `mid = up[k - 1][v]`.
3. Для запроса `max_on_path(u, v)` сначала выравниваем глубины `u` и `v`, обновляя максимум. Если `u != v`, прыгаем обеими вершинами вверх с шагами \(2^k\) от большего \(k\) к меньшему, пока их родители не совпадут, а в конце учитываем ещё по одному ребру вверх до общего предка.

Функция `find` в Union Find тоже написана итеративно со сжатием пути.

```python no-run
import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    if not data:
        return
    n, m = data[0], data[1]
    edges = []
    pos = 2
    for idx in range(m):
        u, v, w = data[pos], data[pos + 1], data[pos + 2]
        pos += 3
        edges.append((w, u, v, idx))

    if m == 0:
        return

    parent_dsu = list(range(n + 1))
    size_dsu = [1] * (n + 1)

    def find(x: int) -> int:
        root = x
        while parent_dsu[root] != root:
            root = parent_dsu[root]
        while parent_dsu[x] != root:
            nxt = parent_dsu[x]
            parent_dsu[x] = root
            x = nxt
        return root

    edges_sorted = sorted(edges)
    adj: list[list[tuple[int, int]]] = [[] for _ in range(n + 1)]
    in_mst = [False] * m
    mst_weight = 0
    used = 0

    for w, u, v, idx in edges_sorted:
        ru = find(u)
        rv = find(v)
        if ru != rv:
            if size_dsu[ru] < size_dsu[rv]:
                ru, rv = rv, ru
            parent_dsu[rv] = ru
            size_dsu[ru] += size_dsu[rv]
            mst_weight += w
            in_mst[idx] = True
            adj[u].append((v, w))
            adj[v].append((u, w))
            used += 1
            if used == n - 1:
                break

    log = max(1, (n - 1).bit_length())
    up = [[0] * (n + 1) for _ in range(log)]
    mx = [[0] * (n + 1) for _ in range(log)]
    depth = [0] * (n + 1)

    # Iterative traversal avoids RecursionError on deep trees.
    stack = [1]
    visited = [False] * (n + 1)
    visited[1] = True
    up0 = up[0]
    mx0 = mx[0]
    while stack:
        u = stack.pop()
        du = depth[u] + 1
        for v, w in adj[u]:
            if not visited[v]:
                visited[v] = True
                depth[v] = du
                up0[v] = u
                mx0[v] = w
                stack.append(v)

    for k in range(1, log):
        up_prev, up_cur = up[k - 1], up[k]
        mx_prev, mx_cur = mx[k - 1], mx[k]
        for v in range(1, n + 1):
            mid = up_prev[v]
            up_cur[v] = up_prev[mid]
            a_w = mx_prev[v]
            b_w = mx_prev[mid]
            mx_cur[v] = a_w if a_w >= b_w else b_w

    def max_on_path(u: int, v: int) -> int:
        res = 0
        if depth[u] < depth[v]:
            u, v = v, u
        diff = depth[u] - depth[v]
        bit = 0
        while diff:
            if diff & 1:
                w = mx[bit][u]
                if w > res:
                    res = w
                u = up[bit][u]
            diff >>= 1
            bit += 1
        if u == v:
            return res
        for k in range(log - 1, -1, -1):
            if up[k][u] != up[k][v]:
                w1 = mx[k][u]
                w2 = mx[k][v]
                if w1 > res:
                    res = w1
                if w2 > res:
                    res = w2
                u = up[k][u]
                v = up[k][v]
        w1 = mx[0][u]
        w2 = mx[0][v]
        if w1 > res:
            res = w1
        if w2 > res:
            res = w2
        return res

    ans = [0] * m
    for w, u, v, idx in edges:
        if in_mst[idx]:
            ans[idx] = mst_weight
        else:
            ans[idx] = mst_weight - max_on_path(u, v) + w

    sys.stdout.write("\n".join(map(str, ans)) + "\n")


solve()
```

**Время:** O(m log m + (n + m) log n) - Sorting рёбер, Kruskal с Union Find, построение таблиц Binary Lifting и запросы для не-MST рёбер. **Дополнительная память:** O(m + n log n) для списка рёбер, смежности MST и таблиц `up`, `mx`.

### Типичные ошибки

- **Терять исходный порядок рёбер после Sorting по весу.** Ответ нужно вывести для рёбер в порядке их появления во входе, а алгоритм Kruskal упорядочивает рёбра по `w`: без сохранения исходного индекса `idx` в примере 1 первым напечатается ответ для ребра `(1, 3, 1)` (`8`) вместо `(1, 2, 3)` (`9`).
- **В `max_on_path(u, v)` забывать последние два ребра `mx[0][u]` и `mx[0][v]` (или пропускать ранний выход при `u == v`).** После цикла Binary Lifting вершины `u` и `v` стоят прямо под общим предком, поэтому без финального учёта `mx[0][u]` и `mx[0][v]` максимум на пути потеряет два верхних ребра; а без проверки `if u == v: return res` при одном предке к ответу случайно примешается лишнее ребро выше него.
- **Использовать рекурсивный DFS на глубоком дереве или вычитать минимум на пути вместо максимума.** На дереве-цепочке длины `2 * 10^5` рекурсивный DFS в Python упадёт с `RecursionError` (нужен итеративный обход через `Stack`), а удаление самого лёгкого ребра цикла вместо самого тяжёлого на примере 1 для `(1, 4, 5)` даст `8 - 1 + 5 = 12` вместо `11`.
