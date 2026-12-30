### Разбор примера 1

Путь `1 -> 0 -> 2` имеет сумму `5 + 2 + 3 = 10`. Лист `3` с весом `-4` отбрасываем.

::figure{id="ed-tr1-maxp"}

### Решение. Subtree DP с двумя лучшими ветвями

1. Инициализируем `ans = val[0]` (чтобы не потерять отрицательный максимум).
2. В `reversed(order)` находим две наибольшие неотрицательные ветви `best1, best2` среди детей `u`.
3. Обновляем `ans = max(ans, val[u] + best1 + best2)` и `down[u] = val[u] + best1`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    val = [int(x) for x in data[1 : n + 1]]
    adj: list[list[int]] = [[] for _ in range(n)]
    pos = n + 1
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

    down = [0] * n
    ans = val[0]
    for u in reversed(order):
        best1 = 0
        best2 = 0
        for v in adj[u]:
            if v == parent[u]:
                continue
            cand = down[v]
            if cand > best1:
                best2 = best1
                best1 = cand
            elif cand > best2:
                best2 = cand
        down[u] = val[u] + best1
        total = val[u] + best1 + best2
        if total > ans:
            ans = total
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n). **Дополнительная память:** O(n).

### Типичные ошибки

- **Начинать с `ans = 0`.** На `val = [-5, -2, -7]` вернёт `0` вместо `-2`.
- **Объединять одну и ту же ветвь дважды.** Нужно брать двух **различных** детей `best1` и `best2`.
- **Писать рекурсивный DFS.** На цепочке из `15 000` вершин это вызовет `RecursionError`.
