Дан Array чисел `nums`. В нём могут быть повторы. Верните все возможные **различные** Permutations. Порядок в ответе **любой**.

Метод класса `Solution`: `def permuteUnique(self, nums: list[int]) -> list[list[int]]`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,1,2]
<strong>Выход:</strong> [[1,1,2],[1,2,1],[2,1,1]]
```

### Пример 2

```text
<strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> [[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]
```

### Ограничения

- `1 ≤ nums.length ≤ 8`
- `-10 ≤ nums[i] ≤ 10`
