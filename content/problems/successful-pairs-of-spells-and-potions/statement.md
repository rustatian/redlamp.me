Даны два Array положительных целых чисел `spells` и `potions` длины `n` и `m`. `spells[i]` - сила `i`-го заклинания, `potions[j]` - сила `j`-го зелья.

Дано также целое число `success`. Пару из заклинания и зелья называют **успешной**, если **произведение** их сил **не меньше** `success`.

Верните Array `pairs` длины `n`, где `pairs[i]` - число **зелий**, которые дают успешную пару с `i`-м заклинанием.

Метод класса `Solution`: `def successfulPairs(self, spells: list[int], potions: list[int], success: int) -> list[int]`.

### Пример 1

```text
<strong>Вход:</strong> spells = [5,1,3], potions = [1,2,3,4,5], success = 7
<strong>Выход:</strong> [4,0,3]
<strong>Пояснение:</strong>
- заклинание 0: 5 * [1,2,3,4,5] = [5,<strong>10</strong>,<strong>15</strong>,<strong>20</strong>,<strong>25</strong>]. Успешных пар 4.
- заклинание 1: 1 * [1,2,3,4,5] = [1,2,3,4,5]. Успешных пар 0.
- заклинание 2: 3 * [1,2,3,4,5] = [3,6,<strong>9</strong>,<strong>12</strong>,<strong>15</strong>]. Успешных пар 3.
Поэтому ответ [4,0,3].
```

### Пример 2

```text
<strong>Вход:</strong> spells = [3,1,2], potions = [8,5,8], success = 16
<strong>Выход:</strong> [2,0,2]
<strong>Пояснение:</strong>
- заклинание 0: 3 * [8,5,8] = [<strong>24</strong>,15,<strong>24</strong>]. Успешных пар 2.
- заклинание 1: 1 * [8,5,8] = [8,5,8]. Успешных пар 0.
- заклинание 2: 2 * [8,5,8] = [<strong>16</strong>,10,<strong>16</strong>]. Успешных пар 2.
Поэтому ответ [2,0,2].
```

### Ограничения

- `n == spells.length`
- `m == potions.length`
- <code>1 ≤ n, m ≤ 10<sup>5</sup></code>
- <code>1 ≤ spells[i], potions[i] ≤ 10<sup>5</sup></code>
- <code>1 ≤ success ≤ 10<sup>10</sup></code>
