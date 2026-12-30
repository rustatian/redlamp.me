### Разбор примера 1

Все **Substring** длины `2` в `"ababa"`: `"ab"`, `"ba"`, `"ab"`, `"ba"`. Различных ровно `2`.

::figure{id="ed-topka-dist-sub"}

### Решение. Упакованный двойной Rolling Hash в set

1. Строим префиксы `h1, h2` длины `n + 1` и считаем фиксированные степени `p1 = B1^k mod M1` и `p2 = B2^k mod M2`.
2. Для `i` от `0` до `n - k` вычисляем упакованный хеш куска `[i, i + k)` и кладём в `seen`.
3. Возвращаем `len(seen)`.

```python no-run
M1, M2 = 1_000_000_007, 1_000_000_009
B1, B2 = 131, 137


class Solution:
    def countDistinctSubstrings(self, s: str, k: int) -> int:
        n = len(s)
        h1 = [0] * (n + 1)
        h2 = [0] * (n + 1)
        p1 = 1
        p2 = 1
        for i, ch in enumerate(s):
            code = ord(ch)
            h1[i + 1] = (h1[i] * B1 + code) % M1
            h2[i + 1] = (h2[i] * B2 + code) % M2
            if i < k:
                p1 = p1 * B1 % M1
                p2 = p2 * B2 % M2
        seen: set[int] = set()
        for i in range(n - k + 1):
            x = (h1[i + k] - h1[i] * p1) % M1
            y = (h2[i + k] - h2[i] * p2) % M2
            seen.add(x * M2 + y)
        return len(seen)
```

**Время:** O(n) в среднем. **Дополнительная память:** O(n) на `h1, h2` и `seen`.

### Типичные ошибки

- **Делать `len({s[i : i + k] for i in range(n - k + 1)})`.** При `n = 100 000, k = 50 000` это создаст `2.5 * 10^9` символов памяти.
- **Использовать один модуль `10^9 + 7`.** При `100 000` окнах велик риск случайной коллизии.
- **Перепутать верхнюю границу `n - k + 1` с `n - k`.** Тогда потеряется самая правая **Substring**.
