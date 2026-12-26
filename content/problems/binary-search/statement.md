Дан Array целых чисел `nums`, упорядоченный по возрастанию, и целое число `target`. Напишите функцию, которая ищет `target` в `nums`. Если `target` есть в `nums`, верните его индекс. Иначе верните `-1`.

Нужен алгоритм со временем `O(log n)`.

Метод класса `Solution`: `def search(self, nums: list[int], target: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [-1,0,3,5,9,12], target = 9
<strong>Выход:</strong> 4
<strong>Пояснение:</strong> 9 есть в nums, его индекс 4.
```

### Пример 2

```text
<strong>Вход:</strong> nums = [-1,0,3,5,9,12], target = 2
<strong>Выход:</strong> -1
<strong>Пояснение:</strong> 2 нет в nums, поэтому верните -1.
```

### Ограничения

- <code>1 ≤ nums.length ≤ 10<sup>4</sup></code>
- <code>-10<sup>4</sup> &lt; nums[i], target &lt; 10<sup>4</sup></code>
- все числа в `nums` **разные**
- `nums` упорядочен по возрастанию
