:::lead
Если рёбра добавляются по одному и после каждого шага нужно знать, соединены ли `u` и `v`, сколько осталось **Connected Component** или сколько стало пар достижимых вершин (`ro26-1d`), запускать **DFS** на каждом шаге слишком медленно (\(O(n \cdot m)\)). Здесь выручает **Union Find** (**DSU**).
:::

## 1. DSU: Path Compression и Union by Size {#s1}

Храним лес корневых деревьев: у каждой вершины есть родитель `parent[x]` (у корня `parent[root] == root`) и размер дерева `size[root]`.

- `find(x)` идёт вверх до корня, а по пути делает итеративный **Path Compression** (подвешиваем узлы ближе к корню, например `parent[cur] = parent[parent[cur]]`, без рекурсии!).
- `union(a, b)` находит корни `ra = find(a)` и `rb = find(b)`. Если `ra == rb`, вершины уже вместе! Иначе делаем **Union by Size**: подвешиваем меньшее дерево под большее (`if size[ra] < size[rb]: ra, rb = rb, ra`), обновляем `parent[rb] = ra` и `size[ra] += size[rb]`.

Вместе **Path Compression** и **Union by Size** дают почти константное время \(O(\alpha(n))\) на операцию, где \(\alpha(n)\) это **Inverse Ackermann Function** (для всех реальных `n <= 10^9` значение \(\alpha(n) \le 4\)).

::figure{id="gd2-dsu-merge"}

Запусти код и проверь работу итеративного **DSU**:

```python
class DSU:
    def __init__(self, n: int) -> None:
        self.parent = list(range(n))
        self.size = [1] * n
        self.components = n
        self.max_size = 1 if n > 0 else 0

    def find(self, x: int) -> int:
        p = self.parent
        while p[x] != x:
            p[x] = p[p[x]]
            x = p[x]
        return x

    def union(self, a: int, b: int) -> bool:
        ra = self.find(a)
        rb = self.find(b)
        if ra == rb:
            return False
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        self.components -= 1
        if self.size[ra] > self.max_size:
            self.max_size = self.size[ra]
        return True


dsu = DSU(5)
for u, v in [(0, 1), (2, 3), (1, 3), (0, 2)]:
    merged = dsu.union(u, v)
    print(f"({u}, {v}) merged={merged} comps={dsu.components} max={dsu.max_size}")
```

## 2. Прирост пар при слиянии двух компонент {#s2}

Представь, что сливаются две разные компоненты размерами `a` и `b`. Проверим на маленьком примере `a = 2, b = 3`:

- **Неупорядоченные пары** `(u, v)` с `u < v`: было `C(2, 2) + C(3, 2) = 1 + 3 = 4`, стало `C(5, 2) = 10`, прирост `10 - 4 = 6 = 2 * 3 = a * b`.
- **Упорядоченные пары** `(u, v)` (включая пары нулевой длины `(u, u)`): у компоненты размера `s` таких пар `s^2`. Было `2^2 + 3^2 = 13`, стало `(2 + 3)^2 = 25`, прирост:

\[
(a + b)^2 - a^2 - b^2 = 2 \cdot a \cdot b = 12
\]

::figure{id="gd2-pair-delta"}

Запусти код и проверь инкрементальный подсчёт `sum(s^2)` прямым перебором всех компонент:

```python
n = 5
parent = list(range(n))
size = [1] * n
ordered = n  # each vertex forms pair (u, u)

def find(x: int) -> int:
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

for u, v in [(0, 1), (2, 3), (1, 2), (0, 3)]:
    ru, rv = find(u), find(v)
    if ru != rv:
        ordered += 2 * size[ru] * size[rv]
        if size[ru] < size[rv]:
            ru, rv = rv, ru
        parent[rv] = ru
        size[ru] += size[rv]
    check = sum(size[i] ** 2 for i in range(n) if parent[i] == i)
    print(f"({u}, {v}) -> ordered={ordered} ok={ordered == check}")
```

## 3. DSU + Bitmask Inclusion-Exclusion (мост к ro26-1d) {#s3}

В задаче из Полена (`ro26-1d`) к `m` вершинам (у каждой есть цвет `1..t`, `t <= 8`) по одному добавляют `m - 1` рёбер. После каждого ребра нужно посчитать число упорядоченных путей (включая `(u, u)`), на которых встретились **все** `t` цветов.

Применяем **Inclusion-Exclusion** по всем непустым маскам разрешённых цветов `mask = 1..(1 << t) - 1` (всего `<= 255` масок!). Для фиксированной `mask` запускаем свой независимый **DSU**, где разрешены только вершины с цветом из `mask`:

- сначала `cur` равно числу разрешённых вершин (все пути длины `0`: `(u, u)`!);
- при добавлении ребра `(u, v)`, если обе вершины входят в `mask`, объединяем их и прибавляем `2 * size[ru] * size[rv]` к `cur`;
- прибавляем `cur` со знаком `+1`, если `(t - mask.bit_count())` чётно, и `-cur`, если нечётно!

Запусти мини-версию `ro26-1d` и сверь её с полным перебором всех пар вершин на дереве:

```python
def ro26_1d_mini(colors: list[int], t: int, edges: list[tuple[int, int]]) -> list[int]:
    m = len(colors)
    ans = [0] * len(edges)
    bits = [1 << (c - 1) for c in colors]
    for mask in range(1, 1 << t):
        sign = -1 if ((t - mask.bit_count()) & 1) else 1
        parent = list(range(m))
        size = [1] * m
        cur = sum(1 for b in bits if b & mask)
        for idx, (u, v) in enumerate(edges):
            if (bits[u] & mask) and (bits[v] & mask):
                ru, rv = u, v
                while parent[ru] != ru:
                    parent[ru] = parent[parent[ru]]
                    ru = parent[ru]
                while parent[rv] != rv:
                    parent[rv] = parent[parent[rv]]
                    rv = parent[rv]
                if ru != rv:
                    cur += 2 * size[ru] * size[rv]
                    if size[ru] < size[rv]:
                        ru, rv = rv, ru
                    parent[rv] = ru
                    size[ru] += size[rv]
            ans[idx] += sign * cur
    return ans


def brute_paths(colors: list[int], t: int, edges: list[tuple[int, int]]) -> list[int]:
    m = len(colors)
    adj: list[list[int]] = [[] for _ in range(m)]
    full = (1 << t) - 1
    out = []
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
        total = 0
        for s in range(m):
            st = [(s, -1, 1 << (colors[s] - 1))]
            while st:
                x, par, msk = st.pop()
                if msk == full:
                    total += 1
                for nxt in adj[x]:
                    if nxt != par:
                        st.append((nxt, x, msk | (1 << (colors[nxt] - 1))))
        out.append(total)
    return out


cols = [1, 2, 1, 3, 2]
es = [(0, 1), (1, 2), (2, 3), (3, 4)]
fast = ro26_1d_mini(cols, 3, es)
print("fast:", fast, "ok:", fast == brute_paths(cols, 3, es))
```

:::rule
**Правило DSU.** В **Union Find** используй итеративный **Path Compression** вместе с **Union by Size** (`O(alpha(n))`). При слиянии компонент размеров `a` и `b` число неупорядоченных пар растёт на `a * b`, а число упорядоченных (включая `(u, u)`) на `2 * a * b`.
:::

## 4. Что нужно запомнить {#s4}

- Перед слиянием проверяй `if ra == rb`, иначе размер компоненты удвоится и `components` уйдёт в минус.
- В `ro26-1d` не забывай начальные пути длины `0` (`cur =` число вершин, чьи цвета лежат в `mask`) и множитель `2` в `2 * size[ru] * size[rv]`.
- Если в задаче рёбра только **удаляются**, разверни запросы в обратном порядке (offline) и преврати удаления в добавления в **DSU**!
- Знак в **Inclusion-Exclusion** зависит от `t - mask.bit_count()`, а не от `mask.bit_count()`.

## 5. Как решать задачи этой главы {#s5}

1. В тренажёре **Тренажёр: допиши Union Find (DSU)** реализуй `find` (итеративный **Path Compression**) и `union` (**Union by Size**).
2. В задаче об упорядоченных парах поддерживай `ordered = n` и добавляй `2 * size[ra] * size[rb]` при каждом настоящем слиянии.
3. В задаче об удалении рёбер прочитай все запросы, построй итоговый **DSU** из неудалённых рёбер и пройди удаления с конца к началу.
4. Переходи к задаче из Полена `ro26-1d`.
