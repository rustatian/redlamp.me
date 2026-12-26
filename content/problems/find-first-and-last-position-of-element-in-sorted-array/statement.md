Дан Array целых чисел `nums`, упорядоченный по неубыванию (каждое следующее число не меньше предыдущего). Найдите начальную и конечную позиции заданного числа `target`.

Если `target` нет в Array, верните `[-1, -1]`.

Нужен алгоритм со временем `O(log n)`.

Метод класса `Solution`: `def searchRange(self, nums: list[int], target: int) -> list[int]`.

### Пример 1

```text
<strong>Вход:</strong> nums = [5,7,7,8,8,10], target = 8
<strong>Выход:</strong> [3,4]
```

### Пример 2

```text
<strong>Вход:</strong> nums = [5,7,7,8,8,10], target = 6
<strong>Выход:</strong> [-1,-1]
```

### Пример 3

```text
<strong>Вход:</strong> nums = [], target = 0
<strong>Выход:</strong> [-1,-1]
```

### Ограничения

- <code>0 ≤ nums.length ≤ 10<sup>5</sup></code>
- <code>-10<sup>9</sup> ≤ nums[i] ≤ 10<sup>9</sup></code>
- `nums` упорядочен по неубыванию
- <code>-10<sup>9</sup> ≤ target ≤ 10<sup>9</sup></code>
