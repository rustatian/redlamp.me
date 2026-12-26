Дан Array целых неотрицательных чисел `nums`. Нужно разбить все его элементы на два непустых списка `A` и `B` так, чтобы их средние арифметические были равны (`average(A) == average(B)`).

Верните `True`, если такое разбиение существует, и `False` иначе.

Метод класса `Solution`: `def splitArraySameAverage(self, nums: list[int]) -> bool`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,2,3,4,5,6,7,8]
<strong>Выход:</strong> True
```

Можно разбить на `[1, 4, 5, 8]` и `[2, 3, 6, 7]`: среднее в обеих частях равно 4,5.

### Пример 2

```text
<strong>Вход:</strong> nums = [3,1]
<strong>Выход:</strong> False
```

### Ограничения

- `1 ≤ nums.length ≤ 30`.
- <code>0 ≤ nums[i] ≤ 10<sup>4</sup></code>.
