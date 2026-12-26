Дан Graph в форме **звезды** из `n` вершин с номерами от `1` до `n`. Рёбра этого Graph не имеют направления. Graph в форме звезды - это Graph, в котором есть одна вершина-**центр** и **ровно** `n - 1` рёбер: они соединяют центр с каждой другой вершиной.

Дан двумерный Array целых чисел `edges`. Запись <code>edges[i] = [u<sub>i</sub>, v<sub>i</sub>]</code> означает, что между вершинами <code>u<sub>i</sub></code> и <code>v<sub>i</sub></code> есть ребро. Верните центр этой звезды.

Метод класса `Solution`: `def findCenter(self, edges: list[list[int]]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> edges = [[1,2],[2,3],[4,2]]
<strong>Выход:</strong> 2
<strong>Пояснение:</strong> вершина 2 соединена со всеми другими вершинами, поэтому 2 - центр.
```

### Пример 2

```text
<strong>Вход:</strong> edges = [[1,2],[5,1],[1,3],[1,4]]
<strong>Выход:</strong> 1
```

### Ограничения

- <code>3 ≤ n ≤ 10<sup>5</sup></code>
- `edges.length == n - 1`
- `edges[i].length == 2`
- <code>1 ≤ u<sub>i</sub>, v<sub>i</sub> ≤ n</code>
- <code>u<sub>i</sub> != v<sub>i</sub></code>
- Рёбра `edges` задают правильный Graph в форме звезды.
