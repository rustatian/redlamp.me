Дан упорядоченный Array из разных целых чисел и число `target`. Если `target` есть в Array, верните его индекс. Если нет, верните индекс, на котором он стоял бы после вставки с сохранением порядка.

Нужен алгоритм со временем `O(log n)`.

Метод класса `Solution`: `def searchInsert(self, nums: list[int], target: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,3,5,6], target = 5
<strong>Выход:</strong> 2
```

### Пример 2

```text
<strong>Вход:</strong> nums = [1,3,5,6], target = 2
<strong>Выход:</strong> 1
```

### Пример 3

```text
<strong>Вход:</strong> nums = [1,3,5,6], target = 7
<strong>Выход:</strong> 4
```

### Ограничения

- <code>1 ≤ nums.length ≤ 10<sup>4</sup></code>
- <code>-10<sup>4</sup> ≤ nums[i] ≤ 10<sup>4</sup></code>
- все числа в `nums` **разные** и упорядочены по **возрастанию**
- <code>-10<sup>4</sup> ≤ target ≤ 10<sup>4</sup></code>
