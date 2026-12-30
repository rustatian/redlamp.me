### Разбор примера 1

После **Sorting** получаем `a = [1, 4, 6]` и **Prefix Sum** `p = [0, 1, 5, 11]`.

- `x = 0`: `pos = 0`, слева `0`, справа `11 - 0 = 11`.
- `x = 5`: `pos = 2`, слева `5 * 2 - 5 = 5`, справа `(11 - 5) - 5 * 1 = 1`, сумма `6`.
- `x = 10`: `pos = 3`, слева `10 * 3 - 11 = 19`, справа `0`.

::figure{id="ed-topka-target-eq"}

### Решение. Sorting, Prefix Sum и bisect_left

1. Сортируем `a` по возрастанию.
2. Строим `p = list(itertools.accumulate(a, initial=0))`.
3. Для каждого запроса `x` находим `pos = bisect.bisect_left(a, x)` и складываем левую часть `x * pos - p[pos]` и правую `(total - p[pos]) - x * (n - pos)`.

```python no-run
import bisect
import itertools
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    q = int(data[1])
    a = sorted(int(x) for x in data[2 : 2 + n])
    p = list(itertools.accumulate(a, initial=0))
    total = p[n]
    out = []
    for raw_x in data[2 + n : 2 + n + q]:
        x = int(raw_x)
        pos = bisect.bisect_left(a, x)
        left = x * pos - p[pos]
        right = (total - p[pos]) - x * (n - pos)
        out.append(str(left + right))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O((n + q) log n). **Дополнительная память:** O(n) на отсортированный список `a` и префиксы `p`.

### Типичные ошибки

- **Не отсортировать `a` перед `bisect_left`.** **Binary Search** выдаст бессмысленную позицию.
- **Перепутать знаки в левой или правой части.** Слева `x * pos - p[pos]`, справа `(total - p[pos]) - x * (n - pos)` (обе части всегда `>= 0`).
- **Считать наивный цикл `sum(abs(v - x) for v in a)`.** При `n = q = 50 000` это `2.5 * 10^9` шагов и таймаут.
