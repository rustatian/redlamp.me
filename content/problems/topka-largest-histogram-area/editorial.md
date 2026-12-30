### Разбор примера 1

Для `heights = [2, 1, 5, 6, 2, 3]` столбцы высотой `5` и `6` образуют прямоугольник ширины `2` и высоты `5`, площадь `10`.

::figure{id="ed-topka-hist-area"}

### Решение. Однопроходный монотонный Stack

1. Идём `i = 0..n` (при `i == n` подставляем барьер `val = 0`).
2. Пока `st` не пуст и `heights[st[-1]] >= val`, снимаем индекс `idx = st.pop()`.
3. Его правая граница `i`, левая `st[-1]` (или `-1`), ширина `i - left - 1`, площадь `heights[idx] * (i - left - 1)`.
4. Кладём `i` в `st`.

```python no-run
class Solution:
    def maxHistogramArea(self, heights: list[int]) -> int:
        n = len(heights)
        st: list[int] = []
        best = 0
        for i in range(n + 1):
            val = heights[i] if i < n else 0
            while st and heights[st[-1]] >= val:
                hh = heights[st.pop()]
                left = st[-1] if st else -1
                area = hh * (i - left - 1)
                if area > best:
                    best = area
            st.append(i)
        return best
```

**Время:** O(n). **Дополнительная память:** O(n) на `Stack`.

### Типичные ошибки

- **Забыть барьер `0` на шаге `i == n`.** Возрастающий хвост останется в `Stack` и его площади не проверятся.
- **Считать левую границу как `idx - 1` вместо `st[-1]`.** Левее `idx` могли уже быть сняты более высокие столбцы, их тоже нужно включить в ширину!
- **Не учитывать нулевые высоты.** При `heights = [0, 0]` ответ `0`, поэтому `best` начинается с `0`.
