### Разбор примера 1

- `lim = 0`: ни одного ребра -> `0`.
- `lim = 2`: ребро `(0, 1, 1)` -> `1` пара.
- `lim = 3`: добавляется `(1, 2, 3)` (`+1 * 2 = +2`) -> `3` пары.
- `lim = 10`: добавляется `(2, 3, 5)` (`+3 * 1 = +3`) -> `6` пар.

::figure{id="ed-topka-minimax-q"}

### Решение. Offline-запросы + DSU

1. Сортируем рёбра по весу `w` и индексы запросов `order` по значению `queries[i]`.
2. Ведём указатель `idx = 0` и счётчик `pairs = 0`.
3. Для каждого `qi` из `order`, пока `edges[idx][0] <= queries[qi]`, выполняем `union` и прибавляем `size[ru] * size[rv]`.
4. Записываем `ans[qi] = pairs`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    m = int(data[1])
    q = int(data[2])
    pos = 3
    edges = [
        (int(data[pos + 3 * i + 2]), int(data[pos + 3 * i]), int(data[pos + 3 * i + 1]))
        for i in range(m)
    ]
    pos += 3 * m
    queries = [int(data[pos + j]) for j in range(q)]

    edges.sort()
    order = sorted(range(q), key=lambda i: queries[i])
    parent = list(range(n))
    size = [1] * n
    ans = [0] * q
    pairs = 0
    idx = 0
    for qi in order:
        lim = queries[qi]
        while idx < m and edges[idx][0] <= lim:
            _, u, v = edges[idx]
            idx += 1
            while parent[u] != u:
                parent[u] = parent[parent[u]]
                u = parent[u]
            while parent[v] != v:
                parent[v] = parent[parent[v]]
                v = parent[v]
            if u != v:
                pairs += size[u] * size[v]
                if size[u] < size[v]:
                    u, v = v, u
                parent[v] = u
                size[u] += size[v]
        ans[qi] = pairs
    sys.stdout.write("\n".join(str(x) for x in ans) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O(m log m + q log q + n). **Дополнительная память:** O(n + m + q).

### Типичные ошибки

- **Выводить ответы в отсортированном порядке вместо исходного.** Сохраняй `order` и пиши `ans[qi] = pairs`.
- **Прибавлять `2 * size[u] * size[v]` вместо `size[u] * size[v]`.** В условии считаются неупорядоченные пары `u < v`.
- **Забыть случай `m == 0`.** При отсутствии рёбер все ответы равны `0`.
