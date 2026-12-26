Дан Array целых чисел `nums`. Верните все тройки `[nums[i], nums[j], nums[k]]`, для которых `i != j`, `i != k`, `j != k` и `nums[i] + nums[j] + nums[k] == 0`.

В ответе не должно быть одинаковых троек.

Метод класса `Solution`: `def threeSum(self, nums: list[int]) -> list[list[int]]`.

### Пример 1

```text
<strong>Вход:</strong> nums = [-1,0,1,2,-1,-4]
<strong>Выход:</strong> [[-1,-1,2],[-1,0,1]]
<strong>Пояснение:</strong>
nums[0] + nums[1] + nums[2] = (-1) + 0 + 1 = 0.
nums[1] + nums[2] + nums[4] = 0 + 1 + (-1) = 0.
nums[0] + nums[3] + nums[4] = (-1) + 2 + (-1) = 0.
Различные тройки: [-1,0,1] и [-1,-1,2].
Порядок троек в ответе и порядок чисел в тройке не важен.
```

### Пример 2

```text
<strong>Вход:</strong> nums = [0,1,1]
<strong>Выход:</strong> []
<strong>Пояснение:</strong> Единственная возможная тройка не даёт в сумме 0.
```

### Пример 3

```text
<strong>Вход:</strong> nums = [0,0,0]
<strong>Выход:</strong> [[0,0,0]]
<strong>Пояснение:</strong> Единственная возможная тройка даёт в сумме 0.
```

### Ограничения

- `3 ≤ nums.length ≤ 3000`
- <code>-10<sup>5</sup> ≤ nums[i] ≤ 10<sup>5</sup></code>
