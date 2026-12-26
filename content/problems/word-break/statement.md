Дана строка `s` и список разных слов `wordDict`. Верните `True`, если строку `s` можно разбить на последовательность слов из `wordDict` (слова можно использовать многократно), и `False` иначе.

Метод класса `Solution`: `def wordBreak(self, s: str, wordDict: list[str]) -> bool`.

### Пример 1

```text
Вход: s = "leetcode", wordDict = ["leet","code"]
Выход: True
```

Разбиение: `"leet" + "code"`.

### Пример 2

```text
Вход: s = "applepenapple", wordDict = ["apple","pen"]
Выход: True
```

Слово `"apple"` можно использовать дважды.

### Пример 3

```text
Вход: s = "catsandog", wordDict = ["cats","dog","sand","and","cat"]
Выход: False
```

### Ограничения

- `1 ≤ s.length ≤ 300`.
- `1 ≤ wordDict.length ≤ 1000`.
- `1 ≤ wordDict[i].length ≤ 20`.
- Строки содержат только строчные английские буквы, все слова в `wordDict` различны.
