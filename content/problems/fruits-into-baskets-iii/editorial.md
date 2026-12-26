### Почему линейный поиск корзин не успевает

Наивное решение для каждого фрукта просматривает корзины слева направо с индекса \(0\), пока не найдёт первую свободную корзину \(\ge f\), и обнуляет её. Если в начале стоят маленькие корзины, а крупные в самом конце, каждый из \(n = 10^5\) фруктов проверит почти весь список: до \(n^2 / 2 \approx 5 \cdot 10^9\) сравнений.

### Пропускаем целые блоки по максимуму (Square Root Decomposition)

Разобьём корзины на блоки длины \(B = \max(1, \text{isqrt}(n))\) и для каждого блока `blk` сохраним максимум `b_max[blk]` среди его свободных корзин. Разберём пример для \(n = 4\) (\(B = \text{isqrt}(4) = 2\)): `fruits = [4, 2, 5, 3]`, `baskets = [3, 5, 4, 2]`, `b_max = [5, 4]`. Для фрукта \(4\) проверяем блок \(0\): \(5 \ge 4\), находим корзину \(1\) (вместимость \(5\)), обнуляем её и пересчитываем `b_max[0] = 3`. Фрукт \(2\) занимает корзину \(0\) (`b_max[0] = 0`), фрукт \(5\) не помещается нигде (`unplaced = 1`), а фрукт \(3\) пропускает блок \(0\) за одно сравнение и занимает корзину \(2\) в блоке \(1\).

Если же `b_max[blk] < f`, то во всём блоке нет ни одной подходящей корзины, и мы пропускаем сразу \(B\) элементов за O(1). На один фрукт просматриваем не больше \(\lceil n / B \rceil\) блоков и заходим ровно в один блок длины \(B\), затем за O(B) пересчитываем его максимум.

::figure{id="ed-fruits3-sqrt"}

```python no-run
from math import isqrt


class Solution:
    def numOfUnplacedFruits(self, fruits: list[int], baskets: list[int]) -> int:
        n = len(baskets)
        b = max(1, isqrt(n))
        b_max = [max(baskets[i : i + b]) for i in range(0, n, b)]
        unplaced = 0
        for f in fruits:
            placed = False
            for blk, mx in enumerate(b_max):
                if mx < f:
                    continue
                start = blk * b
                end = min(n, start + b)
                for j in range(start, end):
                    if baskets[j] >= f:
                        baskets[j] = 0
                        b_max[blk] = max(baskets[start:end])
                        placed = True
                        break
                if placed:
                    break
            if not placed:
                unplaced += 1
        return unplaced
```

**Время:** O(n √n) - до O(√n) проверок блоков и один проход по блоку длины √n на каждый фрукт. **Дополнительная память:** O(√n) для списка максимумов `b_max`.
