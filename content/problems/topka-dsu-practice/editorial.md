### Разбор примера 1

- `(0, 1)`: компоненты `{0,1}, {2}, {3}, {4}` -> `[4, 2]`.
- `(2, 3)`: `{0,1}, {2,3}, {4}` -> `[3, 2]`.
- `(1, 3)`: `{0,1,2,3}, {4}` -> `[2, 4]`.
- `(0, 2)`: уже в одной компоненте -> `[2, 4]`.

::figure{id="ed-topka-dsu"}

### Решение. Итеративный DSU

1. Создаём `parent = list(range(n))` и `size = [1] * n`, `components = n`, `max_size = 1`.
2. `find(x)` делает итеративный **Path Compression** через `parent[x] = parent[parent[x]]`.
3. `union(u, v)` делает **Union by Size** и при настоящем слиянии (`ra != rb`) обновляет `components` и `max_size`.

```python no-run
class DSU:
    def __init__(self, n: int) -> None:
        self.parent = list(range(n))
        self.size = [1] * n
        self.components = n
        self.max_size = 1

    def find(self, x: int) -> int:
        p = self.parent
        while p[x] != x:
            p[x] = p[p[x]]
            x = p[x]
        return x

    def union(self, a: int, b: int) -> None:
        ra = self.find(a)
        rb = self.find(b)
        if ra == rb:
            return
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        self.components -= 1
        if self.size[ra] > self.max_size:
            self.max_size = self.size[ra]


class Solution:
    def trackComponents(self, n: int, edges: list[list[int]]) -> list[list[int]]:
        dsu = DSU(n)
        ans: list[list[int]] = []
        for u, v in edges:
            dsu.union(u, v)
            ans.append([dsu.components, dsu.max_size])
        return ans
```

**Время:** O(n + m * alpha(n)). **Дополнительная память:** O(n) на `parent` и `size`.

### Типичные ошибки

- **Забыть проверку `if ra == rb: return`.** Петля или повторное ребро испортят `components` и `size`.
- **Использовать рекурсию в `find`.** На глубоком дереве без **Union by Size** возможен `RecursionError`.
- **Прибавлять `size[rb]` к `size[ra]` до обмена корней `ra, rb`.** Сначала поменяй местами `ra` и `rb` так, чтобы `size[ra] >= size[rb]`, затем подвесь `rb` под `ra` и прибавь `size[rb]` к `size[ra]`.
