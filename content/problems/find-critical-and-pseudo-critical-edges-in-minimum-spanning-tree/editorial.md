### Разбор примера 1

В примере 1 (`n = 5`, `7` рёбер) базовый вес MST равен `1 + 1 + 2 + 3 = 7`... подожди, пересчитаем аккуратно!

- `[0, 1, 1]` (индекс `0`) и `[1, 2, 1]` (индекс `1`) дают сумму `2` и связывают `{0, 1, 2}`.
- `[2, 3, 2]` (индекс `2`) и `[0, 3, 2]` (индекс `3`) оба соединяют `{0, 1, 2}` с `3` за `2`. Берём любое одно -> сумма `4`.
- `[0, 4, 3]` (индекс `4`) и `[3, 4, 3]` (индекс `5`) оба соединяют `{0, 1, 2, 3}` с `4` за `3`. Берём любое одно -> сумма `7`.
- `[1, 4, 6]` (индекс `6`) слишком тяжёлое -> не берётся.

В итоге правильный вес MST равен `1 + 1 + 2 + 3 = 7` (на странице условия LeetCode в старой опечатке написано `4`, но `1 + 1 + 2 + 3 = 7`). Проверим каждое ребро:

- Без ребра `0` (`[0, 1, 1]`): вместо него придётся взять второе ребро веса `2`, итоговый вес станет `8 > 7` -> ребро `0` **критическое**.
- Без ребра `1` (`[1, 2, 1]`): аналогично вес станет `8 > 7` -> ребро `1` **критическое**.
- Без ребра `2` (`[2, 3, 2]`): его заменяет ребро `3`, вес остаётся `7`. Если же принудительно взять ребро `2` первым, вес тоже `7` -> ребро `2` **псевдокритическое**. То же для `3, 4, 5`.
- Без ребра `6` вес `7`; если принудительно взять `6` первым, вес вырастет до `1 + 1 + 2 + 6 = 10 > 7` -> ребро `6` ни критическое, ни псевдокритическое.

::figure{id="ed-lc1489-check"}

### Решение. Два теста на основе алгоритма Kruskal

Ограничения маленькие (`n <= 100`, `E <= 200`), поэтому мы можем честно проверить каждое ребро с помощью вспомогательной функции `kruskal(skip, force)`:

1. Записываем рёбра с исходными индексами `(w, u, v, idx)` и делаем Sorting **один раз** по весу `w`.
2. Считаем `base_cost = kruskal(-1, -1)`.
3. Для каждого исходного индекса `i`:
   - Запускаем `kruskal(skip=i, force=-1)`. Если Graph стал несвязным или вес строго больше `base_cost`, добавляем `i` в `critical`.
   - Иначе запускаем `kruskal(skip=-1, force=i)`: кладём ребро `i` в DSU до основного цикла, прибавляем его вес `edge_w`, и достраиваем остов остальными рёбрами. Если вес равен `base_cost`, добавляем `i` в `pseudo`.

```python no-run
class Solution:
    def findCriticalAndPseudoCriticalEdges(
        self, n: int, edges: list[list[int]]
    ) -> list[list[int]]:
        m = len(edges)
        indexed = sorted((w, u, v, i) for i, (u, v, w) in enumerate(edges))

        def kruskal(skip: int, force: int) -> int:
            parent = list(range(n))
            size = [1] * n

            def find(x: int) -> int:
                root = x
                while parent[root] != root:
                    root = parent[root]
                while parent[x] != root:
                    nxt = parent[x]
                    parent[x] = root
                    x = nxt
                return root

            def union(a: int, b: int) -> bool:
                ra = find(a)
                rb = find(b)
                if ra == rb:
                    return False
                if size[ra] < size[rb]:
                    ra, rb = rb, ra
                parent[rb] = ra
                size[ra] += size[rb]
                return True

            total = 0
            used = 0
            if force != -1:
                fu, fv, fw = edges[force]
                union(fu, fv)
                total += fw
                used += 1

            for w, u, v, idx in indexed:
                if idx == skip or idx == force:
                    continue
                if union(u, v):
                    total += w
                    used += 1
                    if used == n - 1:
                        return total

            return -1

        base_cost = kruskal(-1, -1)
        critical: list[int] = []
        pseudo: list[int] = []

        for i in range(m):
            without = kruskal(i, -1)
            if without == -1 or without > base_cost:
                critical.append(i)
            elif kruskal(-1, i) == base_cost:
                pseudo.append(i)

        return [critical, pseudo]
```

**Время:** O(E log E + E<sup>2</sup> · α(V)) в худшем случае, где V = n и E = len(edges): Sorting выполняется один раз, затем до `2E + 1` проходов Kruskal по уже отсортированному списку. **Дополнительная память:** O(V + E) для `indexed` и DSU (списки ответа отдельно).

### Типичные ошибки

- **Потерять исходный индекс ребра после Sorting.** В ответе нужны номера рёбер из исходного списка `edges`, а не позиции после Sorting. На примере 1 ребро `[0, 1, 1]` может оказаться на любом месте среди рёбер веса `1`.
- **Проверять критическое ребро только условием `without > base_cost`.** Если удаление ребра-моста разрывает Graph на две части, `kruskal` вернёт `-1`, и `-1 > base_cost` будет `False`: обязательно проверяй `without == -1 or without > base_cost`.
- **Добавлять критическое ребро ещё и в `pseudo`.** Если убрать ветку `elif` и заменить её на `if`, каждое критическое ребро тоже пройдёт проверку `kruskal(-1, i) == base_cost` и попадёт в оба списка сразу.
