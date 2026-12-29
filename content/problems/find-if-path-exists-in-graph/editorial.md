### Разбор примеров

В примере 1 (\(n = 3\), `edges = [[0, 1], [1, 2], [2, 0]]`, `source = 0`, `destination = 2`) после слияния `[0, 1]` и `[1, 2]` все три вершины имеют один корень `0`. Поэтому `find(0) == find(2)` даёт `True`.

В примере 2 (\(n = 6\), `edges = [[0, 1], [0, 2], [3, 5], [5, 4], [4, 3]]`, `source = 0`, `destination = 5`) после всех слияний образуются два корня: `0` для `{0, 1, 2}` и `3` для `{3, 4, 5}`. Так как `find(0) = 0`, а `find(5) = 3`, ответ `False`.

::figure{id="ed-valid-path-dsu"}

### Решение. Union Find вместо списка соседей

В этой задаче нам не нужно строить сам путь или искать кратчайшее расстояние. Нам нужно ответить только на один вопрос: «лежат ли `source` и `destination` в одной Connected Component?».

Union Find подходит идеально, потому что нам даже не нужно выделять список соседей `adj` на `O(n + E)` памяти:

1. Создаём `parent = list(range(n))` и `size = [1] * n`.
2. Если `source == destination`, можно сразу вернуть `True` (путь длиной `0` существует всегда).
3. Для каждого ребра `[u, v]` вызываем `union(u, v)` с Path Compression и Union by Size.
4. Возвращаем `find(source) == find(destination)`.

```python no-run
class Solution:
    def validPath(
        self, n: int, edges: list[list[int]], source: int, destination: int
    ) -> bool:
        if source == destination:
            return True

        parent = list(range(n))
        size = [1] * n

        def find(x: int) -> int:
            root = x
            while parent[root] != root:
                root = parent[root]
            while parent[x] != root:
                nxt = parent[x]
                parent[x] = root
                x = nxt
            return root

        for u, v in edges:
            ra = find(u)
            rb = find(v)
            if ra != rb:
                if size[ra] < size[rb]:
                    ra, rb = rb, ra
                parent[rb] = ra
                size[ra] += size[rb]

        return find(source) == find(destination)
```

**Время:** O(n + E · α(n)) амортизированно, где n - число вершин, E = len(edges), α(n) - Inverse Ackermann Function (на обычных входах не больше 4). **Дополнительная память:** O(n) только для `parent` и `size` (список соседей не строится).

### Типичные ошибки

- **Сравнивать `parent[source] == parent[destination]` вместо `find(source) == find(destination)`.** В примере 2 до вызова `find(4)` значение `parent[4]` может указывать на `5`, а `parent[5]` на `3`: родители разные, хотя корень один (`3`). Всегда сравнивай корни через `find`.
- **Забывать случай `source == destination` при пустом `edges`.** При `n = 1, edges = [], source = 0, destination = 0` путь существует (ответ `True`), даже если в списке рёбер нет ни одной пары.
- **Объединять вершины, если они ещё не дочитаны.** Нельзя останавливаться на первом ребре, которое содержит `source`: путь может пройти через рёбра, стоящие в самом конце списка `edges`.
