:::lead
В задаче из Полена `ro25-2c` нужно одновременно проверять, занята ли вершина путём на **Tree**, и быстро находить **LCA** (наименьшего общего предка). В этой главе ты освоишь **Euler Tour** (`tin`/`tout`), выведешь **Fenwick Tree** (**BIT**) на `8` элементах, напишешь итеративный **Binary Lifting** и **HLD** и научишься жадно выбирать непересекающиеся пути снизу вверх.
:::

## 1. Euler Tour: поддерево как отрезок [tin, tout] {#s1}

Если обойти **Tree** итеративным **DFS**, запоминая время входа `tin[u]` и время выхода `tout[u]` (правая граница **включительно**), то все вершины поддерева `u` окажутся на одном непрерывном отрезке `[tin[u], tout[u]]`!

Проверим на **Tree** из `5` вершин с рёбрами `(0, 1), (0, 2), (1, 3), (1, 4)`:

- Заходим в `0`: `tin[0] = 0`; заходим в `1`: `tin[1] = 1`; заходим в `3`: `tin[3] = 2, tout[3] = 2`; заходим в `4`: `tin[4] = 3, tout[4] = 3`; выходим из `1`: `tout[1] = 3`; заходим в `2`: `tin[2] = 4, tout[2] = 4`; выходим из `0`: `tout[0] = 4`.
- Поддерево вершины `1` лежит ровно на отрезке `[tin[1], tout[1]] = [1, 3]` (вершины `1, 3, 4`).

::figure{id="tr2-euler-tour"}

Запусти код и проверь отрезки `[tin[u], tout[u]]`:

```python
def euler_tour(n: int, edges: list[tuple[int, int]]) -> tuple[list[int], list[int]]:
    adj: list[list[int]] = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    tin = [0] * n
    tout = [0] * n
    parent = [-1] * n
    it = [0] * n
    timer = 0
    st = [0]
    tin[0] = 0
    timer = 1
    while st:
        u = st[-1]
        if it[u] < len(adj[u]):
            v = adj[u][it[u]]
            it[u] += 1
            if v == parent[u]:
                continue
            parent[v] = u
            tin[v] = timer
            timer += 1
            st.append(v)
        else:
            tout[u] = timer - 1
            st.pop()
    return tin, tout


tin, tout = euler_tour(5, [(0, 1), (0, 2), (1, 3), (1, 4)])
print("tin:", tin, "tout:", tout)
```

## 2. Fenwick Tree (BIT) и разностные прибавления на отрезке {#s2}

В **Fenwick Tree** (**BIT**) с 1-индексацией ячейка `bit[i]` хранит сумму блока длиной `i & -i` (младший единичный бит числа `i`), заканчивающегося в позиции `i`.

Проверим на `n = 8`:

- `i = 1 (001)`: `1 & -1 = 1` -> `[1..1]`.
- `i = 2 (010)`: `2 & -2 = 2` -> `[1..2]`.
- `i = 3 (011)`: `3 & -3 = 1` -> `[3..3]`.
- `i = 4 (100)`: `4 & -4 = 4` -> `[1..4]`.
- `i = 6 (110)`: `6 & -6 = 2` -> `[5..6]`.
- `i = 8 (1000)`: `8 & -8 = 8` -> `[1..8]`.

Префиксная сумма `prefix(7)` складывает `bit[7]` (`[7]`) + `bit[6]` (`[5..6]`) + `bit[4]` (`[1..4]`) с шагом `i -= i & -i`. Точечное обновление `add(i, d)` идёт вверх с шагом `i += i & -i`.

А чтобы **прибавлять `d` на всём отрезке `[l, r]`** (например, пометить все вершины поддерева `[tin[w], tout[w]]`!) и **читать значение в точке `x`**, достаточно обычного **BIT** по разностям: `add(l, d)` и `add(r + 1, -d)`, а значение в точке `x` равно `prefix(x)`!

::figure{id="tr2-fenwick-bits"}

Запусти код и проверь прибавления на отрезках `[l, r]`:

```python
class Fenwick:
    def __init__(self, n: int) -> None:
        self.n = n
        self.bit = [0] * (n + 2)

    def add(self, idx: int, delta: int) -> None:
        i = idx
        n = self.n
        bit = self.bit
        while i <= n:
            bit[i] += delta
            i += i & -i

    def prefix(self, idx: int) -> int:
        s = 0
        i = idx
        bit = self.bit
        while i > 0:
            s += bit[i]
            i -= i & -i
        return s

    def range_add(self, l: int, r: int, delta: int) -> None:
        self.add(l, delta)
        self.add(r + 1, -delta)


fw = Fenwick(8)
fw.range_add(2, 5, 1)
fw.range_add(4, 7, 1)
print("vals:", [fw.prefix(i) for i in range(1, 9)])
```

## 3. LCA через Binary Lifting и HLD (мост к ro25-2c) {#s3}

Чтобы быстро находить **LCA** `(u, v)` без рекурсии, есть два удобных способа:

- **Binary Lifting**: для каждой вершины храним `up[k][u]` (предок на расстоянии `2^k`). Сначала выравниваем глубины `u` и `v`, затем прыгаем одновременно сверху вниз по `k`, пока `up[k][u] != up[k][v]`; ответ равен `up[0][u]`. Время: \(O(n \log n)\) подготовка и \(O(\log n)\) на запрос.
- **HLD** (Heavy-Light Decomposition): в каждой вершине выбираем самого тяжёлого ребёнка `heavy[u]` и склеиваем тяжёлые рёбра в цепи с общим началом `head[u]`. Пока `head[u] != head[v]`, поднимаем вершину с более глубоким `head`. Это даёт те же \(O(\log n)\) на запрос и использует всего \(O(n)\) памяти!

В задаче из Полена `ro25-2c` дан список пар `(u, v)`, и нужно выбрать максимум **попарно не пересекающихся по вершинам** путей `P(u, v)`. Группируем каждую пару в корзину её **LCA** `w = lca(u, v)` и проходим `w` снизу вверх (`reversed(order)`). Как только находим пару, у которой `fw.prefix(tin[u] + 1) == 0` и `fw.prefix(tin[v] + 1) == 0`, сразу берём её и помечаем **всё поддерево `w`** через `fw.range_add(tin[w] + 1, tout[w] + 1, 1)`! Почему это жадно оптимально? Любой другой путь, мешающий паре с самым глубоким `w`, обязательно проходит через `w`, а значит оставлять более глубокое поддерево свободным всегда выгоднее или не хуже.

```python
def max_disjoint_paths(
    n: int, edges: list[tuple[int, int]], pairs: list[tuple[int, int]]
) -> int:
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
    heavy = [-1] * n
    for u in reversed(order):
        best_sz = 0
        for v in adj[u]:
            if v == parent[u]:
                continue
            sub[u] += sub[v]
            if sub[v] > best_sz:
                best_sz = sub[v]
                heavy[u] = v
    head = [0] * n
    tin = [0] * n
    tout = [0] * n
    timer = 0
    st: list[tuple[int, int, int]] = [(0, 0, 0)]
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

    def lca(a: int, b: int) -> int:
        while head[a] != head[b]:
            if depth[head[a]] < depth[head[b]]:
                a, b = b, a
            a = parent[head[a]]
        return a if depth[a] < depth[b] else b

    buckets: list[list[tuple[int, int]]] = [[] for _ in range(n)]
    for u, v in pairs:
        buckets[lca(u, v)].append((u, v))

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
    return taken


ans = max_disjoint_paths(5, [(0, 1), (0, 2), (1, 3), (1, 4)], [(3, 4), (3, 2), (1, 0)])
print("disjoint:", ans)
```

:::rule
**Правило поддеревьев и BIT.** Всегда проверяй 1-индексацию **Fenwick Tree**: переводи `tin[u]` (`0..n-1`) в `tin[u] + 1` (`1..n`), а правую границу разностного прибавления ставь на `tout[w] + 2`.
:::

## 4. Что нужно запомнить {#s4}

- Передача `i = 0` в цикл `while i <= n: i += i & -i` зависнет навсегда, потому что `0 & 0 == 0`.
- Для **HLD** достаточно \(O(n)\) памяти, тогда как таблица **Binary Lifting** требует \(O(n \log n)\) памяти.
- В задаче `ro25-2c` после выбора одной пары в корзине `w` сразу делай `break`: вершина `w` уже занята, поэтому вторая пара с тем же `LCA = w` точно пересечётся с первой.

## 5. Как решать задачи этой главы {#s5}

1. В тренажёре **Тренажёр: допиши Fenwick Tree (BIT)** реализуй `add`, `prefix` и `range_sum`.
2. В задаче о расстояниях на **Tree** посчитай `depth[u] + depth[v] - 2 * depth[lca(u, v)]` через **Binary Lifting** или **HLD**.
3. В задаче о максимуме непересекающихся путей объедини **HLD**, **Euler Tour** и разностный **Fenwick Tree**.
4. Переходи к задаче из Полена `ro25-2c`.
