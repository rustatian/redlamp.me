У Array `[1, 2, 3, ..., n]` всего `n!` разных Permutations.

Запишем все Permutations в Lexicographic Order и пронумеруем их. Для `n = 3` получим:

1. `"123"`
2. `"132"`
3. `"213"`
4. `"231"`
5. `"312"`
6. `"321"`

Даны `n` и `k`. Верните вариант с номером `k` в виде String.

Метод класса `Solution`: `def getPermutation(self, n: int, k: int) -> str`.

### Пример 1

```text
<strong>Вход:</strong> n = 3, k = 3
<strong>Выход:</strong> "213"
```

### Пример 2

```text
<strong>Вход:</strong> n = 4, k = 9
<strong>Выход:</strong> "2314"
```

### Пример 3

```text
<strong>Вход:</strong> n = 3, k = 1
<strong>Выход:</strong> "123"
```

### Ограничения

- `1 ≤ n ≤ 9`
- `1 ≤ k ≤ n!`
