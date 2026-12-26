Дан двоичный Array `nums`: в нём только числа 0 и 1. Верните *наибольшее число единиц `1`, которые стоят в Array подряд*.

Метод класса `Solution`: `def findMaxConsecutiveOnes(self, nums: list[int]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,1,0,1,1,1]
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Единицы стоят подряд в двух первых цифрах и в трёх последних цифрах. Наибольшее число единиц подряд равно 3.
```

### Пример 2

```text
<strong>Вход:</strong> nums = [1,0,1,1,0,1]
<strong>Выход:</strong> 2
```

### Ограничения

- <code>1 ≤ nums.length ≤ 10<sup>5</sup></code>
- `nums[i]` равно `0` или `1`
