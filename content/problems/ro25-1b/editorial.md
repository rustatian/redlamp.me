Разберём пример 1: `c = [1, 4, 245, 10, 25, 70]`. Попробуем сделать произведение степенью двойки (\(p = 2\)): ближайшие степени двойки равны `1, 4, 256, 8, 32, 64`, суммарная цена `0 + 0 + 11 + 2 + 7 + 6 = 26`. А для \(p = 3\) ближайшие степени тройки равны `1, 3, 243, 9, 27, 81`, и цена всего `0 + 1 + 2 + 1 + 2 + 11 = 17`.

### Когда произведение равно степени простого числа

По основной теореме арифметики каждое натуральное число раскладывается на простые множители единственным образом. Если произведение положительных целых чисел \(c'_1 \cdot c'_2 \cdots c'_m = p^k\), то ни у одного \(c'_i\) не может быть другого простого делителя \(q \ne p\).

:::rule
**Правило.** Произведение положительных целых чисел \(c'_1, \dots, c'_m\) является степенью простого числа \(p\) тогда и только тогда, когда каждое число \(c'_i\) равно \(p^{e_i}\) при некотором целом \(e_i \ge 0\). При этом \(1 = p^0\) подходит для любого простого \(p\).
:::

Обрати внимание на единицу: если перевести все деревья к \(1\), произведение станет равно \(1 = 2^0\), поэтому сумма \(\sum (c_i - 1)\) всегда даёт корректную верхнюю границу ответа.

В простой подзадаче \(m \le 1000, c_i \le 1000\) можно перебрать все простые \(p\) и для каждого \(c_i\) отдельно найти ближайшую степень \(p^{e_i}\) за \(O(m \cdot \pi(M))\). Но при \(m \le 5 \cdot 10^5\) и \(c_i \le 10^7\) простых чисел около \(6.6 \cdot 10^5\), и перебирать пары \((p, i)\) слишком медленно.

### Какой максимум простых нужно проверить

Пусть \(M = \max c_i\), и пусть \(p_{\text{next}}\) равно наименьшему простому числу не меньше \(M\). Если взять любое ещё большее простое \(p > p_{\text{next}}\), то для каждого \(c_i \le M \le p_{\text{next}} < p\) расстояние до \(p\) строго больше расстояния до \(p_{\text{next}}\), а расстояние до \(1\) то же самое. Поэтому проверять простые строго больше \(p_{\text{next}}\) не нужно, но само \(p_{\text{next}}\) проверить обязательно (например, при `c = [10]` оптимально \(p = 11\), а не \(p = 7\)).

### Решение 1. Решето до \(p_{\text{next}}\), малые и большие простые

Отсортируем `c` по возрастанию и построим Prefix Sum `pref`. Найдём все простые до `limit = next_prime(max_c)` с помощью байтового решета Эратосфена. Разделим простые на две группы по порогу \(B = \lfloor\sqrt{2M}\rfloor\):

1. **Малые простые \(p \le \sqrt{2M}\)** (их не больше \(608\) при \(M \le 10^7\)). Выписываем степени \(1, p, p^2, \dots\) до первой степени не меньше \(M\). Для соседних степеней \(u < v\) числа \(c_i \le \lfloor (u + v) / 2 \rfloor\) ближе к \(u\), остальные ближе к \(v\). Границы отрезков ищем через Binary Search в отсортированном списке `arr`, а сумму расстояний \(\sum |c_i - u|\) на отрезке считаем за O(1) через `pref`.
2. **Большие простые \(p > \sqrt{2M}\)**. Для них \(p^2 > 2M\), поэтому для любого \(c_i \le M\) выполнено \(p^2 - c_i > M > c_i - 1\): степень \(p^2\) всегда хуже, чем \(1\). Значит, каждое \(c_i\) выбирает только между \(1\) и \(p\):
   - при \(c_i \le \lfloor (p + 1) / 2 \rfloor\) выгоднее идти к \(1\) за цену \(c_i - 1\);
   - при \(\lfloor (p + 1) / 2 \rfloor < c_i \le p\) выгоднее идти к \(p\) за цену \(p - c_i\);
   - при \(c_i > p\) выгоднее идти к \(p\) за цену \(c_i - p\).

Когда `p` растёт по порядку, обе границы `mid = (p + 1) // 2` и `p` только увеличиваются. Двигаем Two Pointers `idx_mid` и `idx_p` слева направо по отсортированному списку `arr`: за весь цикл каждый указатель сдвинется не более \(m\) раз. Проверим на маленьком примере `arr = [2, 5, 8]`, `p = 7` (`mid = 4`): здесь `idx_mid = 1` (элемент `2`), `idx_p = 2` (элемент `5`), а справа от `p` остаётся `8`, так что цена равна `(2 - 1) + (7 - 5) + (8 - 7) = 4`. В общем случае сложим цены трёх участков через `pref`:

- элементы `0..idx_mid - 1` (их `idx_mid`, сумма `pref[idx_mid]`): `pref[idx_mid] - idx_mid`;
- элементы `idx_mid..idx_p - 1` (их `idx_p - idx_mid`, сумма `pref[idx_p] - pref[idx_mid]`): `(idx_p - idx_mid) * p - (pref[idx_p] - pref[idx_mid])`;
- элементы `idx_p..m - 1` (их `m - idx_p`, сумма `total_sum - pref[idx_p]`): `(total_sum - pref[idx_p]) - (m - idx_p) * p`.

Раскроем скобки и соберём слагаемые при `pref[idx_mid]`, `pref[idx_p]` и `p`:

1. При `pref[idx_mid]`: \(1 - (-1) = 2\), получается `2 * pref[idx_mid] - idx_mid`.
2. При `pref[idx_p]`: \(-1 - 1 = -2\), вместе с `total_sum` получается `total_sum - 2 * pref[idx_p]`.
3. При `p`: `(idx_p - idx_mid) - (m - idx_p) = 2 * idx_p - idx_mid - m`.

В сумме для каждого большого простого цена считается за O(1):

\[
\text{cost} = 2 \cdot \text{pref}[\text{idx\_mid}] - \text{idx\_mid} + \text{total\_sum} - 2 \cdot \text{pref}[\text{idx\_p}] + (2 \cdot \text{idx\_p} - \text{idx\_mid} - m) \cdot p.
\]

На том же примере `arr = [2, 5, 8]` (`pref = [0, 2, 7, 15]`, `idx_mid = 1`, `idx_p = 2`, `p = 7`) формула даёт `2 * 2 - 1 + 15 - 2 * 7 + (2 * 2 - 1 - 3) * 7 = 4`.

::figure{id="prime-powers-3"}

```python no-run
import math
import sys
from bisect import bisect_right


def is_prime(x: int) -> bool:
    if x < 2:
        return False
    if x % 2 == 0:
        return x == 2
    d = 3
    while d * d <= x:
        if x % d == 0:
            return False
        d += 2
    return True


def next_prime(n: int) -> int:
    x = 2 if n < 2 else n
    while not is_prime(x):
        x += 1
    return x


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    m = data[0]
    arr = data[1 : 1 + m]
    arr.sort()
    max_c = arr[-1]
    if max_c == 1:
        print(0)
        return

    pref = [0] * (m + 1)
    s = 0
    for i, val in enumerate(arr):
        s += val
        pref[i + 1] = s
    total_sum = pref[m]
    ans = total_sum - m

    limit = next_prime(max_c)
    sieve = bytearray(b"\x01") * (limit + 1)
    sieve[0] = 0
    sieve[1] = 0
    root = math.isqrt(limit)
    for i in range(2, root + 1):
        if sieve[i]:
            sieve[i * i : limit + 1 : i] = bytes(len(range(i * i, limit + 1, i)))

    small_bound = math.isqrt(2 * max_c)
    small_end = small_bound if small_bound < limit else limit
    for p in range(2, small_end + 1):
        if not sieve[p]:
            continue
        powers = [1]
        cur = p
        while True:
            powers.append(cur)
            if cur >= max_c:
                break
            cur *= p
        cost = 0
        prev_idx = 0
        k = len(powers)
        for j in range(k):
            pw = powers[j]
            if j + 1 < k:
                mid = (pw + powers[j + 1]) >> 1
                next_idx = bisect_right(arr, mid, prev_idx, m)
            else:
                next_idx = m
            if next_idx > prev_idx:
                split = bisect_right(arr, pw, prev_idx, next_idx)
                left_cnt = split - prev_idx
                if left_cnt:
                    cost += left_cnt * pw - (pref[split] - pref[prev_idx])
                right_cnt = next_idx - split
                if right_cnt:
                    cost += (pref[next_idx] - pref[split]) - right_cnt * pw
                prev_idx = next_idx
                if prev_idx == m:
                    break
        if cost < ans:
            ans = cost

    start_large = small_bound + 1
    if start_large < 2:
        start_large = 2
    if start_large <= limit:
        idx_mid = bisect_right(arr, (start_large + 1) >> 1)
        idx_p = bisect_right(arr, start_large)
        for p in range(start_large, limit + 1):
            if not sieve[p]:
                continue
            mid = (p + 1) >> 1
            while idx_mid < m and arr[idx_mid] <= mid:
                idx_mid += 1
            while idx_p < m and arr[idx_p] <= p:
                idx_p += 1
            cost = (
                2 * pref[idx_mid]
                - idx_mid
                + total_sum
                - 2 * pref[idx_p]
                + (2 * idx_p - idx_mid - m) * p
            )
            if cost < ans:
                ans = cost

    print(ans)


solve()
```

**Время:** O(m log m + M log log M), где `M = next_prime(max(c_i))`: Sorting и Prefix Sum работают за O(m log m), решето за O(M log log M), малые простые проверяются через Binary Search за O(sqrt(M) log M log m), а большие за один линейный проход Two Pointers за O(m + M / log M). **Дополнительная память:** O(m + M) на отсортированный список, Prefix Sum и байтовый Array решета до `M`.

### Типичные ошибки

- **Ограничить простые числом `max(c_i)`.** Например, при `c = [10]` нужно проверить простое `11 > 10` (цена `1` против `3` для `7`), а для малых простых нужно включать одну степень выше `max(c_i)` (как `70 -> 81 = 3^4` в примере 1).
- **Забыть, что `1 = p^0` допустимо.** Числа необязательно тянуть к `p`: иногда дешевле уменьшить маленькое число до `1`, чем поднимать его до большого простого `p`.
- **Выделять решето сразу до `10^7` на каждом тесте.** Размер `next_prime(max(c_i))` ускоряет работу на малых тестах в сотни раз и экономит память.
