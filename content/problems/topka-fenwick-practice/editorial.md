### Разбор примера 1

- `[1, 2, 5]` -> `[0, 5, 0, 0, 0]`.
- `[1, 4, -2]` -> `[0, 5, 0, -2, 0]`.
- `[2, 1, 4]` -> `5 + (-2) = 3`.
- `[2, 2, 3]` -> `5`.

::figure{id="ed-tr2-bit"}

### Решение. 1-индексированный Fenwick Tree (BIT)

1. `add(idx, delta)`: пока `i <= n`, прибавляем `delta` в `bit[i]` и делаем `i += i & -i`.
2. `prefix(idx)`: пока `i > 0`, прибавляем `bit[i]` и делаем `i -= i & -i`.
3. `range_sum(l, r) = prefix(r) - prefix(l - 1)`.

```python no-run
class Fenwick:
    def __init__(self, n: int) -> None:
        self.n = n
        self.bit = [0] * (n + 1)

    def add(self, idx: int, delta: int) -> None:
        i = idx
        n = self.n
        bit = self.bit
        while i <= n:
            bit[i] += delta
            i += i & -i

    def prefix(self, idx: int) -> int:
        s = 0
        i = idx
        bit = self.bit
        while i > 0:
            s += bit[i]
            i -= i & -i
        return s


class Solution:
    def fenwickProcess(self, n: int, ops: list[list[int]]) -> list[int]:
        fw = Fenwick(n)
        ans: list[int] = []
        for op, a, b in ops:
            if op == 1:
                fw.add(a, b)
            else:
                ans.append(fw.prefix(b) - fw.prefix(a - 1))
        return ans
```

**Время:** O(q log n). **Дополнительная память:** O(n).

### Типичные ошибки

- **Использовать 0-индексацию.** При `i = 0` выражение `i & -i` равно `0`, и цикл зависнет навсегда.
- **Считать `prefix(r) - prefix(l)`.** Тогда потеряется элемент в точке `l`.
- **Выделить `bit = [0] * n` вместо `n + 1`.** Индекс `n` вызовет `IndexError`.
