Дан **круговой Array** целых чисел `nums` длины `n`. Верните <em>наибольшую возможную сумму непустого **Subarray**</em> `nums`.

**Круговой Array** - это Array, у которого конец соединён с началом. Строже: следующий элемент после `nums[i]` - это `nums[(i + 1) % n]`, а предыдущий элемент перед `nums[i]` - это `nums[(i − 1 + n) % n]`.

**Subarray** может взять каждый элемент Array `nums` не больше одного раза. Строже: для Subarray `nums[i], nums[i + 1], ..., nums[j]` нет таких `i ≤ k1`, `k2 ≤ j`, что `k1 % n == k2 % n`.

Метод класса `Solution`: `def maxSubarraySumCircular(self, nums: list[int]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,-2,3,-2]
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Subarray [3] имеет наибольшую сумму 3.
```

### Пример 2

```text
<strong>Вход:</strong> nums = [5,-3,5]
<strong>Выход:</strong> 10
<strong>Пояснение:</strong> Subarray [5,5] имеет наибольшую сумму 5 + 5 = 10.
```

### Пример 3

```text
<strong>Вход:</strong> nums = [-3,-2,-3]
<strong>Выход:</strong> -2
<strong>Пояснение:</strong> Subarray [-2] имеет наибольшую сумму -2.
```

### Ограничения

- `n == nums.length`
- <code>1 ≤ n ≤ 3 · 10<sup>4</sup></code>
- <code>−3 · 10<sup>4</sup> ≤ nums[i] ≤ 3 · 10<sup>4</sup></code>
