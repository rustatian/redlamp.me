### Разбор примера 1

Пусть \(n = 5\) и `edges = [[0, 1], [1, 2], [3, 4]]`. В начале каждая вершина стоит в своей группе: `parent = [0, 1, 2, 3, 4]`, `size = [1, 1, 1, 1, 1]`, `components = 5`.

- Ребро `[0, 1]`: `find(0) = 0`, `find(1) = 1`. Размеры равны (`1` и `1`), вешаем `1` под `0`: `parent[1] = 0`, `size[0] = 2`, `union` возвращает `True`, `components = 4`.
- Ребро `[1, 2]`: `find(1) = 0`, `find(2) = 2`. Размер `0` больше размера `2` (`2 > 1`), вешаем `2` под `0`: `parent[2] = 0`, `size[0] = 3`, `components = 3`.
- Ребро `[3, 4]`: `find(3) = 3`, `find(4) = 4`. Вешаем `4` под `3`: `parent[4] = 3`, `size[3] = 2`, `components = 2`.

Ответ равен `2`.

::figure{id="ed-dsu-basics-trace"}

### Решение. Итеративный Union Find с Path Compression и Union by Size

Оба метода пишутся без рекурсии, поэтому код не упадёт с `RecursionError` даже на длинной цепочке.

1. В `find(x)` первым циклом `while` находим корень `root`, где `self.parent[root] == root`.
2. Вторым циклом `while` ещё раз проходим от `x` до `root` и каждой вершине на пути сразу записываем `self.parent[x] = root`. Это и есть Path Compression.
3. В `union(a, b)` находим корни `ra` и `rb`. Если `ra == rb`, обе вершины уже лежат в одной группе: возвращаем `False`.
4. Иначе по правилу Union by Size ставим меньшее дерево под большее: если `self.size[ra] < self.size[rb]`, меняем `ra` и `rb` местами, записываем `self.parent[rb] = ra`, обновляем `self.size[ra] += self.size[rb]` и возвращаем `True`.

```python no-run
class DSU:
    def __init__(self, n: int) -> None:
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x: int) -> int:
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:
            nxt = self.parent[x]
            self.parent[x] = root
            x = nxt
        return root

    def union(self, a: int, b: int) -> bool:
        ra = self.find(a)
        rb = self.find(b)
        if ra == rb:
            return False
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        return True


class Solution:
    def countComponents(self, n: int, edges: list[list[int]]) -> int:
        dsu = DSU(n)
        components = n
        for u, v in edges:
            if dsu.union(u, v):
                components -= 1
        return components
```

**Время:** O(n + E · α(n)) амортизированно, где n - число вершин, E = len(edges), а α(n) - Inverse Ackermann Function (для всех практических размеров входа не больше 4). **Дополнительная память:** O(n) для `parent` и `size`.

### Типичные ошибки

- **Писать `self.parent[b] = a` вместо `self.parent[rb] = ra`.** На примере 1 после ребра `[0, 1]` при обработке `[1, 2]` запись `parent[2] = 1` ещё работает, но если затем придёт `[2, 3]` и записать `parent[1] = 3`, вершина `0` оторвётся от своей группы. Всегда объединяй корни `ra` и `rb`.
- **Забывать `nxt = self.parent[x]` во втором цикле `find`.** Если сразу перезаписать `self.parent[x] = root`, а потом сделать `x = self.parent[x]`, цикл сразу прыгнет в `root` и пропустит все промежуточные вершины цепочки.
- **Возвращать `True`, когда `ra == rb`.** В примере 2 ребро `[2, 0]` замыкает цикл: если `union` вернёт `True`, переменная `components` уменьшится с `2` до `1`, хотя вершина `3` всё ещё стоит отдельно.
