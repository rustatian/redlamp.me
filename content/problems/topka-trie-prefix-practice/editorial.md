### Разбор примера 1

После вставки `["ca", "cat", "car", "dog", "ca"]`:

- `"ca"`: два точных слова и ещё `"cat"`, `"car"` -> `[2, 4]`.
- `"cat"`: `[1, 1]`.
- `"do"`: префикс слова `"dog"` -> `[0, 1]`.
- `"x"`: отсутствует -> `[0, 0]`.

::figure{id="ed-topka-trie"}

### Решение. Итеративный Trie на списках словарей

1. Храним `children = [{}]`, `end_cnt = [0]`, `pref_cnt = [0]`.
2. При вставке спускаемся от `u = 0`, увеличиваем `pref_cnt[u]` в каждом посещённом узле и `end_cnt[u]` в конце.
3. При запросе спускаемся по буквам `q`: если ребра нет, `[0, 0]`, иначе `[end_cnt[u], pref_cnt[u]]`.

```python no-run
class Trie:
    def __init__(self) -> None:
        self.children: list[dict[str, int]] = [{}]
        self.end_cnt = [0]
        self.pref_cnt = [0]

    def insert_word(self, word: str) -> None:
        u = 0
        self.pref_cnt[0] += 1
        for ch in word:
            nxt = self.children[u].get(ch)
            if nxt is None:
                nxt = len(self.children)
                self.children[u][ch] = nxt
                self.children.append({})
                self.end_cnt.append(0)
                self.pref_cnt.append(0)
            u = nxt
            self.pref_cnt[u] += 1
        self.end_cnt[u] += 1

    def query_counts(self, q: str) -> list[int]:
        u = 0
        for ch in q:
            nxt = self.children[u].get(ch)
            if nxt is None:
                return [0, 0]
            u = nxt
        return [self.end_cnt[u], self.pref_cnt[u]]


class Solution:
    def triePrefixQueries(self, words: list[str], queries: list[str]) -> list[list[int]]:
        trie = Trie()
        for w in words:
            trie.insert_word(w)
        return [trie.query_counts(q) for q in queries]
```

**Время:** O(S + Q) в среднем. **Дополнительная память:** O(S) на узлы **Trie**.

### Типичные ошибки

- **Хранить `is_end: bool` вместо счётчика `end_cnt`.** Повторяющиеся слова вроде `["ca", "ca"]` должны давать `exact = 2`.
- **Увеличивать `pref_cnt` только на последнем символе.** Нужно увеличивать на каждом узле по пути от корня.
- **Создавать новый узел при запросе.** В `query_counts` при отсутствии ребра сразу возвращай `[0, 0]`.
