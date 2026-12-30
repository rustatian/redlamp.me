:::lead
В задаче из Полена `ro24-1d` (Пасьянс «Паук» 2.0) нужно за минимум ходов положить хотя бы по `2` паука на каждую клетку `[1..n]`, добавляя `+1` в одну клетку или на любой из `m <= 2000` отрезков (каждый отрезок можно повторять). В этой главе ты научишься выбрасывать вложенные отрезки и ускорять 2D интервальное **DP** с \(O(m^3)\) до \(O(m^2)\) через **Two Pointers**!
:::

## 1. Sorting по (l, -r) и удаление вложенных отрезков {#s1}

Если один отрезок `B` целиком лежит внутри отрезка `A` (`l_A <= l_B` и `r_B <= r_A`), то `B` **никогда** не выгодно использовать: отрезок `A` стоит тот же `1` ход, но покрывает все клетки `B` и ещё дополнительные!

Чтобы удалить все вложенные отрезки за один линейный проход:

1. Выполняем **Sorting** по `(l, -r)` (сначала по возрастанию левого конца `l`, а при равном `l` по **убыванию** правого конца `r`).
2. Идём слева направо и храним `max_r = -1`. Берём отрезок `(l, r)`, только если `r > max_r`, и обновляем `max_r = r`.

После этой фильтрации у оставшихся отрезков **и левые концы `l_i`, и правые концы `r_i` строго возрастают**!

Проверим на `[(1, 3), (1, 5), (2, 4), (4, 7), (5, 6)]`:

- После **Sorting** по `(l, -r)`: `[(1, 5), (1, 3), (2, 4), (4, 7), (5, 6)]`.
- `(1, 5)`: `5 > -1` -> берём, `max_r = 5`.
- `(1, 3)`: `3 <= 5` -> вложен, выбрасываем.
- `(2, 4)`: `4 <= 5` -> вложен, выбрасываем.
- `(4, 7)`: `7 > 5` -> берём, `max_r = 7`.
- `(5, 6)`: `6 <= 7` -> вложен, выбрасываем.

Итог: `[(1, 5), (4, 7)]`!

::figure{id="dp2-drop-nested"}

Запусти код и проверь строгую монотонность:

```python
def filter_maximal(segs: list[tuple[int, int]]) -> list[tuple[int, int]]:
    out: list[tuple[int, int]] = []
    max_r = -1
    for l, r in sorted(segs, key=lambda s: (s[0], -s[1])):
        if r > max_r:
            out.append((l, r))
            max_r = r
    return out


res = filter_maximal([(1, 3), (1, 5), (2, 4), (4, 7), (5, 6)])
print("filtered:", res)
```

## 2. Одинарное покрытие отрезками (разминка) {#s2}

Сначала решим более простую задачу: покрыть `[1..n]` хотя бы **по 1 разу** (одиночная клетка стоит `1`, любой отрезок `(l, r)` стоит `1`). Заметим, что **выгоднее** не платить за дырки дважды: если отрезок `k` покрывает `[l_k, r_k]`, то перед ним можно закончить на `p` (`r_p < l_k - 1`) и доплатить `(l_k - 1 - r_p)` за дырку, либо пересечься с `p` (`r_p >= l_k - 1`) без доплаты!

Обозначим `dp[k]` как минимальную цену покрыть `[1..r_k]` с использованием отрезка `k` последним:

- либо без перекрытия: `min_{r_p < l_k - 1} (dp[p] - r_p) + (l_k - 1) + 1`;
- либо с перекрытием: `min_{r_p >= l_k - 1} dp[p] + 1`.

Так как `r_p` и `l_k` строго растут, граница `ptr` движется только вправо (**Two Pointers**!), а `pref_min = min(dp[p] - r_p)` копится на лету! Итог: \(O(m)\) вместо \(O(m^2)\)!

```python
def min_single_cover(n: int, segs: list[tuple[int, int]]) -> int:
    filtered: list[tuple[int, int]] = []
    max_r = -1
    for l, r in sorted(segs, key=lambda s: (s[0], -s[1])):
        if r > max_r:
            filtered.append((l, r))
            max_r = r
    m = len(filtered)
    ans = n
    dp = [0] * m
    ptr = 0
    pref_gap = 0  # виртуальное начало r = 0, dp = 0 -> dp - r = 0
    for k in range(m):
        lk, rk = filtered[k]
        while ptr < k and filtered[ptr][1] < lk - 1:
            cand = dp[ptr] - filtered[ptr][1]
            if cand < pref_gap:
                pref_gap = cand
            ptr += 1
        best = pref_gap + lk - 1
        for p in range(ptr, k):
            if dp[p] < best:
                best = dp[p]
        dp[k] = best + 1
        tail = dp[k] + (n - rk)
        if tail < ans:
            ans = tail
    return ans


print("single:", min_single_cover(10, [(1, 4), (3, 7), (9, 10)]))
```

## 3. Двойное покрытие за O(m^2) (мост к ro24-1d) {#s3}

В задаче из Полена `ro24-1d` каждую клетку `[1..n]` нужно покрыть **минимум `2` раза**! Ключевое наблюдение: любой отрезок выгодно использовать **не более `2` раз** (третий раз ничего не улучшает).

Упорядочим отфильтрованные отрезки `1..m` (добавив фиктивный `(0, 0)`). Состояние `dp[i][j]` (`0 <= i <= j`, `j >= 1`) это минимальная цена покрыть дважды все клетки до `cur(i, j) = max(r_i, l_j - 1)`, когда предпоследний выбранный отрезок равен `i`, а последний равен `j` (`i = 0` означает, что `j` стоит отдельно от прошлого; `i = j` означает, что `j` взяли дважды!).

Почему здесь можно перейти с \(O(m^3)\) на \(O(m^2)\)? При фиксированном `j` и растущем `k = j + 1..m` порог `r_i < l_k - 1` (когда `i` уже не дотягивается до `k`!) сдвигается **только вправо** (**Two Pointers** `ptr`):

- для всех `i < ptr` (`r_i < l_k - 1`) платим за дырку между `r_i` и `l_k - 1`, то есть нужен минимум `(dp[i][j] - r_i) + (l_k - 1)`;
- для всех `i >= ptr` (`r_i >= l_k - 1`) дырки нет, нужен просто минимум `dp[i][j]` (храним суффиксные минимумы `suf[ptr]`)!

::figure{id="dp2-two-ptrs"}

Запусти код и проверь `min_double_cover`:

```python
def min_double_cover(n: int, segs: list[tuple[int, int]]) -> int:
    filt: list[tuple[int, int]] = []
    max_r = -1
    for l, r in sorted(segs, key=lambda s: (s[0], -s[1])):
        if r > max_r:
            filt.append((l, r))
            max_r = r
    m = len(filt)
    if m == 0:
        return 2 * n
    ls = [0] + [s[0] for s in filt]
    rs = [0] + [s[1] for s in filt]
    inf = 10**18
    dp = [[inf] * (m + 1) for _ in range(m + 1)]
    finish = [0] * (m + 1)
    finish[0] = 0
    ans = 2 * n
    prev_ptr = 0
    best_prev_gap = 0  # p = 0: finish[0] - 2 * rs[0] = 0

    for j in range(1, m + 1):
        lj, rj = ls[j], rs[j]
        while prev_ptr < j and rs[prev_ptr] < lj - 1:
            g = finish[prev_ptr] - 2 * rs[prev_ptr]
            if g < best_prev_gap:
                best_prev_gap = g
            prev_ptr += 1
        # Вариант 1: j начинает новую группу (i = 0)
        start_val = best_prev_gap + 2 * (lj - 1)
        if start_val + 1 < dp[0][j]:
            dp[0][j] = start_val + 1
        if start_val + 2 < dp[j][j]:
            dp[j][j] = start_val + 2

        # Вариант 2: j перекрывается с более ранним p
        for p in range(prev_ptr, j):
            # Берём j один раз поверх p (только если j покрывает до r_p)
            cost_one = finish[p] + 1
            if cost_one < dp[p][j]:
                dp[p][j] = cost_one
            # Или j два раза подряд после p
            gap = max(0, lj - 1 - rs[p])
            cost_two = finish[p] + gap + 2
            if cost_two < dp[j][j]:
                dp[j][j] = cost_two

        # Пересчёт finish[j] (докрываем всё до rj дважды)
        fj = inf
        for i in range(j + 1):
            cur = rs[i] if rs[i] > lj - 1 else lj - 1
            v = dp[i][j] + (rj - cur)
            if v < fj:
                fj = v
        finish[j] = fj
        if fj + 2 * (n - rj) < ans:
            ans = fj + 2 * (n - rj)

        # Продвигаем (i, j) -> (j, k) через Two Pointers
        suf = [inf] * (j + 2)
        for i in range(j, -1, -1):
            suf[i] = dp[i][j] if dp[i][j] < suf[i + 1] else suf[i + 1]
        ptr = 0
        pref_gap = inf
        for k in range(j + 1, m + 1):
            lk = ls[k]
            if lk - 1 > rj:
                break
            while ptr <= j and rs[ptr] < lk - 1:
                cur_val = rs[ptr] if rs[ptr] > lj - 1 else lj - 1
                g = dp[ptr][j] - cur_val
                if g < pref_gap:
                    pref_gap = g
                ptr += 1
            best_tr = pref_gap + lk - 1
            if suf[ptr] < best_tr:
                best_tr = suf[ptr]
            if best_tr + 1 < dp[j][k]:
                dp[j][k] = best_tr + 1
    return ans


print("double:", min_double_cover(6, [(1, 4), (2, 6), (3, 5)]))
```

:::rule
**Правило Sorting для вложенных отрезков.** При удалении вложенных отрезков сортируй по `(l, -r)`, а не `(l, r)`. Если отсортировать по `(l, r)`, короткий отрезок `(1, 3)` встанет перед `(1, 5)` и ошибочно попадёт в ответ!
:::

## 4. Что нужно запомнить {#s4}

- После **Sorting** по `(l, -r)` и фильтрации `r > max_r` оба конца `l_i` и `r_i` строго возрастают.
- Если отрезок можно брать сколько угодно раз и нужно минимум `2` покрытия на клетку, брать его больше `2` раз никогда не нужно.
- Сумму штрафа за непокрытый хвост `[r_j + 1..n]` всегда инициализируй с `ans = 2 * n` (решение без отрезков).

## 5. Как решать задачи этой главы {#s5}

1. В тренажёре **Тренажёр: фильтрация вложенных отрезков** реализуй **Sorting** по `(l, -r)` и отбор `r > max_r`.
2. В задаче одинарного покрытия отрезками примени `pref_gap` и **Two Pointers**.
3. В задаче двойного покрытия отрезками собери 2D `dp[i][j]` с ускорением через **Two Pointers** и суффиксные минимумы.
4. Переходи к задаче из Полена `ro24-1d`.
