### Разбор примера 1

Слово `"a"` стоит на позициях `0` и `1`. Разбиения строки `"aa"`: `(0, 0), (0, 1), (1, 0), (1, 1)`, ровно `4` способа.

::figure{id="ed-topka-len-dp"}

### Решение. Группировка по уникальным длинам + двойной Rolling Hash

1. Группируем хеши слов по длине в `by_len[len(w)][double_hash(w)] += 1`.
2. Сортируем уникальные длины `lengths = sorted(by_len)` (их не более `sqrt(2S)`).
3. Строим двойной **Prefix Hash** для `t`, задаём `dp[0] = 1` и для `i = 1..|t|` суммируем `dp[i - lw] * by_len[lw][sub_hash(i - lw, i)]` по модулю `10^9 + 7`.

```python no-run
MOD = 1_000_000_007
M1, M2 = 1_000_000_007, 1_000_000_009
B1, B2 = 131, 137


class Solution:
    def countDictSplits(self, t: str, words: list[str]) -> int:
        by_len: dict[int, dict[int, int]] = {}
        for w in words:
            h1 = 0
            h2 = 0
            for ch in w:
                c = ord(ch)
                h1 = (h1 * B1 + c) % M1
                h2 = (h2 * B2 + c) % M2
            key = h1 * M2 + h2
            bucket = by_len.setdefault(len(w), {})
            bucket[key] = bucket.get(key, 0) + 1
        lengths = sorted(by_len)

        n = len(t)
        h1 = [0] * (n + 1)
        h2 = [0] * (n + 1)
        p1 = [1] * (n + 1)
        p2 = [1] * (n + 1)
        for i, ch in enumerate(t):
            c = ord(ch)
            h1[i + 1] = (h1[i] * B1 + c) % M1
            h2[i + 1] = (h2[i] * B2 + c) % M2
            p1[i + 1] = p1[i] * B1 % M1
            p2[i + 1] = p2[i] * B2 % M2

        dp = [0] * (n + 1)
        dp[0] = 1
        for i in range(1, n + 1):
            total = 0
            for lw in lengths:
                if lw > i:
                    break
                l = i - lw
                x = (h1[i] - h1[l] * p1[lw]) % M1
                y = (h2[i] - h2[l] * p2[lw]) % M2
                cnt = by_len[lw].get(x * M2 + y)
                if cnt is not None:
                    total += dp[l] * cnt
            dp[i] = total % MOD
        return dp[n]
```

**Время:** O(|t| * sqrt(S) + S) в среднем. **Дополнительная память:** O(|t| + n) на хеши, `by_len` и `dp`.

### Типичные ошибки

- **Класть слова в `set` вместо словаря кратностей.** На `t = "aa", words = ["a", "a"]` это вернёт `1` вместо `4`.
- **Забыть базу `dp[0] = 1`.** Тогда все значения `dp` останутся нулями.
- **Брать `break` при `lw >= i` вместо `lw > i`.** Потеряются слова, начинающиеся с индекса `0`.
