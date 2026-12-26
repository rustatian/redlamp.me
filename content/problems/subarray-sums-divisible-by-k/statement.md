Дан Array целых чисел `nums` и целое число `k`. Верните число непустых **Subarray**, сумма которых делится на `k`.

**Subarray** - это часть Array, элементы которой идут **подряд**.

Метод класса `Solution`: `def subarraysDivByK(self, nums: list[int], k: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [4,5,0,-2,-3,1], k = 5
<strong>Выход:</strong> 7
<strong>Пояснение:</strong> сумму, кратную k = 5, имеют 7 Subarray:
[4, 5, 0, -2, -3, 1], [5], [5, 0], [5, 0, -2, -3], [0], [0, -2, -3], [-2, -3]
```

### Пример 2

```text
<strong>Вход:</strong> nums = [5], k = 9
<strong>Выход:</strong> 0
```

### Ограничения

- <code>1 ≤ nums.length ≤ 3 · 10<sup>4</sup></code>
- <code>-10<sup>4</sup> ≤ nums[i] ≤ 10<sup>4</sup></code>
- <code>2 ≤ k ≤ 10<sup>4</sup></code>
