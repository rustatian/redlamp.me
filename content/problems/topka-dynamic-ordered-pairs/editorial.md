### Разбор примера 1

- Старт: `5` компонент по `1` -> `ordered = 5`.
- `(0, 1)`: `5 + 2 * 1 * 1 = 7`.
- `(2, 3)`: `7 + 2 * 1 * 1 = 9`.
- `(1, 2)`: `9 + 2 * 2 * 2 = 17` (`4^2 + 1^2 = 17`).
- `(0, 3)`: уже вместе -> `17`.

::figure{id="ed-topka-ord-pairs"}

### Решение. Формула прироста 2 * a * b

1. Начинаем с `ordered = n`.
2. При каждом слиянии корней `ru != rv` прибавляем `2 * size[ru] * size[rv]`.
3. Объединяем через **Union by Size** и добавляем `ordered` в ответ.

```python no-run
class Solution:
    def orderedPairsAfterEdges(self, n: int, edges: list[list[int]]) -> list[int]:
        parent = list(range(n))
        size = [1] * n
        ordered = n

        def find(x: int) -> int:
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        ans: list[int] = []
        for u, v in edges:
            ru, rv = find(u), find(v)
            if ru != rv:
                ordered += 2 * size[ru] * size[rv]
                if size[ru] < size[rv]:
                    ru, rv = rv, ru
                parent[rv] = ru
                size[ru] += size[rv]
            ans.append(ordered)
        return ans
```

**Время:** O(n + m * alpha(n)). **Дополнительная память:** O(n) на `parent` и `size`.

### Типичные ошибки

- **Прибавлять `a * b` вместо `2 * a * b`.** В условии считаются упорядоченные пары `(u, v)` и `(v, u)`.
- **Начинать с `ordered = 0` вместо `n`.** Пары нулевой длины `(u, u)` входят в ответ.
- **Обновлять `ordered` после `size[ru] += size[rv]`.** Сначала вычисли прирост, потом меняй `size`.
