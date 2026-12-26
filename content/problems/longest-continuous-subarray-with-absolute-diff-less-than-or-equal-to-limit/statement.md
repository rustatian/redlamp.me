Даны Array целых чисел `nums` и целое число `limit`.

Верните *длину самого длинного непустого Subarray*, в котором модуль разности любых двух элементов не больше `limit`. Subarray состоит из соседних элементов Array.

Метод класса `Solution`: `def longestSubarray(self, nums: list[int], limit: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [8,2,4,7], limit = 4
<strong>Выход:</strong> 2
<strong>Пояснение:</strong> [2,4] и [4,7] подходят. В [8,2,4] разность 8 − 2 = 6, в [2,4,7] разность 7 − 2 = 5. Поэтому длина 3 и больше не подходит.
```

### Пример 2

```text
<strong>Вход:</strong> nums = [10,1,2,4,7,2], limit = 5
<strong>Выход:</strong> 4
<strong>Пояснение:</strong> Subarray [2,4,7,2] подходит: max − min = 7 − 2 = 5. Добавить слева 1 нельзя: 7 − 1 = 6.
```

### Пример 3

```text
<strong>Вход:</strong> nums = [4,2,2,2,4,4,2,2], limit = 0
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> при limit = 0 подходят только равные числа. Самый длинный Subarray [2,2,2], его длина 3.
```

### Ограничения

- <code>1 ≤ nums.length ≤ 10<sup>5</sup></code>
- <code>1 ≤ nums[i] ≤ 10<sup>9</sup></code>
- <code>0 ≤ limit ≤ 10<sup>9</sup></code>
