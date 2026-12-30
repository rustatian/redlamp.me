### Разбор примера 1

Для `s = "abacaba"`:

- `[0, 2]` (`"aba"`) == `[4, 6]` (`"aba"`) -> `True`.
- `[0, 1]` (`"ab"`) != `[1, 2]` (`"ba"`) -> `False`.
- `[2, 2]` (`"a"`) == `[6, 6]` (`"a"`) -> `True`.

::figure{id="ed-topka-rhash"}

### Решение. Двойной Prefix Hash

1. Строим два независимых **Prefix Hash** с `(B1=131, M1=10^9+7)` и `(B2=137, M2=10^9+9)`.
2. Для запроса `[l1, r1, l2, r2]` сначала сравниваем длины `r1 - l1 != r2 - l2` (сразу `False`).
3. Иначе сравниваем упакованные хеши полуинтервалов `[l1, r1 + 1)` и `[l2, r2 + 1)`.

```python no-run
M1, M2 = 1_000_000_007, 1_000_000_009
B1, B2 = 131, 137


def build_double_hash(s: str):
    n = len(s)
    h1 = [0] * (n + 1)
    h2 = [0] * (n + 1)
    p1 = [1] * (n + 1)
    p2 = [1] * (n + 1)
    for i, ch in enumerate(s):
        code = ord(ch)
        h1[i + 1] = (h1[i] * B1 + code) % M1
        h2[i + 1] = (h2[i] * B2 + code) % M2
        p1[i + 1] = p1[i] * B1 % M1
        p2[i + 1] = p2[i] * B2 % M2
    return h1, h2, p1, p2


def sub_hash(h1, h2, p1, p2, l: int, r: int) -> int:
    d = r - l
    x = (h1[r] - h1[l] * p1[d]) % M1
    y = (h2[r] - h2[l] * p2[d]) % M2
    return x * M2 + y


class Solution:
    def compareSubstrings(self, s: str, queries: list[list[int]]) -> list[bool]:
        h1, h2, p1, p2 = build_double_hash(s)
        ans: list[bool] = []
        for l1, r1, l2, r2 in queries:
            if r1 - l1 != r2 - l2:
                ans.append(False)
            else:
                ans.append(
                    sub_hash(h1, h2, p1, p2, l1, r1 + 1)
                    == sub_hash(h1, h2, p1, p2, l2, r2 + 1)
                )
        return ans
```

**Время:** O(n + q). **Дополнительная память:** O(n) на `h1, h2, p1, p2`.

### Типичные ошибки

- **Забыть `+ 1` для правых включительных границ `r1` и `r2`.** Функция `sub_hash` работает с полуинтервалом `[l, r)`.
- **Кодировать `'a'` числом `0`.** Тогда `"a"` и `"aaa"` совпадут по хешу.
- **Пропустить проверку `r1 - l1 != r2 - l2`.** Две **Substring** разной длины не могут быть равны.
