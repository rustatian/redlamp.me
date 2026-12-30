### Разбор примера 1

`(3, 5)` вложен в `(2, 6)` и отбрасывается. Оставшиеся `(1, 4)` и `(2, 6)`, взятые по `2` раза, дают `4` хода.

::figure{id="ed-dp2-double"}

### Решение. 2D DP + Two Pointers и суффиксные минимумы

1. Убираем вложенные отрезки (`r > max_r` после **Sorting** по `(l, -r)`).
2. Добавляем фиктивный `(0, 0)`, инициализируем `ans = 2 * n`.
3. `dp[i][j]` покрывает `[1..cur(i, j)]` дважды (`cur = max(r_i, l_j - 1)`) и `[cur+1..r_j]` один раз.
4. Для каждого `j`: обновляем `dp[0][j]`, `dp[j][j]`, перекрытия `dp[p][j]`, считаем `finish[j]`, затем с помощью **Two Pointers** `ptr` и `suf` выполняем переходы `(i, j) -> (j, k)` за `O(m)`!

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    m = int(data[1])
    segs = [(int(data[2 + 2 * i]), int(data[3 + 2 * i])) for i in range(m)]
    filt: list[tuple[int, int]] = []
    max_r = -1
    for l, r in sorted(segs, key=lambda s: (s[0], -s[1])):
        if r > max_r:
            filt.append((l, r))
            max_r = r
    k_cnt = len(filt)
    if k_cnt == 0:
        sys.stdout.write(f"{2 * n}\n")
        return
    ls = [0] + [s[0] for s in filt]
    rs = [0] + [s[1] for s in filt]
    inf = 10**18
    dp = [[inf] * (k_cnt + 1) for _ in range(k_cnt + 1)]
    finish = [0] * (k_cnt + 1)
    ans = 2 * n
    prev_ptr = 0
    best_prev_gap = 0

    for j in range(1, k_cnt + 1):
        lj, rj = ls[j], rs[j]
        while prev_ptr < j and rs[prev_ptr] < lj - 1:
            g = finish[prev_ptr] - 2 * rs[prev_ptr]
            if g < best_prev_gap:
                best_prev_gap = g
            prev_ptr += 1
        start_val = best_prev_gap + 2 * (lj - 1)
        if start_val + 1 < dp[0][j]:
            dp[0][j] = start_val + 1
        if start_val + 2 < dp[j][j]:
            dp[j][j] = start_val + 2
        for p in range(prev_ptr, j):
            cost_one = finish[p] + 1
            if cost_one < dp[p][j]:
                dp[p][j] = cost_one
            gap = lj - 1 - rs[p]
            cost_two = finish[p] + (gap if gap > 0 else 0) + 2
            if cost_two < dp[j][j]:
                dp[j][j] = cost_two
        fj = inf
        for i in range(j + 1):
            cur = rs[i] if rs[i] > lj - 1 else lj - 1
            v = dp[i][j] + (rj - cur)
            if v < fj:
                fj = v
        finish[j] = fj
        if fj + 2 * (n - rj) < ans:
            ans = fj + 2 * (n - rj)

        suf = [inf] * (j + 2)
        for i in range(j, -1, -1):
            suf[i] = dp[i][j] if dp[i][j] < suf[i + 1] else suf[i + 1]
        ptr = 0
        pref_gap = inf
        for k in range(j + 1, k_cnt + 1):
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
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(m^2). **Дополнительная память:** O(m^2).

### Типичные ошибки

- **Начинать `ans = n` вместо `2 * n`.** При пустом списке отрезков нужно `2 * n` ходов.
- **Не проверять `if lk - 1 > rj: break`.** Отрезок `k` не пересекается с `j` и должен запускаться через `start_val`, а не через `(j, k)`.
- **Забыть `dp[j][j]` (взять отрезок `j` два раза подряд).**
