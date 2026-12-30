### Разбор примера 1

Для `"abxabcyabc"`, `a = 2, p = 3`:

- `col_cost[0]` (`'a', 'a'`) = `0`, `col_cost[1]` (`'b', 'b'`) = `0`, `col_cost[2]` (`'x', 'c'`) = `1` -> окно `l = 0`: `0 + 0 + 1 = 1`.
- Сдвиг к `l = 1`: прибавляем `col_cost[3]` (`'a', 'y'` -> `1`), вычитаем `col_cost[0]` (`0`) -> `2`.

Минимум по всем окнам равен `1`.

::figure{id="ed-topka-per-win"}

### Решение. Столбцы + Sliding Window

1. Вычисляем `num_cols = n - (a - 1) * p` и заполняем `col_cost[pos] = a - max_freq` по позициям `pos, pos + p, ..., pos + (a - 1) * p`.
2. Считаем `win = sum(col_cost[:p])`.
3. Сдвигаем окно `l = 1..n - a * p`: `win += col_cost[l + p - 1] - col_cost[l - 1]` и обновляем `ans`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    a = int(data[0])
    p = int(data[1])
    s = data[2]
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
    sys.stdout.write(f"{ans}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n * a). **Дополнительная память:** O(n) на `col_cost`.

### Типичные ошибки

- **Вычислять `num_cols = n - a * p`.** Последний нужный столбец для окна `l = n - a * p` имеет индекс `l + p - 1 = n - (a - 1) * p - 1`, поэтому `num_cols = n - (a - 1) * p`.
- **Считать `sum(col_cost[l : l + p])` заново на каждом шаге.** Это замедляет окно с `O(n)` до `O(n * p)`.
- **Останавливаться при `l < n - a * p`.** Последнее допустимое окно начинается ровно в `l = n - a * p`.
