:::lead
В Python рекурсивный обход **Tree** из `200 000` вершин падает с `RecursionError`, когда дерево вырождается в бамбук. В этой главе ты научишься строить порядок обхода через **BFS** без рекурсии, считать **Subtree DP** снизу вверх и объединять две лучшие ветви в одной вершине (идея задачи из Полена `ro24-1b`).
:::

## 1. Итеративный BFS order и обход снизу вверх {#s1}

В любом корневом **Tree** (например, с корнем `0`) каждое ребро ведёт от родителя `parent[v]` к ребёнку `v`. Если запустить **BFS** от корня `0` и сохранять вершины по мере посещения в список `order`, то родитель всегда окажется в `order` **раньше** всех своих детей!

Проверим на маленьком **Tree** из `5` вершин (`0..4`) с рёбрами `(0, 1), (0, 2), (1, 3), (1, 4)`:

- `order = [0, 1, 2, 3, 4]`, `parent = [-1, 0, 0, 1, 1]`, `depth = [0, 1, 1, 2, 2]`.
- Идём по `reversed(order)` (`4, 3, 2, 1, 0`): для каждой вершины `u != 0` прибавляем `sub[u]` к `sub[parent[u]]`.
- Получаем размеры поддеревьев `sub = [5, 3, 1, 1, 1]`.

::figure{id="tr1-bfs-order"}

Запусти код и проверь `order`, `depth` и `sub`:

```python
def tree_stats(n: int, edges: list[tuple[int, int]]) -> tuple[list[int], list[int]]:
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
    for u in reversed(order):
        p = parent[u]
        if p != -1:
            sub[p] += sub[u]
    return sub, depth


sub, depth = tree_stats(5, [(0, 1), (0, 2), (1, 3), (1, 4)])
print("sub:", sub, "depth:", depth)
```

## 2. Subtree DP и две различные ветви в вершине {#s2}

Пусть каждой вершине `u` приписано число `val[u]` (может быть отрицательным), и нужно найти максимальную сумму чисел на простом пути в **Tree**. Любой простой путь имеет единственную самую высокую точку `u` (ближайшую к корню). Такой путь состоит либо из одной вершины `u`, либо из `u` и одной ветви вниз, либо из `u` и **двух различных** ветвей, идущих в **разных** детей вершины `u`.

Чтобы две половинки никогда не попали в одно поддерево, ведём текущее лучшее значение `best_branch` по **уже обработанным** детям вершины `u`. Перед обновлением `best_branch` с очередным ребёнком `c` проверяем пару \(val[u] + \text{best\_branch} + down[c]\)!

Проверим на **Tree** с `4` вершинами (`val = [2, 5, 3, -4]`) и рёбрами `(0, 1), (0, 2), (1, 3)`:

- В листе `3`: `down[3] = -4`.
- В вершине `1`: `max(0, down[3]) = 0`, значит `down[1] = 5`.
- В вершине `2`: `down[2] = 3`.
- В корне `0` (`val = 2`): до детей `best_branch = 0`, `ans = max(ans, 2)`; ребёнок `1` (`down = 5`) даёт `2 + 0 + 5 = 7`, потом `best_branch = 5`; ребёнок `2` (`down = 3`) даёт `2 + 5 + 3 = 10` (`1 -> 0 -> 2`).

::figure{id="tr1-two-branches"}

Запусти код и проверь максимальную сумму пути:

```python
def max_tree_path(val: list[int], edges: list[tuple[int, int]]) -> int:
    n = len(val)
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
    down = [0] * n
    ans = val[0]
    for u in reversed(order):
        best1 = 0
        best2 = 0
        for v in adj[u]:
            if v == parent[u]:
                continue
            cand = down[v]
            if cand > best1:
                best2 = best1
                best1 = cand
            elif cand > best2:
                best2 = cand
        down[u] = val[u] + best1
        if val[u] + best1 + best2 > ans:
            ans = val[u] + best1 + best2
    return ans


print("max_path:", max_tree_path([2, 5, 3, -4], [(0, 1), (0, 2), (1, 3)]))
print("all_neg:", max_tree_path([-5, -2, -7], [(0, 1), (1, 2)]))
```

## 3. Поиск Subsequence на пути (мост к ro24-1b) {#s3}

В задаче из Полена `ro24-1b` нужно проверить, существует ли простой путь в **Tree**, на котором буквы образуют строку `t` как **Subsequence**. Используем ровно тот же приём двух различных ветвей!

Для каждой вершины `v` считаем два числа по `reversed(order)`:

- `up[v]`: максимальная длина **префикса** `t`, который можно собрать на пути, **поднимающемся** к `v` из поддерева `v`;
- `down[v]`: максимальная длина **суффикса** `t`, который можно собрать на пути, **спускающемся** из `v` вниз в поддерево `v`.

При просмотре детей вершины `u` храним бегущие `best_up` и `best_down` по уже рассмотренным детям. Для нового ребёнка `v` проверяем обе склейки через вершину `u`: `(best_up, ch[u], down[v])` и `(up[v], ch[u], best_down)`. Если длина префикса `p`, плюс `1` (когда `p < len(t)` и `ch[u] == t[p]`), плюс длина суффикса `q` не меньше `len(t)`, путь найден!

```python
def has_path_subseq(chars: str, edges: list[tuple[int, int]], target: str) -> bool:
    n = len(chars)
    m = len(target)
    if m == 0:
        return True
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

    up = [0] * n
    down = [0] * n
    for u in reversed(order):
        ch = chars[u]
        best_up = 0
        best_down = 0
        for v in adj[u]:
            if v == parent[u]:
                continue
            mid1 = 1 if (best_up < m and ch == target[best_up]) else 0
            if best_up + mid1 + down[v] >= m:
                return True
            mid2 = 1 if (up[v] < m and ch == target[up[v]]) else 0
            if up[v] + mid2 + best_down >= m:
                return True
            if up[v] > best_up:
                best_up = up[v]
            if down[v] > best_down:
                best_down = down[v]
        add_up = 1 if (best_up < m and ch == target[best_up]) else 0
        add_down = 1 if (best_down < m and ch == target[m - 1 - best_down]) else 0
        up[u] = best_up + add_up
        down[u] = best_down + add_down
        if up[u] >= m or down[u] >= m:
            return True
    return False


print("abc:", has_path_subseq("abxc", [(0, 1), (1, 2), (1, 3)], "abc"))
print("cba:", has_path_subseq("abxc", [(0, 1), (1, 2), (1, 3)], "cba"))
print("bad:", has_path_subseq("abxc", [(0, 1), (1, 2), (1, 3)], "acx"))
```

:::rule
**Правило двух различных ветвей.** Чтобы склеить путь через вершину `u` из разных поддеревьев, проверяй пару `(best_before, child_v)` строго **до** обновления `best_before` значением от `child_v`.
:::

## 4. Что нужно запомнить {#s4}

- Список `order`, собранный **BFS** от корня, позволяет обойти **Tree** снизу вверх (`reversed(order)`) без рекурсии и риска `RecursionError`.
- В задаче максимальной суммы пути инициализируй `ans = val[0]` (а не `0`), иначе при всех отрицательных числах получишь неверный ноль.
- В задаче о **Subsequence** проверяй оба направления пути через `u`: префикс слева + `u` + суффикс справа, и наоборот.

## 5. Как решать задачи этой главы {#s5}

1. В тренажёре **Тренажёр: допиши BFS order и размеры поддеревьев** верни пары `[sub[i], depth[i]]` без рекурсии.
2. В задаче о максимальной сумме пути в **Tree** учти отрицательные веса и две различные ветви.
3. В задаче поиска **Subsequence** на простом пути примени `up[u]` и `down[u]` с бегущими максимумами.
4. Переходи к задаче из Полена `ro24-1b`.
