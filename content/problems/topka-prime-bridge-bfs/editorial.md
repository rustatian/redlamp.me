### Разбор примера 2

Для `[6, 15, 35, 77]` строим вёдра по простым делителям:

- `2`: `[0]`
- `3`: `[0, 1]`
- `5`: `[1, 2]`
- `7`: `[2, 3]`
- `11`: `[3]`

BFS начинает с позиции `0` (`dist[0] = 0`), раскрывает ведро `3` -> достигает позиции `1` (`dist[1] = 1`), затем ведро `5` -> достигает позиции `2` (`dist[2] = 2`), затем ведро `7` -> достигает цели `3` (`dist[3] = 3`).

::figure{id="ed-topka-prime-bfs"}

### Решение. BFS по вёдрам простых делителей с used_prime

1. Если `n == 1`, сразу выводим `0`.
2. Строим `spf` до `max(a)`. Для каждого `i` извлекаем уникальные простые делители `p` числа `a[i]`, записываем их в `primes_of[i]` и добавляем индекс `i` в `buckets[p]`.
3. Запускаем BFS от `0` с очередью `deque([0])` и списком расстояний `dist`.
4. Храним `used_prime` (флаги для каждого простого `p`): когда впервые встречаем `p`, ставим флаг и один раз обходим `buckets[p]`, обновляя все ещё непосещённые вершины `u`.

```python no-run
import math
import sys
from collections import defaultdict, deque


def solve(a: list[int]) -> int:
    n = len(a)
    if n == 1:
        return 0
    limit = max(a)
    spf = list(range(limit + 1))
    for p in range(2, math.isqrt(limit) + 1):
        if spf[p] == p:
            for m in range(p * p, limit + 1, p):
                if spf[m] == m:
                    spf[m] = p

    buckets: dict[int, list[int]] = defaultdict(list)
    primes_of: list[list[int]] = [[] for _ in range(n)]
    for i, val in enumerate(a):
        x = val
        while x > 1:
            p = spf[x]
            primes_of[i].append(p)
            buckets[p].append(i)
            while x % p == 0:
                x //= p

    dist = [-1] * n
    dist[0] = 0
    used_prime: set[int] = set()
    q = deque([0])
    while q:
        v = q.popleft()
        for p in primes_of[v]:
            if p in used_prime:
                continue
            used_prime.add(p)
            for u in buckets[p]:
                if dist[u] == -1:
                    dist[u] = dist[v] + 1
                    if u == n - 1:
                        return dist[u]
                    q.append(u)
    return -1


data = sys.stdin.read().split()
n = int(data[0])
arr = [int(x) for x in data[1 : n + 1]]
print(solve(arr))
```

**Время:** O(M log log M + n log M), где `M = max(a)`. **Дополнительная память:** O(M + n log M) для `spf` и вёдер.

### Типичные ошибки

- **Забыть `used_prime`.** Если во входе `50 000` чётных чисел, алгоритм без `used_prime` просмотрит ведро `buckets[2]` `50 000` раз и получит таймаут.
- **Сделать `return 0` после `a[0] == 1` при `n > 1`.** При `n == 1` мы уже в цели (`0` шагов), а при `n > 1` из единицы нельзя сделать ни одного шага (`-1`).
