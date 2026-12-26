Дана строка `allowed` из разных букв и Array строк `words`. Слово подходит, если каждая его буква есть в `allowed`. Буквы в слове могут повторяться.

Верните количество подходящих слов в `words`. Одинаковые слова на разных местах учитываются отдельно.

Метод класса `Solution`: `def countConsistentStrings(self, allowed: str, words: list[str]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> allowed = "ab", words = ["ad","bd","aaab","baa","badab"]
<strong>Выход:</strong> 2
```

Подходят `aaab` и `baa`. Во всех остальных словах есть буква `d`.

### Пример 2

```text
<strong>Вход:</strong> allowed = "abc", words = ["a","b","c","ab","ac","bc","abc"]
<strong>Выход:</strong> 7
```

Подходят все слова.

### Пример 3

```text
<strong>Вход:</strong> allowed = "cad", words = ["cc","acd","b","ba","bac","bad","ac","d"]
<strong>Выход:</strong> 4
```

Подходят `cc`, `acd`, `ac` и `d`.

### Ограничения

- <code>1 ≤ words.length ≤ 10<sup>4</sup></code>.
- `1 ≤ allowed.length ≤ 26`. Все буквы `allowed` разные.
- `1 ≤ words[i].length ≤ 10`.
- Во всех строках только маленькие английские буквы.
