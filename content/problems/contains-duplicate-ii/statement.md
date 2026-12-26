Дан Array целых чисел `nums` и целое число `k`. Верните `True`, если в Array есть два **разных индекса** `i` и `j`, для которых `nums[i] == nums[j]` и `abs(i - j) ≤ k`. Иначе верните `False`.

Метод класса `Solution`: `def containsNearbyDuplicate(self, nums: list[int], k: int) -> bool`.

### Пример 1

```text
Вход: nums = [1,2,3,1], k = 3
Выход: True
```

### Пример 2

```text
Вход: nums = [1,0,1,1], k = 1
Выход: True
```

### Пример 3

```text
Вход: nums = [1,2,3,1,2,3], k = 2
Выход: False
```

### Ограничения

- <code>1 ≤ nums.length ≤ 10<sup>5</sup></code>
- <code>−10<sup>9</sup> ≤ nums[i] ≤ 10<sup>9</sup></code>
- <code>0 ≤ k ≤ 10<sup>5</sup></code>
