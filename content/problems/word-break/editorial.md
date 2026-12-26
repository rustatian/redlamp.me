### Почему не сработает жадное откусывание слов и обычный перебор

Посмотрим на `s = "cars"` и `wordDict = ["car", "ca", "rs"]`. Если жадно откусить самое длинное подходящее слово с начала (`"car"`), останется `"s"`, которого нет в словаре, хотя `"ca" + "rs"` подходит. А прямой Backtracking на строке `"aaa...ab"` со словарём `["a", "aa", "aaa"]` заново разбирает одни и те же хвосты экспоненциальное число раз.

### Запоминаем достижимые префиксы

Пусть \(\text{dp}[i]\) равно `True`, если префикс `s[:i]` длины \(i\) можно собрать из слов словаря. База: \(\text{dp}[0] = \text{True}\). Переложим `wordDict` в Hash Table `words = set(wordDict)` и запомним максимальную длину слова `max_len` (по условию \(L \le 20\)).

Для каждого \(i\) от \(1\) до \(n\) проверяем длины \(l\) от \(1\) до \(\min(\text{max\_len}, i)\): если \(\text{dp}[i - l]\) истинно и срез `s[i - l:i]` есть в `words`, ставим \(\text{dp}[i] = \text{True}\) и переходим к следующему \(i\).

::figure{id="ed-word-break"}

```python no-run
class Solution:
    def wordBreak(self, s: str, wordDict: list[str]) -> bool:
        words = set(wordDict)
        max_len = max(len(w) for w in words)
        n = len(s)
        dp = [False] * (n + 1)
        dp[0] = True
        for i in range(1, n + 1):
            for length in range(1, min(max_len, i) + 1):
                if dp[i - length] and s[i - length : i] in words:
                    dp[i] = True
                    break
        return dp[n]
```

**Время:** O(n · L² + W), где \(L \le 20\) - максимальная длина слова (до \(L\) проверок на позицию, каждая копирует и хеширует срез длины до \(L\)), а \(W\) - суммарная длина слов словаря. **Дополнительная память:** O(n + W) для таблицы `dp` и множества `words`.
