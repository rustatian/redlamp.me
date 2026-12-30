### Разбор примера 1

Для `k = 2` в дереве `[0-1, 0-2, 1-3, 1-4]`:

- Центроид `1` (`comp = 5`): ветви `{0, 2}` (расстояния `1, 2`), `{3}` (`1`), `{4}` (`1`).
- Пары через `1`: `(2, 1)` (`+1`), `(3, 0)` (`+1`), `(4, 0)` (`+1`), `(4, 3)` (`+1`) -> итого `4`.

::figure{id="ed-tr3-pairs"}

### Решение. Итеративный Centroid Decomposition

1. В `tasks` храним старт очередной живой компоненты; если её размер `comp_sz <= k`, сразу пропускаем.
2. Находим центроид `c` (все части `<= comp_sz // 2`).
3. Инициализируем `cnt = {0: 1}`. Для каждого живого соседа `nb` собираем расстояния `d <= k`, сначала суммируем `cnt.get(k - d, 0)`, потом добавляем `dists` в `cnt`.
4. Помечаем `removed[c] = 1` и добавляем живых соседей `c` в `tasks`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    k = int(data[1])
    adj: list[list[int]] = [[] for _ in range(n)]
    pos = 2
    for _ in range(n - 1):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        adj[v].append(u)

    removed = bytearray(n)
    parent = [-1] * n
    sub = [0] * n
    tasks = [0]
    total = 0
    while tasks:
        start = tasks.pop()
        order = [start]
        parent[start] = -1
        for u in order:
            sub[u] = 1
            for v in adj[u]:
                if v != parent[u] and not removed[v]:
                    parent[v] = u
                    order.append(v)
        comp_sz = len(order)
        if comp_sz <= k:
            continue
        half = comp_sz // 2
        c = start
        for u in reversed(order):
            p = parent[u]
            if p != -1:
                sub[p] += sub[u]
            mx = comp_sz - sub[u]
            for v in adj[u]:
                if v != p and not removed[v] and sub[v] > mx:
                    mx = sub[v]
            if mx <= half:
                c = u

        cnt: dict[int, int] = {0: 1}
        for nb in adj[c]:
            if removed[nb]:
                continue
            br = [(nb, c, 1)]
            dists: list[int] = []
            while br:
                u, pu, d = br.pop()
                if d <= k:
                    dists.append(d)
                    for v in adj[u]:
                        if v != pu and not removed[v]:
                            br.append((v, u, d + 1))
            for d in dists:
                total += cnt.get(k - d, 0)
            for d in dists:
                cnt[d] = cnt.get(d, 0) + 1

        removed[c] = 1
        for nb in adj[c]:
            if not removed[nb]:
                tasks.append(nb)
    sys.stdout.write(f"{total}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n log n) в среднем. **Дополнительная память:** O(n).

### Типичные ошибки

- **Обновлять `cnt[d]` до подсчёта `cnt.get(k - d, 0)`.** Тогда посчитаются пути, входящие и выходящие из одной и той же ветви.
- **Забыть `cnt = {0: 1}`.** Тогда потеряются пути, один конец которых равен самому центроиду `c`.
- **Забыть условие `not removed[v]`.** Без него обход уйдёт в уже обработанные уровни.
