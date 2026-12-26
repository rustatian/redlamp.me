### Почему проход по отрезку строки слишком медленный

На одном отрезке \(s[l..r]\) найти наибольшую правильную скобочную Subsequence легко за один проход: копим счётчик открытых `'('` и на каждой `')'` при наличии открытой `'('` составляем пару (итоговая длина равна \(2 \cdot \text{pairs}\)). Но при \(|s| = 10^6\) и \(m = 10^5\) такой проход делает до \(10^{11}\) шагов.

### Некоммутативное слияние троек (m, o, c) в итеративном Segment Tree

Пусть каждый узел Segment Tree хранит три числа для своего отрезка: `mat` - число уже сложенных пар, `opn` - число непарных открывающих `'('`, `cls` - число непарных закрывающих `')'`. Лист `'('` равен \((0, 1, 0)\), лист `')'` равен \((0, 0, 1)\).

Когда соединяем левый отрезок \(L\) и правый отрезок \(R\), все непарные `'('` из \(L\) стоят *левее* непарных `')'` из \(R\), поэтому они образуют ровно \(t = \min(L.\text{opn},\ R.\text{cls})\) новых пар! Например, на префиксе примера 1 `s[1..8] = "())(())("` левая половина `"())("` даёт тройку \((1, 1, 1)\) и правая `"())("` даёт \((1, 1, 1)\); между ними образуется \(t = \min(1, 1) = 1\) новая пара, поэтому объединение равно \((3, 1, 1)\) (длина \(2 \cdot 3 = 6\)). Оставшиеся скобки складываются:

\[\text{mat} = L.\text{mat} + R.\text{mat} + t,\quad \text{opn} = L.\text{opn} + R.\text{opn} - t,\quad \text{cls} = L.\text{cls} + R.\text{cls} - t.\]

Так как порядок \(L\) и \(R\) важен (\(L + R \ne R + L\)), в итеративном запросе держим раздельные аккумуляторы: левый `(lm, lo, lcl)` присоединяет узлы `lc` справа, а правый `(rm, ro, rcl)` присоединяет узлы `rc` слева. В конце соединяем левый и правый аккумуляторы: `2 * (lm + rm + min(lo, rcl))`. Для скорости в Python храним три плоских списка целых чисел `mat`, `opn`, `cls` вместо кортежей.

::figure{id="ed-cf380c-seg"}

```python no-run
import sys


def solve() -> None:
    data = sys.stdin.read().split()
    s = data[0]
    n = len(s)
    m = int(data[1])

    size = 1
    while size < n:
        size <<= 1
    mat = [0] * (2 * size)
    opn = [0] * (2 * size)
    cls = [0] * (2 * size)
    for i, ch in enumerate(s):
        if ch == "(":
            opn[size + i] = 1
        else:
            cls[size + i] = 1
    for i in range(size - 1, 0, -1):
        li, ri = 2 * i, 2 * i + 1
        t = opn[li] if opn[li] < cls[ri] else cls[ri]
        mat[i] = mat[li] + mat[ri] + t
        opn[i] = opn[li] + opn[ri] - t
        cls[i] = cls[li] + cls[ri] - t

    pos = 2
    out = []
    for _ in range(m):
        lc = int(data[pos]) - 1 + size
        rc = int(data[pos + 1]) + size
        pos += 2
        lm = lo = lcl = 0
        rm = ro = rcl = 0
        while lc < rc:
            if lc & 1:
                t = lo if lo < cls[lc] else cls[lc]
                lm = lm + mat[lc] + t
                lo = lo + opn[lc] - t
                lcl = lcl + cls[lc] - t
                lc += 1
            if rc & 1:
                rc -= 1
                t = opn[rc] if opn[rc] < rcl else rcl
                rm = mat[rc] + rm + t
                ro = opn[rc] + ro - t
                rcl = cls[rc] + rcl - t
            lc >>= 1
            rc >>= 1
        t = lo if lo < rcl else rcl
        out.append(str(2 * (lm + rm + t)))
    sys.stdout.write("\n".join(out) + "\n")


solve()
```

**Время:** O(n + m log n) - сборка за O(n) и O(log n) на каждый запрос. **Дополнительная память:** O(n) для трёх плоских списков `mat`, `opn`, `cls`.
