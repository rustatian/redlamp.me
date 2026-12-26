Дана строка `allowed` из разных букв и Array строк `words`. Слово подходит, если каждая его буква есть в `allowed`. Буквы в слове могут повторяться.

Верните количество подходящих слов в `words`. Одинаковые слова на разных местах учитываются отдельно.

Метод класса `Solution`: `def countConsistentStrings(self, allowed: str, words: list[str]) -> int`.

### Пример 1

```text
Вход: allowed = "ab", words = ["ad","bd","aaab","baa","badab"]
Выход: 2
```

Подходят `aaab` и `baa`. Во всех остальных словах есть буква `d`.

### Пример 2

```text
Вход: allowed = "abc", words = ["a","b","c","ab","ac","bc","abc"]
Выход: 7
```

Подходят все слова.

### Пример 3

```text
Вход: allowed = "cad", words = ["cc","acd","b","ba","bac","bad","ac","d"]
Выход: 4
```

Подходят `cc`, `acd`, `ac` и `d`.

### Ограничения

- <code>1 ≤ words.length ≤ 10<sup>4</sup></code>.
- `1 ≤ allowed.length ≤ 26`. Все буквы `allowed` разные.
- `1 ≤ words[i].length ≤ 10`.
- Во всех строках только маленькие английские буквы.
