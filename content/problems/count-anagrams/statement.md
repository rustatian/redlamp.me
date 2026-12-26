Дана String `s` из одного или нескольких слов. Соседние слова разделены одним пробелом `' '`.

String `t` называется **анаграммой** String `s`, если `i`-е слово `t` - это Permutation букв `i`-го слова `s`.

- Например, `"acb dfe"` - анаграмма `"abc def"`, а `"def cab"` и `"adc bef"` - нет.

Верните число **разных анаграмм** `s`. Ответ может быть очень большим, поэтому верните его **по модулю** <code>10<sup>9</sup> + 7</code>.

Метод класса `Solution`: `def countAnagrams(self, s: str) -> int`.

### Пример 1

```text
<strong>Вход:</strong> s = "too hot"
<strong>Выход:</strong> 18
<strong>Пояснение:</strong> вот некоторые анаграммы данной String: "too hot", "oot hot", "oto toh", "too toh" и "too oht".
```

### Пример 2

```text
<strong>Вход:</strong> s = "aa"
<strong>Выход:</strong> 1
<strong>Пояснение:</strong> у данной String только одна анаграмма.
```

### Ограничения

- <code>1 ≤ s.length ≤ 10<sup>5</sup></code>
- `s` состоит из строчных английских букв и пробелов `' '`
- между соседними словами ровно один пробел
