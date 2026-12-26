Дан Array целых чисел `nums`. Верните новый список `counts` той же длины, где `counts[i]` равно количеству элементов справа от индекса `i`, которые **строго меньше** `nums[i]`.

Метод класса `Solution`: `def countSmaller(self, nums: list[int]) -> list[int]`.

### Пример 1

```text
<strong>Вход:</strong> nums = [5,2,6,1]
<strong>Выход:</strong> [2,1,1,0]
```

Справа от 5 два меньших числа (2 и 1), справа от 2 одно (1), справа от 6 одно (1), справа от 1 ни одного.

### Пример 2

```text
<strong>Вход:</strong> nums = [-1]
<strong>Выход:</strong> [0]
```

### Пример 3

```text
<strong>Вход:</strong> nums = [-1,-1]
<strong>Выход:</strong> [0,0]
```

### Ограничения

- <code>1 ≤ nums.length ≤ 10<sup>5</sup></code>.
- <code>−10<sup>4</sup> ≤ nums[i] ≤ 10<sup>4</sup></code>.
