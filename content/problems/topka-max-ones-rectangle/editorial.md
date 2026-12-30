### Разбор примера 1

Для строки `r = 2` (`"11111"`) высоты непрерывных единиц вверх равны `heights = [3, 1, 3, 2, 2]`. Наибольший прямоугольник этой гистограммы имеет высоту `2` и ширину `3` (`столбцы 2..4`), площадь `6`.

::figure{id="ed-topka-max-ones"}

### Решение. Высоты по строкам + Stack гистограммы

1. Поддерживаем `heights = [0] * w`.
2. Для каждой строки обновляем `heights[c] = heights[c] + 1 if ch == '1' else 0`.
3. Запускаем монотонный `Stack` гистограммы с барьером `0` и обновляем `best`.

```python no-run
class Solution:
    def maxOnesRectangle(self, grid: list[str]) -> int:
        w = len(grid[0])
        heights = [0] * w
        best = 0
        for row in grid:
            for c, ch in enumerate(row):
                heights[c] = heights[c] + 1 if ch == "1" else 0
            st: list[int] = []
            for i in range(w + 1):
                val = heights[i] if i < w else 0
                while st and heights[st[-1]] >= val:
                    hh = heights[st.pop()]
                    left = st[-1] if st else -1
                    area = hh * (i - left - 1)
                    if area > best:
                        best = area
                st.append(i)
        return best
```

**Время:** O(h * w). **Дополнительная память:** O(w) на `heights` и `Stack`.

### Типичные ошибки

- **Не сбрасывать `heights[c] = 0` на нуле.** Единицы над нулём ошибочно объединятся с единицами под ним.
- **Считать площадь только на последней строке.** Лучший прямоугольник может закончиться на любой промежуточной строке.
- **Искать только квадраты вместо прямоугольников.** Ширина и высота могут быть разными (`3 * 2 = 6`).
