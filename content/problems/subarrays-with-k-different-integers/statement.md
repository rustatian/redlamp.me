Дан Array целых чисел `nums` и целое число `k`. Верните <em>число **хороших Subarray** Array</em> `nums`.

**Хороший Array** - это Array, в котором ровно `k` разных целых чисел.

- Например, в `[1,2,3,1,2]` есть `3` разных целых числа: `1`, `2` и `3`.

**Subarray** - это **непрерывная** часть Array.

Метод класса `Solution`: `def subarraysWithKDistinct(self, nums: list[int], k: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,2,1,2,3], k = 2
<strong>Выход:</strong> 7
<strong>Пояснение:</strong> Ровно 2 разных целых числа есть в Subarray [1,2], [2,1], [1,2], [2,3], [1,2,1], [2,1,2], [1,2,1,2]
```

### Пример 2

```text
<strong>Вход:</strong> nums = [1,2,1,3,4], k = 3
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Ровно 3 разных целых числа есть в Subarray [1,2,1,3], [2,1,3], [1,3,4].
```

### Ограничения

- <code>1 ≤ nums.length ≤ 2 · 10<sup>4</sup></code>
- `1 ≤ nums[i], k ≤ nums.length`
