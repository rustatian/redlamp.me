### Разбор примера 1

Для `"aabac"` при `q = 4`:

- `"5a"` имеет длину `2 <= 4` и требует `2` замены (`'b' -> 'a'`, `'c' -> 'a'`).
- Разбить на `2` блока длиной записи `4` (`[L1][c1][L2][c2]`): `"4a1c"` требует `1` замену (`'b' -> 'a'` в `"aaba"`, затем `"c"`)!

Ответ: `1`!

::figure{id="ed-dp3-rle"}

### Решение. 2D DP dp[i][c] с отсечением невозможности

1. Если `q < len(str(n)) + 1`, сразу выводим `-1`.
2. `dp[0][c] = 0` для всех `0 <= c <= q`.
3. Для каждого правого конца `i = 1..n` идём левым концом `j = i - 1..0`, поддерживая частоты букв и `best = max_freq` за `O(1)`.
4. `length = i - j`, `cost = len(str(length)) + 1`, `edits = length - best`. При `cost <= q` обновляем `dp[i][c] = min(dp[i][c], dp[j][c - cost] + edits)`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    q = int(data[0])
    s = data[1]
    n = len(s)
    if q < len(str(n)) + 1:
        sys.stdout.write("-1\n")
        return
    inf = 10**9
    dp = [[inf] * (q + 1) for _ in range(n + 1)]
    for c in range(q + 1):
        dp[0][c] = 0
    for i in range(1, n + 1):
        cnt = [0] * 26
        best = 0
        for j in range(i - 1, -1, -1):
            idx = ord(s[j]) - 97
            v = cnt[idx] + 1
            cnt[idx] = v
            if v > best:
                best = v
            length = i - j
            cost = len(str(length)) + 1
            if cost > q:
                continue
            edits = length - best
            prev = dp[j]
            cur = dp[i]
            for c in range(cost, q + 1):
                cand = prev[c - cost] + edits
                if cand < cur[c]:
                    cur[c] = cand
    ans = dp[n][q]
    sys.stdout.write(f"{-1 if ans >= inf else ans}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n^2 * q). **Дополнительная память:** O(n * q).

### Типичные ошибки

- **Не писать явную единицу `1` перед одиночной буквой.** По условию `"c"` кодируется как `"1c"` (длина `2`).
- **Забыть проверку `q < len(str(n)) + 1`.** Тогда для `"abcde"` и `q = 1` нужно вывести `-1`.
- **Пересчитывать частоты `[j..i)` вложенным циклом.** Идя `j` от `i - 1` к `0`, частоты обновляются за `O(1)`.
