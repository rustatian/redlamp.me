### Разбор примера 1

Отрезки `(1, 4)`, `(3, 7)` и `(9, 10)` покрывают все клетки кроме `8`, поэтому ответ `3 + 1 = 4`.

::figure{id="ed-dp2-single"}

### Решение. Фильтр вложенных + DP с Two Pointers

1. Отбрасываем вложенные отрезки через **Sorting** по `(l, -r)` и `r > max_r`.
2. Ставим `ans = n` (игнорируя все отрезки).
3. Поддерживаем `ptr` (`r_ptr < l_k - 1`) и `pref_gap = min(dp[p] - r_p)` (старт `0` для виртуального `(0, 0)`).
4. Для `k`: `dp[k] = min(pref_gap + l_k - 1, min_{p=ptr..k-1} dp[p]) + 1`, обновляем `ans = min(ans, dp[k] + n - r_k)`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    m = int(data[1])
    segs = [(int(data[2 + 2 * i]), int(data[3 + 2 * i])) for i in range(m)]
    filtered: list[tuple[int, int]] = []
    max_r = -1
    for l, r in sorted(segs, key=lambda s: (s[0], -s[1])):
        if r > max_r:
            filtered.append((l, r))
            max_r = r
    k_cnt = len(filtered)
    ans = n
    dp = [0] * k_cnt
    ptr = 0
    pref_gap = 0
    for k in range(k_cnt):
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
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(m^2) в худшем случае при `m <= 3000`. **Дополнительная память:** O(m).

### Типичные ошибки

- **Создавать список длины `n`.** При `n = 10^9` это вызовет ошибку памяти.
- **Забыть `ans = n` для `m == 0` или очень коротких отрезков.**
- **Ставить `<=` вместо `<` в `filtered[ptr][1] < lk - 1`.** Отрезки `(1, 4)` и `(5, 7)` стыкуются без дырки.
