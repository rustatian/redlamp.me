### Разбор примера 1

Путь `0('a') -> 1('b') -> 3('c')` содержит `"abc"` как **Subsequence**.

::figure{id="ed-tr1-subseq"}

### Решение. Subtree DP для префиксов up и суффиксов down

1. Строим `order` через **BFS** от корня `0`.
2. В `reversed(order)` ведём `best_up` и `best_down` по уже обработанным детям вершины `u`.
3. Для каждого ребёнка `v` проверяем обе склейки через `u`: `best_up + mid1 + down[v] >= m` и `up[v] + mid2 + best_down >= m`, затем обновляем `best_up` и `best_down`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    chars = data[1]
    target = data[2]
    m = len(target)
    adj: list[list[int]] = [[] for _ in range(n)]
    pos = 3
    for _ in range(n - 1):
        u = int(data[pos])
        v = int(data[pos + 1])
        pos += 2
        adj[u].append(v)
        adj[v].append(u)

    parent = [-1] * n
    order = [0]
    for u in order:
        for v in adj[u]:
            if v == parent[u]:
                continue
            parent[v] = u
            order.append(v)

    up = [0] * n
    down = [0] * n
    for u in reversed(order):
        ch = chars[u]
        best_up = 0
        best_down = 0
        for v in adj[u]:
            if v == parent[u]:
                continue
            mid1 = 1 if (best_up < m and ch == target[best_up]) else 0
            if best_up + mid1 + down[v] >= m:
                sys.stdout.write("YES\n")
                return
            mid2 = 1 if (up[v] < m and ch == target[up[v]]) else 0
            if up[v] + mid2 + best_down >= m:
                sys.stdout.write("YES\n")
                return
            if up[v] > best_up:
                best_up = up[v]
            if down[v] > best_down:
                best_down = down[v]
        add_up = 1 if (best_up < m and ch == target[best_up]) else 0
        add_down = 1 if (best_down < m and ch == target[m - 1 - best_down]) else 0
        up[u] = best_up + add_up
        down[u] = best_down + add_down
        if up[u] >= m or down[u] >= m:
            sys.stdout.write("YES\n")
            return
    sys.stdout.write("NO\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n). **Дополнительная память:** O(n).

### Типичные ошибки

- **Проверять только `(best_up, u, down[v])` и забыть `(up[v], u, best_down)`.** Путь может идти в любом направлении между двумя детьми.
- **Считать `mid = 1` когда `ch == target[best_up]` без проверки `best_up < m`.** При `best_up == m` возникнет `IndexError`.
- **Обновить `best_up` раньше проверки склейки с ребёнком `v`.** Тогда вершина `v` склеится сама с собой.
