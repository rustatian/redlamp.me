Дан Array целых неотрицательных чисел `nums`. Выберите две (возможно пустые и возможно пересекающиеся) Subsequence списка `nums`, посчитайте их побитовые XOR `X` и `Y` (для пустой Subsequence XOR равен `0`) и верните наибольшее возможное значение `X ^ Y`.

Метод класса `Solution`: `def maxXorSubsequences(self, nums: list[int]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> 3
```

Например, [1, 2] (XOR = 3) и [] (XOR = 0) дают 3 ^ 0 = 3.

### Пример 2

```text
<strong>Вход:</strong> nums = [5,2]
<strong>Выход:</strong> 7
```

[5] и [2] дают 5 ^ 2 = 7.

### Ограничения

- <code>2 ≤ nums.length ≤ 10<sup>5</sup></code>.
- <code>0 ≤ nums[i] ≤ 10<sup>9</sup></code>.
