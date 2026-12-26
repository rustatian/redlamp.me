Дана Matrix `grid` размера `m × n`. Её числа не возрастают и в каждом ряду, и в каждом столбце. Верните <em>количество **отрицательных** чисел в</em> `grid`.

Метод класса `Solution`: `def countNegatives(self, grid: list[list[int]]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> grid = [[4,3,2,-1],[3,2,1,-1],[1,1,-1,-2],[-1,-1,-2,-3]]
<strong>Выход:</strong> 8
<strong>Пояснение:</strong> В Matrix 8 отрицательных чисел.
```

### Пример 2

```text
<strong>Вход:</strong> grid = [[3,2],[1,0]]
<strong>Выход:</strong> 0
```

### Ограничения

- `m == grid.length`
- `n == grid[i].length`
- `1 ≤ m, n ≤ 100`
- `-100 ≤ grid[i][j] ≤ 100`

**Дополнительный вопрос:** можете ли вы решить задачу за `O(n + m)`?
