### Разбор примера 1

Со станции `0` по маршруту `0` доезжаем до `2` (`1` шаг), затем по маршруту `1` до `4` (`2` шага).

::figure{id="ed-topka-bucket-bfs"}

### Решение. Неявный BFS через корзины маршрутов

1. Если `s == t`, сразу выводим `0`.
2. Для каждой станции `v` запоминаем список маршрутов `station_routes[v]`.
3. В **BFS** на **Deque** храним `dist` по станциям и `used_route = bytearray(k)`.
4. Каждый маршрут просматриваем ровно один раз и сразу отмечаем `used_route[r] = 1`.

```python no-run
import sys
from collections import deque


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    k = int(data[1])
    s = int(data[2])
    t = int(data[3])
    pos = 4
    routes: list[list[int]] = []
    station_routes: list[list[int]] = [[] for _ in range(n)]
    for ri in range(k):
        ln = int(data[pos])
        pos += 1
        st_list = [int(x) for x in data[pos : pos + ln]]
        pos += ln
        routes.append(st_list)
        for v in st_list:
            station_routes[v].append(ri)

    if s == t:
        sys.stdout.write("0\n")
        return

    dist = [-1] * n
    used_route = bytearray(k)
    dist[s] = 0
    q = deque([s])
    while q:
        u = q.popleft()
        nd = dist[u] + 1
        for ri in station_routes[u]:
            if used_route[ri]:
                continue
            used_route[ri] = 1
            for v in routes[ri]:
                if dist[v] == -1:
                    if v == t:
                        sys.stdout.write(f"{nd}\n")
                        return
                    dist[v] = nd
                    q.append(v)
    sys.stdout.write("-1\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n + S), где `S` это сумма длин всех маршрутов. **Дополнительная память:** O(n + S).

### Типичные ошибки

- **Забыть флаг `used_route[ri]`.** Один маршрут длины `50 000` просмотрится `50 000` раз (`O(S^2)`).
- **Строить все пары `(u, v)` внутри каждого маршрута.** На одном большом маршруте это `2.5 * 10^9` рёбер.
- **Проверить пустоту `station_routes[s]` до `if s == t`.** При `s == t` ответ всегда `0`, даже если у `s` нет маршрутов.
