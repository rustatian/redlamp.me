Даны две String `s` и `t`. Верните `True`, если `s` является **Subsequence** от `t`, иначе верните `False`.

**Subsequence** получают удалением символов исходной String без изменения порядка оставшихся. Можно не удалять ни одного символа. Например, `"ace"` является Subsequence от `"abcde"`, а `"aec"` не является.

Метод класса `Solution`: `def isSubsequence(self, s: str, t: str) -> bool`.

### Пример 1

```text
<strong>Вход:</strong> s = "abc", t = "ahbgdc"
<strong>Выход:</strong> True
```

### Пример 2

```text
<strong>Вход:</strong> s = "axc", t = "ahbgdc"
<strong>Выход:</strong> False
```

### Ограничения

- `0 ≤ s.length ≤ 100`
- <code>0 ≤ t.length ≤ 10<sup>4</sup></code>
- `s` и `t` состоят только из строчных английских букв

**Дополнительный вопрос:** Пусть String `s` много: <code>s<sub>1</sub>, s<sub>2</sub>, ..., s<sub>k</sub></code>, где <code>k ≥ 10<sup>9</sup></code>. Нужно по очереди проверить, является ли каждая из них Subsequence от `t`. Как изменить код?
