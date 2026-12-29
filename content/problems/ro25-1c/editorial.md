Разберём примеры со строкой `s = abcabcabcddcd` длины \(n = 13\).

- При \(q = 2\) любая сжатая запись из двух символов имеет вид `1` цифра и `1` буква (например, `9a`), а значит описывает строку длины не больше `9`. Для \(n = 13\) ответ `-1`.
- При \(q = 3\) можно записать двузначное число и одну букву: `13c`. В исходной строке буква `c` стоит на `4` позициях, поэтому нужно \(13 - 4 = 9\) замен.
- При \(q = 8\) строка разбивается на два блока: `3abc` (длина `4`, `0` замен) и `4d` (длина `2`, `1` замена `c -> d`). Итого длина `6` и `1` замена.

### Когда ответ равен -1 и сколько стоит один блок

Каждый блок `[a][f]` тратит не меньше `2` символов (минимум одна цифра и одна буква), поэтому два и более блока всегда имеют длину не меньше `4`. Одним блоком при \(n \le 500\) минимально возможная длина равна:

- `2` при \(n \le 9\) (например, `9a`);
- `3` при \(10 \le n \le 99\) (например, `99a`);
- `4` при \(100 \le n \le 500\) (например, `500a`).

Если \(q\) меньше этого минимума, ответ сразу `-1`.

Теперь зафиксируем отрезок `s[l..r-1]` длины \(L = r - l\) и запишем его одним блоком `[a][f]` с длиной шаблона \(p = |f|\) (где \(p\) делит \(L\) и \(a = L / p\)). Позиции с одинаковым остатком \(j \bmod p\) внутри отрезка должны получить одну и ту же букву `f[j]`. Чтобы минимизировать число замен в каждом столбце остатка \(j\), выгодно поставить букву, которая встречается в этом столбце чаще всего.

:::rule
**Правило.** Минимальное число замен, чтобы сделать отрезок `s[l..r-1]` длиной \(L = a \cdot p\) периодическим с периодом \(p\), равно сумме \((a - \text{max\_freq}_j)\) по всем \(j = 0, \dots, p - 1\). Длина сжатого блока равна \(p + \text{digits}(a)\).
:::

В простой подзадаче \(n \le 50\) достаточно перебирать все тройки `(l, r, p)` внутри Dynamic Programming `dp[i][c]` (минимум замен для префикса длины `i` при сжатой длине `c`). При \(n \le 500\) наивный проход по всем `(l, r, p, c)` делает слишком много операций.

### Решение 1. Dynamic Programming с отдельным состоянием для `a = 1` и отсечениями

Выделим три оптимизации, которые оставляют ответ строго точным и ускоряют расчёт в десятки раз:

1. **Блоки с `a = 1` за O(n · q).** Когда \(a = 1\), блок `1` + подстрока требует `0` замен и тратит \(1 + L\) символов. Вместо перебора всех \((l, r)\) заводим второе состояние `lit[i][c]`: префикс длины `i` оканчивается открытым блоком `a = 1`. Начать новый блок на шаге `i` стоит `+2` к длине (`1` и первая буква), а продлить открытый блок на одну букву стоит `+1`.
2. **Предподсчёт блоков с \(a \ge 2\) за O(n<sup>2</sup> log n).** Для фиксированного периода \(p\) и каждого остатка \(r_0 \in [0, p - 1]\) за один проход находим стоимость столбца `col_costs[a][pos]` для всех \(a \ge 2\), а затем Sliding Window длины \(p\) по `pos` за O(1) даёт сумму по всем \(p\) столбцам. Поскольку при росте делителя \(p\) длина блока \(p + \text{digits}(L / p)\) не убывает, для каждой пары `(l, r)` оставляем только те блоки, которые строго уменьшают число замен и строго лучше верхней границы `ub`.
3. **Сжатие состояния `dp[i]` и ранняя остановка.** Если в `dp[i][c]` уже выполнено \(c + 1 + (n - i) \le q\) (или в `lit[i][c]` выполнено \(c + (n - i) \le q\)), оставшийся хвост строки можно дописать без замен как блок с `a = 1`: сразу обновляем лучший ответ `ans` и не расширяем такие состояния дальше. Из остальных состояний на слое `i` оставляем только те пары `(c, v)`, где `v` строго убывает с ростом `c`. Две индексные таблицы `start_by_v` и `end_by_c` за O(1) выделяют точный срез пар, в которых \(v + \text{diff} < \text{ans}\) и хватает длины на остаток строки.

::figure{id="periodic-voting"}

```python no-run
import sys


def solve() -> None:
    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    q = int(data[1])
    raw_s = data[2]

    min_all = 2 if n <= 9 else (3 if n <= 99 else 4)
    if q < min_all:
        print(-1)
        return

    arr = [b - 97 for b in raw_s]
    cnt_all = [0] * 26
    for x in arr:
        cnt_all[x] += 1
    ub = n - max(cnt_all)

    for k in range(max(0, q - 5), min(n, q - 2) + 1):
        rem = n - k
        if rem <= 0:
            continue
        drem = 1 if rem < 10 else (2 if rem < 100 else 3)
        if (0 if k == 0 else k + 1) + drem + 1 <= q:
            f = [0] * 26
            for x in arr[k:]:
                f[x] += 1
            cand = rem - max(f)
            if cand < ub:
                ub = cand
            f = [0] * 26
            for x in arr[:rem]:
                f[x] += 1
            cand = rem - max(f)
            if cand < ub:
                ub = cand

    best_lr = [[ub] * (n + 1) for _ in range(n)]
    last_blen_lr = [[-1] * (n + 1) for _ in range(n)]
    trans_by_l: list[list[tuple[int, int, int]]] = [[] for _ in range(n)]
    max_p = min(n // 2, q - 1)

    for p in range(1, max_p + 1):
        max_a = n // p
        col_costs: list[list[int]] = [[] for _ in range(max_a + 1)]
        for a in range(2, max_a + 1):
            col_costs[a] = [0] * (n - (a - 1) * p)
        for r0 in range(p):
            seq = arr[r0::p]
            m = len(seq)
            for i in range(m):
                freq = [0] * 26
                freq[seq[i]] = 1
                mx = 1
                pos = r0 + i * p
                lim_a = m - i
                if lim_a > max_a:
                    lim_a = max_a
                for a in range(2, lim_a + 1):
                    c = seq[i + a - 1]
                    nv = freq[c] + 1
                    freq[c] = nv
                    if nv > mx:
                        mx = nv
                    col_costs[a][pos] = a - mx
        for a in range(2, max_a + 1):
            da = 1 if a < 10 else (2 if a < 100 else 3)
            blen = p + da
            if blen > q:
                break
            length = a * p
            if blen >= length + 1:
                continue
            cc = col_costs[a]
            s_win = sum(cc[:p])
            if s_win < best_lr[0][length]:
                best_lr[0][length] = s_win
                if last_blen_lr[0][length] == blen:
                    tl = trans_by_l[0]
                    for idx in range(len(tl) - 1, -1, -1):
                        if tl[idx][0] == length and tl[idx][1] == blen:
                            tl[idx] = (length, blen, s_win)
                            break
                else:
                    last_blen_lr[0][length] = blen
                    trans_by_l[0].append((length, blen, s_win))
            for l_pos in range(1, n - length + 1):
                s_win += cc[l_pos + p - 1] - cc[l_pos - 1]
                r_pos = l_pos + length
                if s_win < best_lr[l_pos][r_pos]:
                    best_lr[l_pos][r_pos] = s_win
                    if last_blen_lr[l_pos][r_pos] == blen:
                        tl = trans_by_l[l_pos]
                        for idx in range(len(tl) - 1, -1, -1):
                            if tl[idx][0] == r_pos and tl[idx][1] == blen:
                                tl[idx] = (r_pos, blen, s_win)
                                break
                    else:
                        last_blen_lr[l_pos][r_pos] = blen
                        trans_by_l[l_pos].append((r_pos, blen, s_win))

    target_saved = n - q
    min_suf = [0] * (n + 1)
    for rem in range(1, n + 1):
        min_suf[rem] = 2 if rem <= 9 else (3 if rem <= 99 else 4)

    inf = ub
    dp = [[inf] * (q + 1) for _ in range(n + 1)]
    lit = [[inf] * (q + 1) for _ in range(n + 1)]
    dp[0][0] = 0
    ans = ub

    for i in range(n):
        dpi = dp[i]
        liti = lit[i]
        c_done_dp = i - target_saved - 1
        c_done_lit = i - target_saved
        if i >= 1 and i + 1 <= q and liti[i + 1] > 0:
            liti[i + 1] = 0
        c_hi = q if q < i + 1 else i + 1

        if c_done_dp >= 0:
            lim = c_done_dp if c_done_dp <= q else q
            for c in range(lim + 1):
                v = dpi[c]
                if v < ans:
                    ans = v
        if c_done_lit >= 0:
            lim = c_done_lit if c_done_lit <= q else q
            for c in range(lim + 1):
                lv = liti[c]
                if lv < ans:
                    ans = lv

        best = ans
        c_start = c_done_dp + 1 if c_done_dp >= 0 else 0
        pareto: list[tuple[int, int]] = []
        for c in range(c_start, c_hi + 1):
            v = dpi[c]
            lv = liti[c]
            if lv < v:
                v = lv
            if v < best:
                best = v
                pareto.append((c, v))

        lit_next = lit[i + 1]
        for c, v in pareto:
            c2 = c + 2
            if c2 <= q and v < lit_next[c2]:
                lit_next[c2] = v
        lit_start = c_done_lit + 1 if c_done_lit >= 0 else 0
        lit_hi = q - 1 if q - 1 < c_hi else c_hi
        for c in range(lit_start, lit_hi + 1):
            lv = liti[c]
            if lv < ans and lv < lit_next[c + 1]:
                lit_next[c + 1] = lv

        if not pareto:
            continue

        m_p = len(pareto)
        end_by_c = [0] * (q + 1)
        idx = 0
        for c_val in range(q + 1):
            while idx < m_p and pareto[idx][0] <= c_val:
                idx += 1
            end_by_c[c_val] = idx

        start_by_v = [m_p] * (ans + 1)
        idx = m_p
        for v_lim in range(ans + 1):
            while idx > 0 and pareto[idx - 1][1] < v_lim:
                idx -= 1
            start_by_v[v_lim] = idx

        min_v = pareto[-1][1]
        min_c = pareto[0][0]
        for r_pos, blen, diff in trans_by_l[i]:
            limit_v = ans - diff
            if limit_v <= min_v:
                continue
            max_c = q - blen - min_suf[n - r_pos]
            if max_c < min_c:
                continue
            lo = start_by_v[limit_v]
            hi = end_by_c[max_c]
            if lo >= hi:
                continue
            dpr = dp[r_pos]
            for c, v in pareto[lo:hi]:
                nv = v + diff
                nc = c + blen
                if nv < dpr[nc]:
                    dpr[nc] = nv

    dpn = dp[n]
    litn = lit[n]
    for c in range(q + 1):
        if dpn[c] < ans:
            ans = dpn[c]
        if litn[c] < ans:
            ans = litn[c]
    print(ans if ans <= n else -1)


solve()
```

**Время:** O(n<sup>2</sup> log n + n<sup>2</sup> · q) в худшем случае с отсечением по Парето и верхней границе ответа: предподсчёт стоимостей всех периодических блоков занимает O(n<sup>2</sup> log n), переходы блоков с `a = 1` работают за O(n · q), а индексные таблицы `start_by_v` и `end_by_c` сужают внутренний цикл. **Дополнительная память:** O(n<sup>2</sup> log n + n · q) на хранение не доминируемых переходов и таблиц Dynamic Programming.

### Типичные ошибки

- **Пропускать цифру `1` перед одиночным блоком.** По условию блок с \(a_i = 1\) всё равно записывается с цифрой `1`: например, `1ab` имеет длину `3`, а не `2`.
- **Забыть про число цифр в `a_i`.** Повтор `10a` занимает `3` символа, а `100a` занимает `4`; поэтому при \(n = 10, q = 3\) блок `5ab` имеет ту же длину `3`, что и `10a`, но может требовать меньше замен.
- **Считать ответ `-1` только при `q < 2`.** Уже при \(n = 10, q = 2\) и при \(n = 100, q = 3\) сжатой записи не существует.
