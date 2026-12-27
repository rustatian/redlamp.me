Даны два слова `beginWord` и `endWord` и словарь `wordList`. **Последовательность преобразований** от `beginWord` к `endWord` с использованием словаря `wordList` - это цепочка слов `beginWord -> s₁ -> s₂ -> ... -> sₖ`, для которой:

- каждые два соседних слова отличаются ровно на одну букву;
- каждое слово `sᵢ` для <code>1 ≤ i ≤ k</code> входит в `wordList` (само `beginWord` не обязано входить в `wordList`);
- последнее слово `sₖ == endWord`.

Верни **число слов** в кратчайшей последовательности преобразований от `beginWord` к `endWord`, или `0`, если такой последовательности не существует.

Метод класса `Solution`: `def ladderLength(self, beginWord: str, endWord: str, wordList: list[str]) -> int`.

### Пример 1

```text
Вход: beginWord = "hit", endWord = "cog", wordList = ["hot","dot","dog","lot","log","cog"]
Выход: 5
```

Пояснение: одна из кратчайших цепочек - `"hit" -> "hot" -> "dot" -> "dog" -> "cog"`, в ней `5` слов.

### Пример 2

```text
Вход: beginWord = "hit", endWord = "cog", wordList = ["hot","dot","dog","lot","log"]
Выход: 0
```

Пояснение: слово `"cog"` отсутствует в `wordList`, поэтому до него нельзя дойти.

### Ограничения

- <code>1 ≤ beginWord.length ≤ 10</code>
- `endWord.length == beginWord.length`
- <code>1 ≤ wordList.length ≤ 5000</code>
- `wordList[i].length == beginWord.length`
- `beginWord`, `endWord` и `wordList[i]` состоят из строчных латинских букв
- `beginWord` не равно `endWord`
- все слова в `wordList` различны
