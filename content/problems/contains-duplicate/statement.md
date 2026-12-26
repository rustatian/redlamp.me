Дан Array целых чисел `nums`. Верните `True`, если какое-то значение встречается в Array **хотя бы два раза**, и `False`, если все элементы разные.

Метод класса `Solution`: `def containsDuplicate(self, nums: list[int]) -> bool`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,2,3,1]
<strong>Выход:</strong> True
<strong>Пояснение:</strong>
Элемент 1 стоит на индексах 0 и 3.
```

### Пример 2

```text
<strong>Вход:</strong> nums = [1,2,3,4]
<strong>Выход:</strong> False
<strong>Пояснение:</strong>
Все элементы разные.
```

### Пример 3

```text
<strong>Вход:</strong> nums = [1,1,1,3,3,4,3,2,4,2]
<strong>Выход:</strong> True
```

### Ограничения

- <code>1 ≤ nums.length ≤ 10<sup>5</sup></code>
- <code>-10<sup>9</sup> ≤ nums[i] ≤ 10<sup>9</sup></code>
