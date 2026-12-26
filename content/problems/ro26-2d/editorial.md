Разберём маленький пример: \(n = 4\), `a = aabb`, `b = 0101`. Операция одновременно меняет соседние пары \((a_i, b_i)\) и \((a_{i+1}, b_{i+1})\). Пузырьковой Sorting можно получить любую Permutation пар \( (a_i, b_i) \), и только их: набор пар для каждой буквы \(c\) остаётся неизменным (число пар `(c, 0)` равно \(z_c\), число пар `(c, 1)` равно \(o_c\)).

### Разбиение палиндрома на симметричные пары

Чтобы строка \(a'\) была палиндромом, не более одной буквы может иметь нечётное количество вхождений (и ровно одна при нечётном \(n\)). Если \(n\) нечётно, перебираем возможный бит центра \(b_{\text{mid}} \in \{0, 1\}\) из доступных у центральной буквы.

Оставшиеся позиции разбиваются на \(m = \lfloor n / 2 \rfloor\) зеркальных пар \((i, n + 1 - i)\) с одинаковой буквой \(c\). Каждая буква должна иметь \(z_c \equiv o_c \pmod 2\). Выбираем для каждой буквы число смешанных пар `M` (содержащих одну `0` и одну `1`), обозначим его \(x_c\); оно имеет ту же чётность, что \(z_c\) и \(o_c\). Тогда число пар `00` равно \(u_c = (z_c - x_c)/2\), а число пар `11` равно \(v_c = (o_c - x_c)/2\).

Заметим, что глобальные суммы \(s_0 = \sum u_c\) и \(s_1 = \sum v_c\) полностью определяются одной суммой \(s_M = \sum x_c\): \(s_0 = (Z - s_M)/2\) и \(s_1 = (O - s_M)/2\). Поэтому Dynamic Programming (свёртка по \(s_M\)) считает взвешенную сумму:

\[W(s_M) = s_0! \cdot s_1! \cdot s_M! \cdot \sum_{\sum x_c = s_M} \prod_c \frac{1}{u_c!\,v_c!\,x_c!}\]

Это ровно число способов расставить буквы на \(s_0\) позициях типа `0`, \(s_1\) позициях типа `1` и \(s_M\) позициях типа `M`.

::figure{id="pair-decomp"}

### Решение 1. Свёртка по \(s_M\) и комбинаторный подсчёт блоков в \(b'\)

:::rule
**Правило.** Число отрезков единиц в строке из 0 и 1 равно половине числа смен соседних бит (с учётом граничных единиц). Для зеркальных пар \(P_1, \dots, P_m \in \{0, 1, M\}\) каждый максимальный блок из `M` даёт ровно \(+1\) отрезок единиц, а каждое переключение ориентации (`01` на `10` или обратно) внутри блока из `M` даёт ещё \(+1\).
:::

Отдельно считаем переходы между `0` и `1`: если после сжатия соседних одинаковых бит осталось \(R\) чередующихся серий нулей и единиц, то есть \(R - 1\) границ между сериями и \(s_0 + s_1 - R\) внутренних стыков. В эти стыки и границы вставляем блоки `M`: \(j\) разрывов внутри серий (\(\binom{s_0+s_1-R}{j}\) способов) и \(r_c\) разрывов между сериями (\(\binom{R-1}{r_c}\) способов), плюс флаги \(l_m, r_m \in \{0, 1\}\) для блоков `M` снаружи и в центре. Число переключений ориентаций \(d\) однозначно фиксируется требуемым \(k\), а множитель для `M` сворачивается через тождество:

\[\binom{s_M - 1}{c_M - 1}\binom{s_M - c_M}{d} = \binom{s_M - 1}{d}\binom{s_M - 1 - d}{c_M - 1}\]

В коде учитываем отдельно базовые случаи `k == 0`, `s0 == s1 == 0` и `sm == 0`. Множитель \(W(s_M)\) умножается на число подходящих расстановок \(b'\) для `(s0, s1, sm, bm, k)`.

```python no-run
import sys


def solve() -> None:
    MOD = 1_000_000_007
    MAXN = 205
    fact = [1] * MAXN
    for i in range(1, MAXN):
        fact[i] = fact[i - 1] * i % MOD
    inv_fact = [1] * MAXN
    inv_fact[MAXN - 1] = pow(fact[MAXN - 1], MOD - 2, MOD)
    for i in range(MAXN - 2, -1, -1):
        inv_fact[i] = inv_fact[i + 1] * (i + 1) % MOD
    pow2 = [1] * MAXN
    for i in range(1, MAXN):
        pow2[i] = pow2[i - 1] * 2 % MOD

    comb = [[0] * MAXN for _ in range(MAXN)]
    comb[0][0] = 1
    for i in range(1, MAXN):
        comb[i][0] = 1
        row = comb[i]
        prev = comb[i - 1]
        for j in range(1, i + 1):
            v = prev[j - 1] + prev[j]
            row[j] = v - MOD if v >= MOD else v

    def count_b(s0: int, s1: int, sm: int, bm: int, k: int) -> int:
        if k < 0:
            return 0
        if k == 0:
            return 1 if (s1 == 0 and sm == 0 and bm != 1) else 0
        if s0 == 0 and s1 == 0:
            if sm == 0:
                return 1 if (bm == 1 and k == 1) else 0
            return 2 * comb[sm - 1][k - 1] % MOD if k <= sm else 0
        if sm == 0:
            ans = 0
            for f in (0, 1):
                for l in (0, 1):
                    pen = f + (1 if (bm != -1 and l == 1 - bm) else 0)
                    r_cnt = k + 1 - pen
                    if r_cnt < 1:
                        continue
                    if f == l:
                        if (r_cnt & 1) == 0:
                            continue
                        a = (r_cnt + 1) >> 1 if f == 0 else r_cnt >> 1
                        b = r_cnt - a
                    else:
                        if (r_cnt & 1) == 1:
                            continue
                        a = b = r_cnt >> 1
                    if (s0 == 0 and a > 0) or (s1 == 0 and b > 0) or a > s0 or b > s1:
                        continue
                    w0 = 1 if s0 == 0 else comb[s0 - 1][a - 1]
                    w1 = 1 if s1 == 0 else comb[s1 - 1][b - 1]
                    ans = (ans + w0 * w1) % MOD
            return ans

        m01 = s0 + s1
        groups = {}
        for f in (0, 1):
            for l in (0, 1):
                for lm in (0, 1):
                    for rm in (0, 1):
                        pen = (0 if lm else f) + (0 if (rm or bm == -1 or l != 1 - bm) else 1)
                        bnd = lm + rm
                        key = (pen, bnd)
                        arr = groups.get(key)
                        if arr is None:
                            arr = [0] * (m01 + 1)
                            groups[key] = arr
                        r_start = 1 if f == l else 2
                        for r_cnt in range(r_start, m01 + 1, 2):
                            if f == l:
                                a = (r_cnt + 1) >> 1 if f == 0 else r_cnt >> 1
                                b = r_cnt - a
                            else:
                                a = b = r_cnt >> 1
                            if (s0 == 0 and a > 0) or (s1 == 0 and b > 0) or a > s0 or b > s1:
                                continue
                            w0 = 1 if s0 == 0 else comb[s0 - 1][a - 1]
                            w1 = 1 if s1 == 0 else comb[s1 - 1][b - 1]
                            arr[r_cnt] = (arr[r_cnt] + w0 * w1) % MOD

        ans = 0
        for (pen, bnd), arr in groups.items():
            k0 = k - pen + 1
            for r_cnt in range(1, m01 + 1):
                wr = arr[r_cnt]
                if wr == 0:
                    continue
                rem_gap = m01 - r_cnt
                j_lo = k0 - r_cnt - bnd - (sm - 1)
                if j_lo < 0:
                    j_lo = 0
                j_hi = k0 - r_cnt - bnd
                if j_hi > rem_gap:
                    j_hi = rem_gap
                if j_lo > j_hi:
                    continue
                c_m01 = comb[rem_gap]
                c_r1 = comb[r_cnt - 1]
                s_r = 0
                for j in range(j_lo, j_hi + 1):
                    base = j + bnd
                    d = k0 - r_cnt - base
                    c_rem = comb[sm - 1 - d]
                    r_lo = 1 - base
                    if r_lo < 0:
                        r_lo = 0
                    r_hi = sm - d - base
                    if r_hi > r_cnt - 1:
                        r_hi = r_cnt - 1
                    if r_lo > r_hi:
                        continue
                    ms = 0
                    for rc in range(r_lo, r_hi + 1):
                        ms = (ms + c_r1[rc] * pow2[rc + base] % MOD * c_rem[rc + base - 1]) % MOD
                    s_r = (s_r + c_m01[j] * comb[sm - 1][d] % MOD * ms) % MOD
                ans = (ans + wr * s_r) % MOD
        return ans

    data = sys.stdin.buffer.read().split()
    u_cnt = int(data[1])
    idx = 2
    out = []
    for _ in range(u_cnt):
        n = int(data[idx])
        k = int(data[idx + 1])
        a = data[idx + 2]
        b = data[idx + 3]
        idx += 4
        odd = n & 1
        cnt_z = [0] * 26
        cnt_o = [0] * 26
        for i in range(n):
            c = a[i] - 97
            if b[i] == 48:
                cnt_z[c] += 1
            else:
                cnt_o[c] += 1
        odds = [c for c in range(26) if (cnt_z[c] + cnt_o[c]) & 1]
        if len(odds) != odd:
            out.append("0")
            continue
        zeros = sum(cnt_z)
        ones = n - zeros
        if odd:
            c_mid = odds[0]
            centers = []
            if cnt_z[c_mid] > 0:
                centers.append(0)
            if cnt_o[c_mid] > 0:
                centers.append(1)
        else:
            c_mid = -1
            centers = [-1]

        ans = 0
        for bm in centers:
            if bm == 0:
                cnt_z[c_mid] -= 1
            elif bm == 1:
                cnt_o[c_mid] -= 1
            z_rem = zeros - (1 if bm == 0 else 0)
            o_rem = ones - (1 if bm == 1 else 0)
            ok = True
            active = []
            for c in range(26):
                zc = cnt_z[c]
                oc = cnt_o[c]
                if zc == 0 and oc == 0:
                    continue
                if (zc & 1) != (oc & 1):
                    ok = False
                    break
                active.append((zc, oc))
            if ok:
                max_sm = z_rem if z_rem < o_rem else o_rem
                dp_sm = [1]
                for zc, oc in active:
                    x_start = zc & 1
                    x_end = zc if zc < oc else oc
                    lim = min(max_sm, len(dp_sm) - 1 + x_end)
                    ndp = [0] * (lim + 1)
                    for prev_s, pv in enumerate(dp_sm):
                        if pv == 0:
                            continue
                        hi = x_end if prev_s + x_end <= lim else lim - prev_s
                        for x in range(x_start, hi + 1, 2):
                            u = (zc - x) >> 1
                            v = (oc - x) >> 1
                            term = pv * inv_fact[x] % MOD * inv_fact[u] % MOD * inv_fact[v] % MOD
                            ndp[prev_s + x] = (ndp[prev_s + x] + term) % MOD
                    dp_sm = ndp
                start_sm = z_rem & 1
                for sm in range(start_sm, min(max_sm, len(dp_sm) - 1) + 1, 2):
                    ways_a = dp_sm[sm]
                    if ways_a == 0:
                        continue
                    s0 = (z_rem - sm) >> 1
                    s1 = (o_rem - sm) >> 1
                    cb = count_b(s0, s1, sm, bm, k)
                    if cb:
                        mult = fact[s0] * fact[s1] % MOD * fact[sm] % MOD * ways_a % MOD
                        ans = (ans + mult * cb) % MOD
            if bm == 0:
                cnt_z[c_mid] += 1
            elif bm == 1:
                cnt_o[c_mid] += 1
        out.append(str(ans))
    sys.stdout.write("\n".join(out) + "\n")


solve()
```

**Время:** O(n<sup>4</sup>) на один тест в худшем случае из-за четырёх вложенных циклов по `sm`, `r_cnt`, `j` и `rc` (на тесте с `n = 200` и `k = 50` внутренний цикл выполняет около 1.4 млн итераций, что хорошо укладывается в лимиты Python; свёртка по буквам занимает O(n<sup>2</sup>)). **Дополнительная память:** O(n<sup>2</sup>) на таблицу биномиальных коэффициентов `comb` и O(n) на Array для Factorial и свёртки.

### Типичные ошибки

- **Забыть связь между `a` и `b`.** Переставлять `a` и `b` по отдельности нельзя: счётчики `(z_c, o_c)` считаются раздельно для каждой буквы `c`.
- **Неправильно учесть границу при `M` снаружи или в центре.** Если первый блок равен `M`, он уже добавляет свой вклад, поэтому штраф за `f = 1` не начисляется (аналогично у центра при `r_m = 1`).
