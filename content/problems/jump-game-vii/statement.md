Дана строка `s` из символов `'0'` и `'1'` (`s[0] == '0'`) и два целых числа `minJump` и `maxJump`. Вы начинаете в индексе `0`.

Из индекса `j` можно прыгнуть в индекс `i`, если `j + minJump ≤ i ≤ min(j + maxJump, len(s) − 1)` и `s[i] == '0'`. Верните `True`, если можно добраться до последнего индекса `len(s) − 1`, и `False` иначе.

Метод класса `Solution`: `def canReach(self, s: str, minJump: int, maxJump: int) -> bool`.

### Пример 1

```text
<strong>Вход:</strong> s = "011010", minJump = 2, maxJump = 3
<strong>Выход:</strong> True
```

Путь: 0 → 3 → 5.

### Пример 2

```text
<strong>Вход:</strong> s = "01101110", minJump = 2, maxJump = 3
<strong>Выход:</strong> False
```

### Ограничения

- <code>2 ≤ s.length ≤ 10<sup>5</sup></code>.
- `s[i]` равно `'0'` или `'1'`, `s[0] == '0'`.
- `1 ≤ minJump ≤ maxJump < s.length`.
