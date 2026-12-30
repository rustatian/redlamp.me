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
            best_prev_gap = min(best_prev_gap, g)
            prev_ptr += 1
        start_val = best_prev_gap + 2 * (lj - 1)
        dp[0][j] = min(dp[0][j], start_val + 1)
        dp[j][j] = min(dp[j][j], start_val + 2)
        for p in range(prev_ptr, j):
            cost_one = finish[p] + 1
            dp[p][j] = min(dp[p][j], cost_one)
            cost_two = finish[p] + 2
            dp[j][j] = min(dp[j][j], cost_two)
        fj = inf
        for i in range(j + 1):
            cur = max(rs[i], lj - 1)
            v = dp[i][j] + (rj - cur)
            fj = min(fj, v)
        finish[j] = fj
        ans = min(ans, fj + 2 * (n - rj))

        suf = [inf] * (j + 2)
        for i in range(j, -1, -1):
            suf[i] = min(dp[i][j], suf[i + 1])
        ptr = 0
        pref_gap = inf
        for k in range(j + 1, k_cnt + 1):
            lk = ls[k]
            if lk - 1 > rj:
                break
            while ptr <= j and rs[ptr] < lk - 1:
                cur_val = max(rs[ptr], lj - 1)
                g = dp[ptr][j] - cur_val
                pref_gap = min(pref_gap, g)
                ptr += 1
            best_tr = min(pref_gap + lk - 1, suf[ptr])
            dp[j][k] = min(dp[j][k], best_tr + 1)
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(m^2). **Дополнительная память:** O(m^2).

### Типичные ошибки

- **Начинать `ans = n` вместо `2 * n`.** При пустом списке отрезков нужно `2 * n` ходов.
- **Не проверять `if lk - 1 > rj: break`.** Отрезок `k` не пересекается с `j` и должен запускаться через `start_val`, а не через `(j, k)`.
- **Забыть `dp[j][j]` (взять отрезок `j` два раза подряд).**
