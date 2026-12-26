Даны два Tree, рёбра которых **не имеют направления**. В первом `n` вершин с номерами от `0` до `n - 1`, во втором `m` вершин с номерами от `0` до `m - 1`. Даны два двумерных Array целых чисел `edges1` и `edges2` длины `n - 1` и `m - 1`: запись <code>edges1[i] = [a<sub>i</sub>, b<sub>i</sub>]</code> означает, что в первом Tree есть ребро между вершинами <code>a<sub>i</sub></code> и <code>b<sub>i</sub></code>, а запись <code>edges2[i] = [u<sub>i</sub>, v<sub>i</sub>]</code> означает, что во втором Tree есть ребро между вершинами <code>u<sub>i</sub></code> и <code>v<sub>i</sub></code>.

Нужно соединить ребром одну вершину первого Tree с одной вершиной второго Tree.

Верните **наименьший** возможный **диаметр** получившегося Tree.

**Диаметр** Tree - это длина *самого длинного* пути между двумя вершинами Tree.

Метод класса `Solution`: `def minimumDiameterAfterMerge(self, edges1: list[list[int]], edges2: list[list[int]]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> edges1 = [[0,1],[0,2],[0,3]], edges2 = [[0,1]]
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Tree с диаметром 3 получится, если соединить вершину 0 первого Tree с любой вершиной второго Tree.
```

### Пример 2

```text
<strong>Вход:</strong> edges1 = [[0,1],[0,2],[0,3],[2,4],[2,5],[3,6],[2,7]], edges2 = [[0,1],[0,2],[0,3],[2,4],[2,5],[3,6],[2,7]]
<strong>Выход:</strong> 5
<strong>Пояснение:</strong> Tree с диаметром 5 получится, если соединить вершину 0 первого Tree с вершиной 0 второго Tree.
```

### Ограничения

- <code>1 ≤ n, m ≤ 10<sup>5</sup></code>
- `edges1.length == n - 1`
- `edges2.length == m - 1`
- `edges1[i].length == edges2[i].length == 2`
- <code>edges1[i] = [a<sub>i</sub>, b<sub>i</sub>]</code>
- <code>0 ≤ a<sub>i</sub>, b<sub>i</sub> &lt; n</code>
- <code>edges2[i] = [u<sub>i</sub>, v<sub>i</sub>]</code>
- <code>0 ≤ u<sub>i</sub>, v<sub>i</sub> &lt; m</code>
- Входные данные таковы, что `edges1` и `edges2` задают правильные Tree.
