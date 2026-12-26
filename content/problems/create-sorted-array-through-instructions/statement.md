Дан Array целых чисел `instructions`. Изначально есть пустой список `nums`. Вы по порядку вставляете каждый элемент `x = instructions[i]` в `nums` так, чтобы `nums` оставался отсортированным.

Стоимость вставки числа `x` равна минимуму из двух величин: количества уже находящихся в `nums` чисел, **строго меньших** `x`, и количества чисел, **строго больших** `x`.

Верните суммарную стоимость всех вставок по модулю <code>10<sup>9</sup> + 7</code>.

Метод класса `Solution`: `def createSortedArray(self, instructions: list[int]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> instructions = [1,5,6,2]
<strong>Выход:</strong> 1
```

Вставки 1, 5, 6 стоят 0; при вставке 2 меньше него 1 число (1), больше 2 числа (5, 6), стоимость min(1, 2) = 1.

### Пример 2

```text
<strong>Вход:</strong> instructions = [1,2,3,6,5,4]
<strong>Выход:</strong> 3
```

### Пример 3

```text
<strong>Вход:</strong> instructions = [1,3,3,3,2,4,2,1,2]
<strong>Выход:</strong> 4
```

### Ограничения

- <code>1 ≤ instructions.length ≤ 10<sup>5</sup></code>.
- <code>1 ≤ instructions[i] ≤ 10<sup>5</sup></code>.
