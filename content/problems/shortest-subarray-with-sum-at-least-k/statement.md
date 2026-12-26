Дан Array целых чисел `nums` и целое число `k`. Верните <em>длину самого короткого непустого **Subarray**</em> `nums`<em> с суммой не меньше </em>`k`. Если такого **Subarray** нет, верните `-1`.

**Subarray** - это **непрерывная** часть Array.

Метод класса `Solution`: `def shortestSubarray(self, nums: list[int], k: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1], k = 1
<strong>Выход:</strong> 1
```

### Пример 2

```text
<strong>Вход:</strong> nums = [1,2], k = 4
<strong>Выход:</strong> -1
```

### Пример 3

```text
<strong>Вход:</strong> nums = [2,-1,2], k = 3
<strong>Выход:</strong> 3
```

### Ограничения

- <code>1 ≤ nums.length ≤ 10<sup>5</sup></code>
- <code>−10<sup>5</sup> ≤ nums[i] ≤ 10<sup>5</sup></code>
- <code>1 ≤ k ≤ 10<sup>9</sup></code>
