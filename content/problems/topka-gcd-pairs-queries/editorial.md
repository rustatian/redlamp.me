### Разбор примера 1

Делим оба числа пары на `d`: пусть `a = d * x`, `b = d * y`. Тогда `gcd(a, b) == d` ровно тогда, когда `gcd(x, y) == 1`, и \(1 \le x \le y \le \lfloor N / d \rfloor\).

- `(3, 1)`: `k = 3 // 1 = 3`, `pref[3] = phi(1) + phi(2) + phi(3) = 1 + 1 + 2 = 4`.
- `(5, 2)`: `k = 5 // 2 = 2`, `pref[2] = phi(1) + phi(2) = 1 + 1 = 2`.
- `(10, 5)`: `k = 10 // 5 = 2`, `pref[2] = 2`.

::figure{id="ed-topka-gcd-pairs"}

### Решение. Линейное решето и Prefix Sum

1. Читаем все запросы и находим `limit = max(N)`.
2. Один раз строим `phi[0..limit]` линейным решетом Эйлера за O(limit).
3. Считаем Prefix Sum `pref[k] = phi[1] + ... + phi[k]`.
4. На каждый запрос `(N, d)` отвечаем за O(1): `pref[N // d]`.

```python no-run
import sys


def build_phi(limit: int) -> list[int]:
    if limit < 1:
        return [0]
    phi = [0] * (limit + 1)
    phi[1] = 1
    primes: list[int] = []
    for i in range(2, limit + 1):
        if phi[i] == 0:
            phi[i] = i - 1
            primes.append(i)
        for p in primes:
            x = i * p
            if x > limit:
                break
            if i % p == 0:
                phi[x] = phi[i] * p
                break
            phi[x] = phi[i] * (p - 1)
    return phi


data = sys.stdin.read().split()
q = int(data[0])
ns = [0] * q
ds = [0] * q
limit = 0
pos = 1
for i in range(q):
    n = int(data[pos])
    d = int(data[pos + 1])
    pos += 2
    ns[i] = n
    ds[i] = d
    if n > limit:
        limit = n

phi = build_phi(limit)
pref = [0] * (limit + 1)
for i in range(1, limit + 1):
    pref[i] = pref[i - 1] + phi[i]

out = [str(pref[ns[i] // ds[i]]) for i in range(q)]
sys.stdout.write("\n".join(out) + "\n")
```

**Время:** O(M + q), где `M = max(N)`. **Дополнительная память:** O(M + q) для `phi`, `pref`, запросов и ответа.

### Типичные ошибки

- **Не учитывать пару `(d, d)`.** В запросе `(10, 5)` пара `(5, 5)` подходит (её GCD равен `5`), и `phi[1] = 1` учитывает её автоматически.
- **Пересчитывать сумму `phi[1..N // d]` циклом на каждый запрос.** При `q = 100 000` и `N = 300 000` это даст \(3 \cdot 10^{10}\) шагов и таймаут.
