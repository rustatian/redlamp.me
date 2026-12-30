:::lead
В Python глубокая рекурсия в **DFS** падает с `RecursionError` уже на цепочке из `1000` вершин, а явный список всех рёбер на больших тестах (`ro23-1c`) может содержать \(O(n^2)\) пар. В этой главе ты научишься писать **BFS** с восстановлением пути, итеративный **DFS** на явном **Stack** и неявный **Graph** через корзины.
:::

## 1. BFS и восстановление пути через parent {#s1}

Когда все рёбра имеют одинаковый вес `1`, **BFS** на **Deque** (`collections.deque`) впервые достигает каждую вершину `v` ровно по кратчайшему пути. Чтобы не только знать расстояние `dist[v]`, но и восстановить сам маршрут `s -> t`, запоминаем предка `parent[v] = u` в момент **добавления** `v` в очередь (и сразу помечаем `dist[v]`, а не при доставании из очереди!).

Проследим на маленьком **Graph** с `5` вершинами (`0..4`) и рёбрами `(0, 1), (0, 2), (1, 3), (2, 3), (3, 4)`: старт `s = 0, t = 4`. Из `0` попадаем в `1` и `2` (`parent[1]=0, parent[2]=0, dist=1`); из `1` попадаем в `3` (`parent[3]=1, dist=2`), а `2` уже видит `dist[3] != -1` и пропускает; из `3` попадаем в `4` (`parent[4]=3, dist=3`). Идём назад по `parent`: `4 -> 3 -> 1 -> 0`, переворачиваем и получаем `[0, 1, 3, 4]`.

::figure{id="gd1-bfs-parent"}

Запусти код и проверь кратчайший путь:

```python
from collections import deque


def bfs_path(n: int, edges: list[tuple[int, int]], s: int, t: int) -> list[int]:
    adj: list[list[int]] = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    dist = [-1] * n
    parent = [-1] * n
    dist[s] = 0
    q = deque([s])
    while q:
        u = q.popleft()
        if u == t:
            break
        for v in adj[u]:
            if dist[v] == -1:
                dist[v] = dist[u] + 1
                parent[v] = u
                q.append(v)
    if dist[t] == -1:
        return []
    path = []
    cur = t
    while cur != -1:
        path.append(cur)
        cur = parent[cur]
    path.reverse()
    return path


print("path:", bfs_path(5, [(0, 1), (0, 2), (1, 3), (2, 3), (3, 4)], 0, 4))
```

## 2. Итеративный DFS на явном Stack {#s2}

Чтобы обойти все вершины и найти размеры каждого **Connected Component** без рекурсии и без `RecursionError` при `n = 100 000`, просто замени системный **Call Stack** на обычный Python `list`:

```python
def component_sizes(n: int, edges: list[tuple[int, int]]) -> list[int]:
    adj: list[list[int]] = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    visited = bytearray(n)
    sizes: list[int] = []
    for start in range(n):
        if visited[start]:
            continue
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
        sizes.append(sz)
    return sizes


print("sizes:", component_sizes(6, [(0, 1), (1, 2), (3, 4)]))
```

Отмечай `visited[v] = 1` **перед** `st.append(v)`, а не после `st.pop()`: иначе в плотном **Graph** одна и та же вершина попадёт в `st` десятки раз!

## 3. Неявный Graph через корзины (мост к ro23-1c) {#s3}

В задаче из Полена (`ro23-1c`) даны числа `a_0..a_{n-1}` (`<= 300 000`). Ребро между `i` и `j` есть, если `gcd(a_i, a_j) >= 2`, то есть у них есть **общий простой делитель** `p`. Если построить все рёбра явно, на тесте из `300 000` чётных чисел выйдет `4.5 * 10^10` рёбер!

Вместо этого складываем вершины в корзины `prime_nodes[p]`. При извлечении вершины `u` из очереди **BFS** перебираем её простые делители `p`. Если корзина `used_prime[p]` ещё не просмотрена:

1. сразу ставим `used_prime[p] = 1` (больше мы эту корзину **никогда** не сканируем!);
2. обходим всех соседей `v` в `prime_nodes[p]` и добавляем непосещённых с `dist[v] = dist[u] + 1`.

Каждый элемент лежит не более чем в `6` простых корзинах (`2 * 3 * 5 * 7 * 11 * 13 * 17 = 510 510 > 300 000`), и каждая корзина сканируется **не более одного раза**! Итого **линейное** время вместо квадрата.

**Обязательный крайний случай:** проверь `s == t` **до** проверки `a[s] == 1`! Если старт совпадает с финишем, ответ `1` вершина (или `0` рёбер), даже когда число равно `1` и не имеет простых делителей.

::figure{id="gd1-bucket-bfs"}

Запусти код и проверь неявный **BFS** через простые корзины:

```python
from collections import deque


def prime_factors_unique(x: int) -> list[int]:
    res = []
    d = 2
    while d * d <= x:
        if x % d == 0:
            res.append(d)
            while x % d == 0:
                x //= d
        d += 1
    if x > 1:
        res.append(x)
    return res


def factor_bfs_hops(a: list[int], s: int, t: int) -> int:
    if s == t:
        return 0
    if a[s] == 1 or a[t] == 1:
        return -1
    buckets: dict[int, list[int]] = {}
    factors_of: list[list[int]] = []
    for i, val in enumerate(a):
        ps = prime_factors_unique(val)
        factors_of.append(ps)
        for p in ps:
            buckets.setdefault(p, []).append(i)
    dist = [-1] * len(a)
    used_bucket: set[int] = set()
    dist[s] = 0
    q = deque([s])
    while q:
        u = q.popleft()
        for p in factors_of[u]:
            if p in used_bucket:
                continue
            used_bucket.add(p)
            for v in buckets[p]:
                if dist[v] == -1:
                    if v == t:
                        return dist[u] + 1
                    dist[v] = dist[u] + 1
                    q.append(v)
    return -1


print("hops 0->3:", factor_bfs_hops([6, 10, 15, 21, 1], 0, 3))
print("same node a=1:", factor_bfs_hops([1, 2], 0, 0))
```

:::rule
**Правило обходов и корзин.** В **BFS** и итеративном **DFS** помечай вершину посещённой в момент добавления в очередь или **Stack**. Когда рёбра заданы общим признаком (простой делитель, маршрут автобуса), храни корзины `buckets[key]` и помечай `used_bucket[key]` после первого просмотра, чтобы каждая корзина обходилась ровно один раз.
:::

## 4. Что нужно запомнить {#s4}

- В **BFS** всегда проверяй `s == t` до проверок изолированности (`a[s] == 1`).
- Без флага `used_bucket[p]` корзина чётных чисел перебирается повторно для каждой чётной вершины, превращая решение в \(O(n^2)\).
- Для больших **Graph** в Python используй итеративный **DFS** на списке `st` вместо рекурсии.
- Для восстановления пути достаточно сохранить `parent[v] = u` и пройти обратно от `t` к `s`.

## 5. Как решать задачи этой главы {#s5}

1. В тренажёре **Тренажёр: допиши BFS с кратчайшим расстоянием** реализуй **BFS** на **Deque** для `shortestPathEdges`.
2. В задаче о **Connected Component** напиши итеративный **DFS** и верни `[число компонент, максимальный размер]`.
3. В задаче о минимальном числе шагов по маршрутам примени неявный **BFS** через корзины маршрутов и флаг `used_route`.
4. Переходи к задаче из Полена `ro23-1c`.
