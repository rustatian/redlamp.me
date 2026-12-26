Дан Array целых чисел `nums`. В нём могут быть повторы. Верните *все различные Subsets* этого Array, включая пустой.

В ответе **не должно** быть одинаковых Subsets. Порядок в ответе **любой**.

Метод класса `Solution`: `def subsetsWithDup(self, nums: list[int]) -> list[list[int]]`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,2,2]
<strong>Выход:</strong> [[],[1],[1,2],[1,2,2],[2],[2,2]]
```

### Пример 2

```text
<strong>Вход:</strong> nums = [0]
<strong>Выход:</strong> [[],[0]]
```

### Ограничения

- `1 ≤ nums.length ≤ 10`
- `-10 ≤ nums[i] ≤ 10`
