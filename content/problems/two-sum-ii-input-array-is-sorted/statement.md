Дан Array целых чисел `numbers`. Номера элементов в нём **начинаются с 1**. Array уже **отсортирован по неубыванию** (каждое следующее число не меньше предыдущего).

Найдите **два** числа, сумма которых равна числу `target`. Пусть это числа <code>numbers[index<sub>1</sub>]</code> и <code>numbers[index<sub>2</sub>]</code>, где <code>1 ≤ index<sub>1</sub> &lt; index<sub>2</sub> ≤ numbers.length</code>.

Верните номера этих двух чисел <code>index<sub>1</sub></code> и <code>index<sub>2</sub></code> в виде Array <code>[index<sub>1</sub>, index<sub>2</sub>]</code> длины 2.

Тесты составлены так, что решение **ровно одно**. Один и тот же элемент **нельзя** брать два раза.

Ваше решение должно использовать только постоянную дополнительную память.

Метод класса `Solution`: `def twoSum(self, numbers: list[int], target: int) -> list[int]`.

### Пример 1

```text
<strong>Вход:</strong> numbers = [2,7,11,15], target = 9
<strong>Выход:</strong> [1,2]
<strong>Пояснение:</strong> Сумма 2 и 7 равна 9. Значит, index1 = 1, index2 = 2. Верните [1, 2].
```

### Пример 2

```text
<strong>Вход:</strong> numbers = [2,3,4], target = 6
<strong>Выход:</strong> [1,3]
<strong>Пояснение:</strong> Сумма 2 и 4 равна 6. Значит, index1 = 1, index2 = 3. Верните [1, 3].
```

### Пример 3

```text
<strong>Вход:</strong> numbers = [-1,0], target = -1
<strong>Выход:</strong> [1,2]
<strong>Пояснение:</strong> Сумма -1 и 0 равна -1. Значит, index1 = 1, index2 = 2. Верните [1, 2].
```

### Ограничения

- <code>2 ≤ numbers.length ≤ 3 · 10<sup>4</sup></code>
- `-1000 ≤ numbers[i] ≤ 1000`
- `numbers` отсортирован по неубыванию
- `-1000 ≤ target ≤ 1000`
- тесты составлены так, что решение ровно одно
