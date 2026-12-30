:::lead
Многие строковые задачи олимпиад (включая `ro25-1c` из Полена) сводятся к повторению короткого блока `p` ровно `a` раз. В этой главе ты научишься проверять период за \(O(1)\) через **Prefix Hash**, считать минимум замен голосованием столбцов в сетке `a x p` и быстро сдвигать окно по всем **Subarray** через **Sliding Window**.
:::

## 1. Проверка периода за O(1) через Prefix Hash {#s1}

Строка `s` длины `n` имеет **период** `p` (`1 <= p <= n`), если `s[i] == s[i + p]` для всех `0 <= i < n - p`. Это буквально значит, что **Substring** `s[0 : n - p]` совпадает с `s[p : n]`!

С помощью **Prefix Hash** из главы 1 лекции «Строки: Rolling Hash, Trie и периоды» это проверяется одним равенством за \(O(1)\)! А чтобы строка делилась на **целое** число полных копий `s[:p] * (n // p)`, дополнительно требуем `n % p == 0`.

Проверим на маленьком примере `s = "abcabc"` (`n = 6`): для `p = 3` сравниваем `s[0:3] = "abc"` и `s[3:6] = "abc"` (равны, `6 % 3 == 0` -> точный период `3`). А для `s = "aba"` (`n = 3`): `p = 2` даёт `s[0:1] == s[2:3]` (`"a" == "a"`), но `3 % 2 != 0`, поэтому наименьший **точный** период равен `3`.

::figure{id="sh3-period-hash"}

Запусти код и проверь быструю проверку периода на обоих примерах:

```python
M1, M2 = 1_000_000_007, 1_000_000_009
B1, B2 = 131, 137


def smallest_exact_period(s: str) -> int:
    n = len(s)
    h1 = [0] * (n + 1)
    h2 = [0] * (n + 1)
    p1 = [1] * (n + 1)
    p2 = [1] * (n + 1)
    for i, ch in enumerate(s):
        c = ord(ch)
        h1[i + 1] = (h1[i] * B1 + c) % M1
        h2[i + 1] = (h2[i] * B2 + c) % M2
        p1[i + 1] = p1[i] * B1 % M1
        p2[i + 1] = p2[i] * B2 % M2
    for p in range(1, n + 1):
        if n % p != 0:
            continue
        L = n - p
        if L == 0:
            return n
        x1 = h1[L]
        y1 = h2[L]
        x2 = (h1[n] - h1[p] * p1[L]) % M1
        y2 = (h2[n] - h2[p] * p2[L]) % M2
        if x1 == x2 and y1 == y2:
            return p
    return n


for w in ["abcabc", "aba", "aaaa", "abacaba"]:
    print(w, "->", smallest_exact_period(w))
```

## 2. Голосование столбцов для сетки a x p {#s2}

Пусть нужно превратить строку `s` длины `L = a * p` в периодическую строку с периодом `p` (`a` одинаковых блоков длины `p`), заменяя минимальное число символов.

Запишем `s` в сетку из `a` строк по `p` символов. Позиции в **разных** столбцах `j = 0..p-1` никак не влияют друг на друга! А внутри столбца `j` все `a` символов должны стать одинаковыми: выгоднее всего оставить самую частую букву (`max_freq`) и заменить остальные `a - max_freq` символов.

Проверим на `"abacba"` при `p = 2, a = 3`:

- столбец `0` (позиции `0, 2, 4`): `['a', 'a', 'b']` -> самая частая `'a'` (`2`), нужно `3 - 2 = 1` замена;
- столбец `1` (позиции `1, 3, 5`): `['b', 'c', 'a']` -> любая (`1`), нужно `3 - 1 = 2` замены.

Всего `1 + 2 = 3` замены (например, `"ababab"`).

::figure{id="sh3-column-vote"}

Запусти код и сверь голосование столбцов с полным перебором всех возможных блоков длины `p`:

```python
import itertools


def min_edits_period(s: str, p: int) -> int:
    a = len(s) // p
    edits = 0
    for j in range(p):
        cnt: dict[str, int] = {}
        best = 0
        for r in range(a):
            ch = s[r * p + j]
            v = cnt.get(ch, 0) + 1
            cnt[ch] = v
            if v > best:
                best = v
        edits += a - best
    return edits


w = "abacba"
fast = min_edits_period(w, 2)
brute = min(
    sum(1 for i, ch in enumerate(w) if ch != block[i % 2])
    for block in itertools.product("abc", repeat=2)
)
print("edits:", fast, "ok:", fast == brute)
```

## 3. Сжатие блоков и Sliding Window (мост к ro25-1c) {#s3}

В задаче из Полена (`ro25-1c`) строку длины `n <= 500` разбивают на блоки `a` + `block_of_len_p`, где `a` записывается десятичным числом (даже для `a = 1`, например `"1ab"` имеет длину `3`!). Длина записи блока равна `len(str(a)) + p`: обрати внимание на скачки длины на `a = 10` (`1 -> 2` цифры) и `a = 100` (`2 -> 3` цифры)!

Если зафиксировать `a >= 2`, стоимость каждого столбца `col_cost[pos]` для `pos` в `[0, n - (a - 1) * p)` считается один раз по `a` позициям `pos, pos + p, ..., pos + (a - 1) * p`. А при сдвиге стартовой позиции `l` на `+1` внутрь **Sliding Window** длины `p` просто добавляется правый столбец `col_cost[l + p - 1]` и убирается левый `col_cost[l - 1]` за \(O(1)\)!

Запусти код и проверь совпадение **Sliding Window** с прямым вызовом `min_edits_period` для каждого окна длины `a * p`:

```python
def best_window_edits(s: str, a: int, p: int) -> int:
    n = len(s)
    num_cols = n - (a - 1) * p
    col_cost = [0] * num_cols
    for pos in range(num_cols):
        cnt: dict[str, int] = {}
        best = 0
        for r in range(a):
            ch = s[pos + r * p]
            v = cnt.get(ch, 0) + 1
            cnt[ch] = v
            if v > best:
                best = v
        col_cost[pos] = a - best

    win = sum(col_cost[:p])
    ans = win
    for l in range(1, n - a * p + 1):
        win += col_cost[l + p - 1] - col_cost[l - 1]
        if win < ans:
            ans = win
    return ans


def min_edits_period(sub: str, p: int) -> int:
    a = len(sub) // p
    edits = 0
    for j in range(p):
        cnt: dict[str, int] = {}
        best = 0
        for r in range(a):
            ch = sub[r * p + j]
            v = cnt.get(ch, 0) + 1
            cnt[ch] = v
            if v > best:
                best = v
        edits += a - best
    return edits


text = "abxabcyabc"
fast = best_window_edits(text, 2, 3)
brute = min(
    min_edits_period(text[l : l + 6], 3)
    for l in range(len(text) - 6 + 1)
)
print("best_window:", fast, "ok:", fast == brute)
```

:::rule
**Правило периодов и столбцов.** Для проверки точного периода `p` проверяй `n % p == 0` и равенство `hash(0..n-p) == hash(p..n)`. Для минимума замен до периода `p` на длине `a * p` оптимизируй каждый из `p` столбцов независимо (`a - max_freq`), а при сдвиге окна фиксированного `(a, p)` пересчитывай сумму через **Sliding Window**.
:::

## 4. Что нужно запомнить {#s4}

- `hash(0..n-p) == hash(p..n)` проверяет, что `s[i] == s[i + p]`; для **точного** повторения блоков нужно ещё `n % p == 0`.
- Столбцы остатков по модулю `p` независимы: ответ всегда `sum(a - max_freq_j)`.
- При кодировании `a * block` не забывай цифру `'1'` при `a = 1` и переход длины числа на `a = 10` и `a = 100`.
- В `Sliding Window` по `col_cost` сдвиг окна на 1 шаг добавляет `col_cost[l + p - 1]` и вычитает `col_cost[l - 1]`.

## 5. Как решать задачи этой главы {#s5}

1. В тренажёре **Тренажёр: допиши голосование столбцов** реализуй `min_edits_period` для заданного периода `p`.
2. В задаче о наименьшем точном периоде перебирай делители `n` (или `p = 1..n` с `n % p == 0`) и проверяй равенство двойного **Prefix Hash**.
3. В задаче о лучшем периодическом **Subarray** длины `a * p` реализуй `best_window_edits` с **Sliding Window**.
4. Переходи к задаче из Полена `ro25-1c`: там этот же подсчёт стоимости периодических блоков используется внутри **DP**.
