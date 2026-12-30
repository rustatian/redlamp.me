### Разбор примера 1

- `n = 1`: `1 x 1` (`d = 0`) -> `1`.
- `n = 2`: `1 x 2` и `2 x 1` (`d = 0`) -> `2`.
- `n = 4`: `2 x 2` (`d = 0`) -> `1`.
- `n = 5`: `s_min = 5`, пара `(2, 3)` (`d = 1`, `p4[1] = 4`), `a != b` -> `2 * 4 = 8`.

::figure{id="ed-dp1-poly"}

### Решение. isqrt + предпосчёт p4 до максимального d

1. Для всех запросов находим `s_min` через `math.isqrt(n)` и максимальный `d_max`.
2. Один раз строим `p4[0..d_max]` четырьмя проходами разбиений.
3. Для каждого `n` перебираем пары `(a, b)` с `a <= b, a + b == s_min, a * b >= n` (учитывая `a * b - n <= d_max`) и суммируем `p4[a * b - n]` (x2 если `a != b`).

```python no-run
import math
import sys


def main() -> None:
    data = sys.stdin.read().split()
    t = int(data[0])
    mod = int(data[1])
    ns = [int(data[2 + i]) for i in range(t)]
    s_mins: list[int] = []
    d_max = 0
    for n in ns:
        h = math.isqrt(n)
        if h * h == n:
            sm = 2 * h
        elif h * (h + 1) >= n:
            sm = 2 * h + 1
        else:
            sm = 2 * h + 2
        s_mins.append(sm)
        a_mid = sm // 2
        d = a_mid * (sm - a_mid) - n
        if d > d_max:
            d_max = d

    p4 = [0] * (d_max + 1)
    p4[0] = 1
    for _ in range(4):
        for part in range(1, d_max + 1):
            for s in range(part, d_max + 1):
                p4[s] = (p4[s] + p4[s - part]) % mod

    out: list[str] = []
    for n, sm in zip(ns, s_mins):
        ans = 0
        a = sm // 2
        while a >= 1:
            b = sm - a
            d = a * b - n
            if d < 0:
                break
            ways = p4[d]
            ans = (ans + (ways if a == b else 2 * ways)) % mod
            a -= 1
        out.append(str(ans))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O(D^2 + t * n^(1/4)), где `D <= 634`. **Дополнительная память:** O(D).

### Типичные ошибки

- **Считать `p4` заново для каждого запроса `n`.** При `t = 10 000` это приведёт к таймауту.
- **Перебирать `a` от `1` до `sm // 2` без остановки при `a * b < n`.** Идя от `a = sm // 2` вниз с `break` при `d < 0`, мы делаем всего `O(n^(1/4))` шагов!
- **Забыть множитель `2` при `a != b`.** Прямоугольники `a x b` и `b x a` различны.
