### Свойство отрезков на маленьком примере

Посмотрим, что требует условие гармоничности от каждой `Connected Component`. Пусть в Connected Component самая маленькая вершина равна \(L\), а самая большая равна \(R\). Тогда для любого \(x\) с \(L \lt x \lt R\) из \(L\) есть путь в \(R\), значит, обязан быть и путь из \(L\) в \(x\). Иными словами, в гармоничном `Graph` каждый Connected Component занимает сплошной отрезок номеров `[L, R]`.

Разберём пример 1 (`n = 14, m = 8`). Исходные рёбра образуют Connected Components `{1, 2, 5, 7}` с отрезком `[1, 7]`, `{3, 4, 6, 8}` с отрезком `[3, 8]`, `{11, 12}` и одиночные вершины `9, 10, 13, 14`. Отрезки `[1, 7]` и `[3, 8]` пересекаются, поэтому их обязательно объединить. Одного ребра (например, `(2, 4)`) хватает, чтобы слить их в сплошной отрезок `[1, 8]`.

Важно не забывать про вершины и Connected Components внутри чужого отрезка. Пусть `n = 9`, а рёбра это `(1, 4)`, `(3, 6)`, `(7, 8)`. Отрезок Connected Component `{1, 4}` равен `[1, 4]`, но внутри него находятся одиночная вершина `2` и вершина `3` из Connected Component `{3, 6}`. Отрезок `{3, 6}` захватывает ещё и одиночную вершину `5`. Чтобы закрыть весь диапазон `[1, 6]`, нужно объединить `{1, 4}`, `{2}`, `{3, 6}` и `{5}`: это `3` новых ребра.

### Более медленный способ

Найдём для каждого Connected Component отрезок `[L, R]` и построим второй `Graph`, где вершины это Connected Components, а ребро проводится между двумя пересекающимися отрезками. Тогда в каждой группе из \(t\) слившихся Connected Components нужно \(t - 1\) новых рёбер. Но проверять пересечение всех пар Connected Components слишком долго: при \(n = 200\,000\) это время O(n² + m).

### Жадный проход слева направо с Union Find

Вместо попарной проверки будем хранить для каждого корня `Union Find` максимум номеров в Connected Component `mx[root]`. Затем пройдём `i` от `1` до `n` и поддержим `cur_max`, правую границу текущего активного отрезка:

- если `i <= cur_max`, то текущий активный Connected Component уже содержит какую-то вершину слева от `i` и вершину `cur_max` справа от `i` (или равную `i`). Значит, в любом гармоничном `Graph` вершина `i` обязана принадлежать этому же Connected Component. Если `union(i, cur_max)` действительно объединяет два разных Connected Components, добавляем `1` к ответу;
- обновляем `cur_max = max(cur_max, mx[find(i)])`.

Если `i > cur_max`, все предыдущие Connected Components уже полностью закончились левее `i`, поэтому начинаем новый отрезок с `cur_max = mx[find(i)]`. Так как каждое добавленное ребро сливает ровно два Connected Components, которые обязаны стать единым целым, лишних рёбер алгоритм не добавляет, а в конце все Connected Components образуют непересекающиеся отрезки.

::figure{id="ed-cf1253d-sweep"}

### Реализация с Union Find

При слиянии двух Connected Components обязательно обновляем `mx[ra] = max(mx[ra], mx[rb])` у нового корня. Итеративный `find` со сжатием путей через шаг гарантирует работу без рекурсии.

```python no-run
import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    n, m = data[0], data[1]

    parent = list(range(n + 1))
    size = [1] * (n + 1)
    mx = list(range(n + 1))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a: int, b: int) -> bool:
        ra = find(a)
        rb = find(b)
        if ra == rb:
            return False
        if size[ra] < size[rb]:
            ra, rb = rb, ra
        parent[rb] = ra
        size[ra] += size[rb]
        if mx[rb] > mx[ra]:
            mx[ra] = mx[rb]
        return True

    pos = 2
    for _ in range(m):
        u, v = data[pos], data[pos + 1]
        pos += 2
        union(u, v)

    added = 0
    cur_max = 0
    for i in range(1, n + 1):
        if i <= cur_max:
            if union(i, cur_max):
                added += 1
        r = find(i)
        if mx[r] > cur_max:
            cur_max = mx[r]

    print(added)


solve()
```

**Время:** O((n + m) α(n)), где \(n\) число вершин, \(m\) число рёбер, а \(\alpha(n)\) почти постоянная Inverse Ackermann Function. (Тот же результат можно получить за O(n + m) с помощью итеративного `DFS` от вершин по возрастанию номера.) **Дополнительная память:** O(n) для списков `parent`, `size` и `mx` (плюс O(m) на чтение ввода).
