### Разбор примера 1

Заданы \(n = 4\) вершины и `edges = [[0, 1, 5], [1, 2, 1], [2, 3, 2], [0, 3, 4], [0, 2, 3]]`.

Сделаем Sorting рёбер по возрастанию веса `w`: `[1, 2, 1]`, `[2, 3, 2]`, `[0, 2, 3]`, `[0, 3, 4]`, `[0, 1, 5]`.

- `[1, 2, 1]`: `union(1, 2)` возвращает `True` -> `total = 1`, `used = 1`.
- `[2, 3, 2]`: `union(2, 3)` возвращает `True` -> `total = 3`, `used = 2`.
- `[0, 2, 3]`: `union(0, 2)` возвращает `True` -> `total = 6`, `used = 3`.
- Так как `used == n - 1 == 3`, все 4 вершины уже соединены: цикл можно сразу остановить!

Ответ: `6`.

::figure{id="ed-kruskal-practice-trace"}

### Решение. Алгоритм Kruskal с готовым DSU

1. Если `n == 1`, сразу возвращаем `0`.
2. Создаём `dsu = DSU(n)`, `total = 0`, `used = 0`.
3. Проходим по `sorted(edges, key=lambda edge: edge[2])`: если `dsu.union(u, v)` вернул `True`, прибавляем `w` к `total`, увеличиваем `used` и останавливаемся при `used == n - 1`.
4. Если после цикла `used == n - 1`, возвращаем `total`, иначе `-1`.

Отрицательные и нулевые веса работают без единого изменения: алгоритм всё равно берёт самые маленькие (в том числе отрицательные) рёбра первыми, лишь бы они не образовывали цикл. Несколько рёбер между одной парой вершин тоже не мешают: первым придёт самое дешёвое, а остальные получат `False` от `dsu.union`.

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
    def minimumSpanningCost(self, n: int, edges: list[list[int]]) -> int:
        if n == 1:
            return 0
        dsu = DSU(n)
        total = 0
        used = 0
        for u, v, w in sorted(edges, key=lambda edge: edge[2]):
            if dsu.union(u, v):
                total += w
                used += 1
                if used == n - 1:
                    return total
        return -1
```

**Время:** O(E log E + V) в худшем случае, где V = n и E = len(edges): Sorting занимает O(E log E), инициализация DSU занимает O(V), а сам цикл делает O(E · α(V)) амортизированно. **Дополнительная память:** O(V + E) для копии списка рёбер при Sorting и полей DSU.

### Типичные ошибки

- **Вызывать `sorted(edges)` без ключа `key=lambda edge: edge[2]`.** Без ключа Python сравнивает сначала вершину `u`, затем `v`, и только потом вес `w`. На примере 1 ребро `[0, 1, 5]` встанет раньше `[1, 2, 1]`, и алгоритм соберёт Tree веса `12` вместо `6`.
- **Забывать проверку связности `used == n - 1`.** В примере 2 цикл возьмёт рёбра `[0, 1, 2]` и `[2, 3, 5]`, и без проверки `used == n - 1` вернётся `7` вместо `-1`.
- **Пропускать отрицательные веса или не обрабатывать `n == 1`.** При `n == 1` и `edges == []` цикл вообще не выполняется: если не проверить `if n == 1: return 0`, функция ошибочно вернёт `-1`.
