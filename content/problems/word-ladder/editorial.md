Возьмём первый пример: `beginWord = "hit"`, `endWord = "cog"`, `wordList = ["hot", "dot", "dog", "lot", "log", "cog"]`.

- Слой `1`: `"hit"`.
- Слой `2`: меняем одну букву в `"hit"` и находим в словаре только `"hot"`.
- Слой `3`: от `"hot"` за одно изменение получаем `"dot"` и `"lot"`.
- Слой `4`: от `"dot"` открывается `"dog"`, от `"lot"` открывается `"log"`.
- Слой `5`: от `"dog"` (и от `"log"`) за один шаг приходим в `"cog"`. В цепочке `5` слов.

Если строить список соседей прямым перебором всех пар слов в `wordList`, при \(N = 5000\) и \(L = 10\) понадобится \(\frac{5000 \cdot 4999}{2} \cdot 10 \approx 1{,}25 \cdot 10^8\) сравнений символов - слишком медленно для Python.

### Решение. BFS по шаблонам в Hash Table

Два слова длины \(L\) отличаются ровно в одной позиции тогда и только тогда, когда у них есть общий **шаблон** с символом `'*'` на месте одной буквы. Например, `"hot"`, `"dot"` и `"lot"` все попадают в ведро шаблона `"*ot"`, а `"hot"` ещё и в `"h*t"` и `"ho*"`.

1. Если `endWord` не входит в `wordList`, сразу возвращаем `0`.
2. Складываем каждое слово `w` из `wordList` в `Hash Table` `buckets[pattern]` по всем \(L\) его шаблонам `w[:i] + "*" + w[i + 1:]`.
3. Запускаем **BFS** с `Deque` от пары `(beginWord, 1)` и множеством посещённых слов `seen = {beginWord}` (глава 1 лекции «Graph Theory», раздел 5).
4. Снимая `(word, steps)`, перебираем \(L\) его шаблонов `pat`. Просматриваем всех кандидатов в `buckets[pat]`: если нашли `endWord`, сразу возвращаем `steps + 1`; для нового слова добавляем его в `seen` и в `Deque` с `steps + 1`.
5. **Критически важный шаг:** сразу после просмотра списка `buckets[pat]` очищаем его (`buckets[pat].clear()`). Все слова этого шаблона уже попали в `seen` на этом или более раннем слое, поэтому повторно просматривать этот список никогда не понадобится. Без очистки в большой группе слов с общим шаблоном (например, 500 слов вида `"a*..."`) мы бы просматривали ведро 500 раз и снова получили O(N²).

::figure{id="word-ladder-bfs"}

```python no-run
from collections import defaultdict, deque


class Solution:
    def ladderLength(self, beginWord: str, endWord: str, wordList: list[str]) -> int:
        if endWord not in wordList:
            return 0

        word_len = len(beginWord)
        buckets: dict[str, list[str]] = defaultdict(list)
        for word in wordList:
            for i in range(word_len):
                buckets[word[:i] + "*" + word[i + 1 :]].append(word)

        seen = {beginWord}
        q = deque([(beginWord, 1)])
        while q:
            word, steps = q.popleft()
            for i in range(word_len):
                pat = word[:i] + "*" + word[i + 1 :]
                neighbors = buckets.get(pat)
                if not neighbors:
                    continue
                for nxt in neighbors:
                    if nxt == endWord:
                        return steps + 1
                    if nxt not in seen:
                        seen.add(nxt)
                        q.append((nxt, steps + 1))
                neighbors.clear()

        return 0
```

**Время:** O(N · L²) в среднем (ожидаемое время при O(L) операциях Hash Table на строках длины \(L\)), где \(N = \text{len}(\text{wordList})\), \(L = \text{len}(\text{beginWord})\). Построение \(N \cdot L\) шаблонов длины \(L\) занимает O(N · L²). В BFS каждое слово вынимается один раз, строит \(L\) шаблонов длины \(L\), а каждое вхождение слова в `buckets[pat]` просматривается не больше одного раза благодаря `neighbors.clear()`. **Дополнительная память:** O(N · L²) в худшем случае для `buckets`, `seen` и `Deque`.

### Типичные ошибки

- **Считать число переходов (рёбер) вместо числа слов.** На цепочке `"hit" -> "hot" -> "dot" -> "dog" -> "cog"` ровно `4` перехода, но в условии просят число **слов** в цепочке: если начать с `(beginWord, 0)`, код вернёт `4` вместо `5`.
- **Не очищать список `buckets[pat]` после первого прохода.** Если в `wordList` все `5000` слов отличаются в последней позиции или распадаются на несколько плотных групп, повторный перебор одного и того же ведра делает миллионы лишних проверок и замедляет решение до O(N²).
- **Считать, что `beginWord` обязательно есть в `wordList`, и искать соседей только через `wordList`.** В первом примере `"hit"` отсутствует в `wordList`; при старте BFS нужно начинать от `beginWord` напрямую и строить его \(L\) шаблонов, а не искать `beginWord` в словаре.
