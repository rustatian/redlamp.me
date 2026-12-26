Дан Array целых чисел `nums` и целое число `k`. Найдите длину самой длинной **строго возрастающей** Subsequence списка `nums`, в которой разность любых двух соседних элементов не превышает `k`.

Метод класса `Solution`: `def lengthOfLIS(self, nums: list[int], k: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [4,2,1,4,3,4,5,8,15], k = 3
<strong>Выход:</strong> 5
```

Подходит `[1, 3, 4, 5, 8]` (разности 2, 1, 1, 3 ≤ 3).

### Пример 2

```text
<strong>Вход:</strong> nums = [7,4,5,1,8,12,4,7], k = 5
<strong>Выход:</strong> 4
```

Подходит `[4, 5, 8, 12]`.

### Пример 3

```text
<strong>Вход:</strong> nums = [1,5], k = 1
<strong>Выход:</strong> 1
```

### Ограничения

- <code>1 ≤ nums.length ≤ 10<sup>5</sup></code>.
- <code>1 ≤ nums[i], k ≤ 10<sup>5</sup></code>.
