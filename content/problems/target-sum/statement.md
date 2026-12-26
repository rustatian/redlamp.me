Дан Array неотрицательных целых чисел `nums` и целое число `target`. Перед каждым числом нужно поставить знак `'+'` или `'-'` и сложить получившиеся числа.

Верните количество различных расстановок знаков, дающих в сумме ровно `target`.

Метод класса `Solution`: `def findTargetSumWays(self, nums: list[int], target: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,1,1,1,1], target = 3
<strong>Выход:</strong> 5
```

Пять способов поставить один минус и четыре плюса.

### Пример 2

```text
<strong>Вход:</strong> nums = [1], target = 1
<strong>Выход:</strong> 1
```

### Ограничения

- `1 ≤ nums.length ≤ 20`.
- `0 ≤ nums[i] ≤ 1000`.
- `0 ≤ sum(nums) ≤ 1000`.
- `−1000 ≤ target ≤ 1000`.
