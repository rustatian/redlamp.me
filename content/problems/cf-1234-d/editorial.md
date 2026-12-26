### Почему подсчёт множества букв в цикле слишком медленный

В запросе `2 l r` можно было бы собрать множество `set(s[l - 1 : r])` и вывести его размер. Но при \(|s| = 10^5\) и \(q = 10^5\) это даст до \(10^{10}\) просмотренных символов.

### 26-битные маски блоков (Square Root Decomposition)

Строчных английских букв всего \(26\), поэтому набор букв на любом отрезке помещается в одно целое число (битовую маску): буква `c` даёт бит `1 << (ord(c) - ord('a'))` (где `ord('a') = 97`). Объединение двух наборов букв - это одна побитовая операция ИЛИ (`|`), а число разных букв в итоговой маске возвращает `mask.bit_count()`.

Проверим пример 1 (`s = "abacaba"`, \(n = 7\), \(B = \text{isqrt}(7) = 2\)): 4 блока имеют маски `{ab}`, `{ac}`, `{ab}`, `{a}`. Запрос `2 1 4` (индексы \(0..3\)) объединяет блоки \(0\) и \(1\) в `{abc}` (ответ \(3\)). После замен `1 4 b` и `1 5 b` строка становится `"ababbba"`, маски блоков \(1\) и \(2\) обновляются до `{ab}` и `{b}`, запрос `2 4 6` даёт `{b}` (\(1\)), а запрос `2 1 7` даёт `{ab}` (\(2\)).

Разобьём строку на блоки длины \(B = \max(1, \text{isqrt}(n))\) и для каждого блока сохраним маску `b_mask[blk]` (побитовое ИЛИ всех букв блока):

- **Запрос `1 pos c`:** меняем бит в позиции `idx = pos - 1` и заново собираем `b_mask[idx // B]` по всем символам этого одного блока за O(√n) (просто вычеркнуть старый бит через XOR нельзя, потому что в том же блоке могла остаться ещё одна такая же буква).
- **Запрос `2 l r`:** объединяем через `|` биты левого хвоста, маски целых блоков и биты правого хвоста (если `bl == br`, просто проходим от `l` до `r`), затем выводим `mask.bit_count()`.

::figure{id="ed-cf1234d-sqrt"}

```python no-run
import sys
from math import isqrt


def solve() -> None:
    data = sys.stdin.read().split()
    s = data[0]
    n = len(s)
    b = max(1, isqrt(n))
    base = ord("a")
    bits = [1 << (ord(ch) - base) for ch in s]
    num_blocks = (n + b - 1) // b
    b_mask = [0] * num_blocks
    for i, bit in enumerate(bits):
        b_mask[i // b] |= bit

    q = int(data[1])
    pos = 2
    out = []
    for _ in range(q):
        tp = data[pos]
        if tp == "1":
            idx = int(data[pos + 1]) - 1
            ch = data[pos + 2]
            pos += 3
            new_bit = 1 << (ord(ch) - base)
            if bits[idx] != new_bit:
                bits[idx] = new_bit
                blk = idx // b
                start = blk * b
                end = min(n, start + b)
                m = 0
                for j in range(start, end):
                    m |= bits[j]
                b_mask[blk] = m
        else:
            lo = int(data[pos + 1]) - 1
            hi = int(data[pos + 2]) - 1
            pos += 3
            bl, br = lo // b, hi // b
            m = 0
            if bl == br:
                for j in range(lo, hi + 1):
                    m |= bits[j]
            else:
                for j in range(lo, (bl + 1) * b):
                    m |= bits[j]
                for blk in range(bl + 1, br):
                    m |= b_mask[blk]
                for j in range(br * b, hi + 1):
                    m |= bits[j]
            out.append(str(m.bit_count()))
    sys.stdout.write("\n".join(out) + "\n")


solve()
```

**Время:** O((n + q) √n) - обновление пересобирает один блок длины √n, запрос просматривает два хвоста и до √n блоков. **Дополнительная память:** O(n) для списка битов `bits` и масок блоков `b_mask`.
