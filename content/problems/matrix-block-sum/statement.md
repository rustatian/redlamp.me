Дана Matrix `mat` размера `m × n` и целое число `k`. Верните *Matrix* `answer`, *где каждое* `answer[i][j]` *это сумма всех элементов* `mat[r][c]`, *для которых*:

- `i − k ≤ r ≤ i + k`,
- `j − k ≤ c ≤ j + k`, и
- `(r, c)` это допустимая позиция в Matrix.

Метод класса `Solution`: `def matrixBlockSum(self, mat: list[list[int]], k: int) -> list[list[int]]`.

### Пример 1

```text
<strong>Вход:</strong> mat = [[1,2,3],[4,5,6],[7,8,9]], k = 1
<strong>Выход:</strong> [[12,21,16],[27,45,33],[24,39,28]]
```

### Пример 2

```text
<strong>Вход:</strong> mat = [[1,2,3],[4,5,6],[7,8,9]], k = 2
<strong>Выход:</strong> [[45,45,45],[45,45,45],[45,45,45]]
```

### Ограничения

- `m == mat.length`
- `n == mat[i].length`
- `1 ≤ m, n, k ≤ 100`
- `1 ≤ mat[i][j] ≤ 100`
