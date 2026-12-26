Дан непустой Array целых чисел `nums`. Одно значение встречается ровно один раз, а каждое другое ровно два раза. Верните значение без пары.

Нужно решение за линейное время с постоянной дополнительной памятью.

Метод класса `Solution`: `def singleNumber(self, nums: list[int]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [2,2,1]
<strong>Выход:</strong> 1
```

### Пример 2

```text
<strong>Вход:</strong> nums = [4,1,2,1,2]
<strong>Выход:</strong> 4
```

### Пример 3

```text
<strong>Вход:</strong> nums = [1]
<strong>Выход:</strong> 1
```

### Ограничения

- <code>1 ≤ nums.length ≤ 3 · 10<sup>4</sup></code>.
- <code>−3 · 10<sup>4</sup> ≤ nums[i] ≤ 3 · 10<sup>4</sup></code>.
- Только одно число встречается один раз, все остальные дважды.
