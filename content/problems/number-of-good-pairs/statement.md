Дан Array целых чисел `nums`. Верните количество **хороших пар**.

Пара `(i, j)` называется *хорошей*, если `nums[i] == nums[j]` и `i < j`.

Метод класса `Solution`: `def numIdenticalPairs(self, nums: list[int]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,2,3,1,1,3]
<strong>Выход:</strong> 4
<strong>Пояснение:</strong> Есть 4 хорошие пары: (0,3), (0,4), (3,4), (2,5). Индексы считают с нуля.
```

### Пример 2

```text
<strong>Вход:</strong> nums = [1,1,1,1]
<strong>Выход:</strong> 6
<strong>Пояснение:</strong> Каждая пара в этом Array хорошая.
```

### Пример 3

```text
<strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> 0
```

### Ограничения

- `1 ≤ nums.length ≤ 100`
- `1 ≤ nums[i] ≤ 100`
