:::lead
Чтобы связать `n` островов самой дешёвой сетью мостов, нужно ровно `n - 1` рёбер: это **Minimum Spanning Tree** (**MST**). В этой главе ты докажешь жадный **Kruskal's Algorithm** поверх **DSU** и научишься строить **MST** для задачи из Полена (`ro26-2b`), где рёбра заданы общими группами и их нельзя перебрать явно!
:::

## 1. Kruskal's Algorithm и доказательство обменом {#s1}

Выпишем все рёбра в порядке неубывания веса (**Sorting** по `w`). Создаём пустой **DSU** на `n` вершин. Проходим по рёбрам `(w, u, v)`: если `dsu.union(u, v)` вернул `True` (концы лежали в разных компонентах!), берём ребро и прибавляем `w` к ответу.

Почему это всегда оптимально? Предположим, некоторое оптимальное **MST** `T` отличается от жадного выбора `K`. Возьмём первое (самое лёгкое) ребро `e`, которое взял `K`, но пропустил `T`. Добавив `e` в дерево `T`, мы получим цикл! В этом цикле обязательно найдётся другое ребро `f`, не входящее в `K` (иначе у `K` был бы цикл!). Так как `K` рассмотрел `e` раньше `f`, верно `w(e) <= w(f)`. Заменив `f` на `e`, получим связанное дерево с весом **не больше** `T`!

Не забывай два крайних случая:

- при `n == 1` рёбер не нужно: стоимость `0`;
- если после всех рёбер число слияний `merges < n - 1`, **Graph** несвязен (**Spanning Forest** вместо дерева): ответ `-1`!

::figure{id="gd3-kruskal-cycle"}

Запусти код и проверь **Kruskal's Algorithm** (включая `n == 1` и несвязный случай):

```python
def kruskal_mst(n: int, edges: list[tuple[int, int, int]]) -> int:
    if n == 1:
        return 0
    parent = list(range(n))
    size = [1] * n
    merges = 0
    total = 0
    for w, u, v in sorted(edges):
        ru, rv = u, v
        while parent[ru] != ru:
            parent[ru] = parent[parent[ru]]
            ru = parent[ru]
        while parent[rv] != rv:
            parent[rv] = parent[parent[rv]]
            rv = parent[rv]
        if ru != rv:
            if size[ru] < size[rv]:
                ru, rv = rv, ru
            parent[rv] = ru
            size[ru] += size[rv]
            total += w
            merges += 1
            if merges == n - 1:
                return total
    return -1


print("connected:", kruskal_mst(4, [(1, 0, 1), (4, 0, 2), (2, 1, 2), (3, 1, 3), (5, 2, 3)]))
print("n=1:", kruskal_mst(1, []))
print("disconnected:", kruskal_mst(4, [(1, 0, 1), (2, 2, 3)]))
```

## 2. Корзины без Sorting и цепочки вместо клик (мост к ro26-2b) {#s2}

В задаче из Полена (`ro26-2b`) есть `k` вершин (до `10^6`) и признаки `p = 1..k`. Вес ребра между двумя вершинами равен **наименьшему общему признаку** `p`. Если построить все пары внутри каждого признака, при одном общем признаке `p = 1` появится `k * (k - 1) / 2` рёбер (`5 * 10^11`)!

Но нам **не нужны** все пары! Сложим вершины в корзины `buckets[p]`, пойдём по весам `p = 1..k` по возрастанию (**без Sorting!**) и внутри каждой группы `group = buckets[p]` соединим **только цепочку** `group[0]` с каждым `v` из `group[1:]`!

Почему это даёт ровно то же **MST**?

- Если `group[0]` и `v` **уже** связаны меньшим весом `< p`, `dsu.union` вернёт `False` (цикл не нужен!).
- Если они ещё **не** связаны, у них точно нет общего признака `< p`, значит настоящий вес ребра `(group[0], v)` равен ровно `p`!
- А после объединения всей `group` с `group[0]` любая другая пара внутри `group` уже окажется в одной компоненте.

Время работы падает с \(O(k^2)\) до \(O((k + S_x) \cdot \alpha(k))\), где `S_x` это сумма размеров всех групп!

::figure{id="gd3-bucket-chain"}

Запусти код и сверь **цепочки в корзинах** с полным **Kruskal's Algorithm** по всем парам клики:

```python
def bucket_mst(n: int, groups: list[tuple[int, list[int]]]) -> int:
    if n == 1:
        return 0
    buckets: dict[int, list[list[int]]] = {}
    for w, nodes in groups:
        buckets.setdefault(w, []).append(nodes)
    parent = list(range(n))
    size = [1] * n
    merges = 0
    total = 0

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for w in sorted(buckets):
        for grp in buckets[w]:
            if len(grp) < 2:
                continue
            anchor = grp[0]
            for v in grp[1:]:
                ra, rb = find(anchor), find(v)
                if ra != rb:
                    if size[ra] < size[rb]:
                        ra, rb = rb, ra
                    parent[rb] = ra
                    size[ra] += size[rb]
                    total += w
                    merges += 1
                    if merges == n - 1:
                        return total
    return -1


def kruskal_check(n: int, edges: list[tuple[int, int, int]]) -> int:
    p = list(range(n))
    def f(x: int) -> int:
        while p[x] != x:
            p[x] = p[p[x]]
            x = p[x]
        return x
    total = 0
    merges = 0
    for w, u, v in sorted(edges):
        ru, rv = f(u), f(v)
        if ru != rv:
            p[rv] = ru
            total += w
            merges += 1
    return total if merges == n - 1 else -1


def to_clique_edges(groups: list[tuple[int, list[int]]]) -> list[tuple[int, int, int]]:
    edges: list[tuple[int, int, int]] = []
    for w, nodes in groups:
        for i in range(len(nodes)):
            for j in range(i + 1, len(nodes)):
                edges.append((w, nodes[i], nodes[j]))
    return edges


groups = [(2, [0, 1, 2]), (1, [1, 3]), (3, [2, 3])]
same_w = [(2, [0, 1]), (2, [2, 3]), (5, [1, 2])]
print("bucket:", bucket_mst(4, groups), "ok:", bucket_mst(4, groups) == kruskal_check(4, to_clique_edges(groups)))
print("same_w:", bucket_mst(4, same_w), "ok:", bucket_mst(4, same_w) == kruskal_check(4, to_clique_edges(same_w)))
```

## 3. Запросы достижимости с порогом веса (offline DSU) {#s3}

Та же идея обработки рёбер по возрастанию веса `w` отвечает на `q` запросов вида: "сколько неупорядоченных пар `(u < v)` связаны рёбрами с весом `<= w_j`?"! Сортируем рёбра по `w` и запросы по `w_j` (запоминая исходный индекс запроса), затем двигаем указатель `idx` по рёбрам `w <= w_j`, объединяем в **DSU**, прибавляем `size[ra] * size[rb]` к `pairs` и записываем ответ на исходное место запроса.

```python
def threshold_pairs(
    n: int, edges: list[tuple[int, int, int]], queries: list[int]
) -> list[int]:
    edges_sorted = sorted(edges)
    order = sorted(range(len(queries)), key=lambda i: queries[i])
    parent = list(range(n))
    size = [1] * n

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    ans = [0] * len(queries)
    pairs = 0
    idx = 0
    for qi in order:
        lim = queries[qi]
        while idx < len(edges_sorted) and edges_sorted[idx][0] <= lim:
            _, u, v = edges_sorted[idx]
            idx += 1
            ru, rv = find(u), find(v)
            if ru != rv:
                pairs += size[ru] * size[rv]
                if size[ru] < size[rv]:
                    ru, rv = rv, ru
                parent[rv] = ru
                size[ru] += size[rv]
        ans[qi] = pairs
    return ans


print("pairs:", threshold_pairs(4, [(1, 0, 1), (3, 1, 2), (5, 2, 3)], [0, 2, 3, 10]))
```

:::rule
**Правило Kruskal и корзин.** В **Kruskal's Algorithm** перебирай рёбра по неубыванию веса, добавляй те, где `union(u, v)` вернул `True`, и останавливайся на `n - 1` слияниях (для `n == 1` ответ `0`, при `merges < n - 1` ответ `-1`). Когда рёбра заданы общими группами веса `w`, соединяй только `group[0]` со всеми `group[1:]`.
:::

## 4. Что нужно запомнить {#s4}

- Не забывай крайние случаи: `n == 1` -> `0`, несвязный **Graph** (`merges < n - 1`) -> `-1`.
- В `ro26-2b` веса `p = 1..k` идут по порядку, поэтому даже **Sorting** рёбер не нужен.
- Соединять `group[0]` с `group[1:]` эквивалентно всей клике внутри `group`, но тратит `len(group) - 1` операций вместо `len(group)^2 / 2`.
- При offline-запросах по порогу веса `w_j` всегда сохраняй исходные индексы запросов `order`, чтобы вернуть ответы в нужном порядке.

## 5. Как решать задачи этой главы {#s5}

1. В тренажёре **Тренажёр: допиши Kruskal's Algorithm** реализуй **Sorting** рёбер, цикл с **DSU** и проверки `n == 1` и `-1`.
2. В задаче о соединении по группам реализуй цепочку `group[0]` с `group[1:]` по возрастанию веса группы.
3. В задаче о запросах с порогом веса `w_j` совмести offline-порядок запросов с инкрементальным подсчётом `size[ru] * size[rv]`.
4. Переходи к задаче из Полена `ro26-2b`.
