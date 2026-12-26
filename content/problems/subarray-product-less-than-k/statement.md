Дан Array целых чисел `nums` и целое число `k`.

Верните число непрерывных Subarray, в которых **произведение** всех элементов **Subarray** **строго меньше** `k`.

Метод класса `Solution`: `def numSubarrayProductLessThanK(self, nums: list[int], k: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [10,5,2,6], k = 100
<strong>Выход:</strong> 8
<strong>Пояснение:</strong> Произведение меньше 100 у 8 Subarray:
[10], [5], [2], [6], [10, 5], [5, 2], [2, 6], [5, 2, 6]
Subarray [10, 5, 2] не подходит: его произведение 100 не строго меньше k.
```

### Пример 2

```text
<strong>Вход:</strong> nums = [1,2,3], k = 0
<strong>Выход:</strong> 0
```

### Ограничения

- <code>1 ≤ nums.length ≤ 3 · 10<sup>4</sup></code>
- `1 ≤ nums[i] ≤ 1000`
- <code>0 ≤ k ≤ 10<sup>6</sup></code>
