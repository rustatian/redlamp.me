Дан Array целых чисел `nums` и целое число `k`. Верните *общее число Subarray, сумма которых равна* `k`.

Subarray это **непустая** последовательность соседних элементов Array.

Метод класса `Solution`: `def subarraySum(self, nums: list[int], k: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,1,1], k = 2
<strong>Выход:</strong> 2
```

### Пример 2

```text
<strong>Вход:</strong> nums = [1,2,3], k = 3
<strong>Выход:</strong> 2
```

### Ограничения

- <code>1 ≤ nums.length ≤ 2 · 10<sup>4</sup></code>
- `-1000 ≤ nums[i] ≤ 1000`
- <code>-10<sup>7</sup> ≤ k ≤ 10<sup>7</sup></code>
