Даны две String `word1` и `word2`. Берите буквы по очереди, начиная с `word1`. Если одна String длиннее другой, допишите её оставшиеся буквы в конец результата.

Верните *итоговую String*.

Метод класса `Solution`: `def mergeAlternately(self, word1: str, word2: str) -> str`.

### Пример 1

```text
<strong>Вход:</strong> word1 = "abc", word2 = "pqr"
<strong>Выход:</strong> "apbqcr"
<strong>Пояснение:</strong> Буквы чередуются так:
word1:  a   b   c
word2:    p   q   r
итог:   a p b q c r
```

### Пример 2

```text
<strong>Вход:</strong> word1 = "ab", word2 = "pqrs"
<strong>Выход:</strong> "apbqrs"
<strong>Пояснение:</strong> word2 длиннее, поэтому "rs" дописывается в конец.
word1:  a   b
word2:    p   q   r   s
итог:   a p b q   r   s
```

### Пример 3

```text
<strong>Вход:</strong> word1 = "abcd", word2 = "pq"
<strong>Выход:</strong> "apbqcd"
<strong>Пояснение:</strong> word1 длиннее, поэтому "cd" дописывается в конец.
word1:  a   b   c   d
word2:    p   q
итог:   a p b q c   d
```

### Ограничения

- `1 ≤ word1.length, word2.length ≤ 100`
- `word1` и `word2` состоят из строчных английских букв
