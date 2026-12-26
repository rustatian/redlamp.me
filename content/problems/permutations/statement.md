Дан Array `nums` из разных целых чисел. Верните все **Permutations** этого Array. Порядок в ответе **любой**.

Каждый результат Permutations содержит все элементы Array в одном из возможных порядков.

Метод класса `Solution`: `def permute(self, nums: list[int]) -> list[list[int]]`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> [[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]
```

### Пример 2

```text
<strong>Вход:</strong> nums = [0,1]
<strong>Выход:</strong> [[0,1],[1,0]]
```

### Пример 3

```text
<strong>Вход:</strong> nums = [1]
<strong>Выход:</strong> [[1]]
```

### Ограничения

- `1 ≤ nums.length ≤ 6`
- `-10 ≤ nums[i] ≤ 10`
- все числа в `nums` разные
