Дана String из цифр от `2` до `9` включительно. Верните все String, которые получаются при выборе одной буквы для каждой цифры. Порядок в ответе **любой**.

Цифры соответствуют буквам так же, как на кнопках телефона (таблица ниже). Цифра 1 не соответствует ни одной букве.

<table><thead><tr><th>Цифра</th><th>Буквы</th></tr></thead><tbody><tr><td>2</td><td><code>abc</code></td></tr><tr><td>3</td><td><code>def</code></td></tr><tr><td>4</td><td><code>ghi</code></td></tr><tr><td>5</td><td><code>jkl</code></td></tr><tr><td>6</td><td><code>mno</code></td></tr><tr><td>7</td><td><code>pqrs</code></td></tr><tr><td>8</td><td><code>tuv</code></td></tr><tr><td>9</td><td><code>wxyz</code></td></tr></tbody></table>

Метод класса `Solution`: `def letterCombinations(self, digits: str) -> list[str]`.

### Пример 1

```text
<strong>Вход:</strong> digits = "23"
<strong>Выход:</strong> ["ad","ae","af","bd","be","bf","cd","ce","cf"]
```

### Пример 2

```text
<strong>Вход:</strong> digits = "2"
<strong>Выход:</strong> ["a","b","c"]
```

### Ограничения

- `1 ≤ digits.length ≤ 4`
- `digits[i]` это цифра из диапазона `['2', '9']`
