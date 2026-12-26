Дана строка `s` и список разных слов `wordDict`. Верните `True`, если строку `s` можно разбить на последовательность слов из `wordDict` (слова можно использовать многократно), и `False` иначе.

Метод класса `Solution`: `def wordBreak(self, s: str, wordDict: list[str]) -> bool`.

### Пример 1

```text
<strong>Вход:</strong> s = "leetcode", wordDict = ["leet","code"]
<strong>Выход:</strong> True
```

Разбиение: `"leet" + "code"`.

### Пример 2

```text
<strong>Вход:</strong> s = "applepenapple", wordDict = ["apple","pen"]
<strong>Выход:</strong> True
```

Слово `"apple"` можно использовать дважды.

### Пример 3

```text
<strong>Вход:</strong> s = "catsandog", wordDict = ["cats","dog","sand","and","cat"]
<strong>Выход:</strong> False
```

### Ограничения

- `1 ≤ s.length ≤ 300`.
- `1 ≤ wordDict.length ≤ 1000`.
- `1 ≤ wordDict[i].length ≤ 20`.
- Строки содержат только строчные английские буквы, все слова в `wordDict` различны.
