### Разбор примера 1

Для числа `x` делители ходят парами `(d, x // d)`.

- Нечётное количество делителей (в том числе `3`) возможно только когда одна пара схлопывается в `d == x // d`, то есть `x = r * r`.
- У `x = r * r` при `r >= 2` уже есть три делителя: `1`, `r` и `x`. Четвёртого делителя нет тогда и только тогда, когда `r` - простое число!

В примере 1 это `4 = 2^2`, `9 = 3^2`, `25 = 5^2`. Ответ `3`.

::figure{id="ed-topka-t-primes"}

### Решение. Решето Эратосфена и math.isqrt

1. Находим `limit = math.isqrt(max(nums))` (не больше `10^6`).
2. Строим `bytearray`-решето простоты до `limit` за O(limit log log limit).
3. Для каждого `x` берём `r = math.isqrt(x)` и прибавляем `1`, если `r * r == x and is_prime[r]`.

```python no-run
import math


class Solution:
    def countThreeDivisors(self, nums: list[int]) -> int:
        limit = math.isqrt(max(nums))
        is_prime = bytearray([1]) * (limit + 1)
        if limit >= 0:
            is_prime[0] = 0
        if limit >= 1:
            is_prime[1] = 0
        p = 2
        while p * p <= limit:
            if is_prime[p]:
                start = p * p
                is_prime[start : limit + 1 : p] = b"\x00" * ((limit - start) // p + 1)
            p += 1

        ans = 0
        for x in nums:
            r = math.isqrt(x)
            if r * r == x and is_prime[r]:
                ans += 1
        return ans
```

**Время:** O(M log log M + n), где `M = isqrt(max(nums)) <= 10^6` и `n = len(nums)`. **Дополнительная память:** O(M) байт.

### Типичные ошибки

- **Оставить `is_prime[1] = 1`.** Тогда число `1` ошибочно посчитается как имеющее три делителя, хотя у него только один делитель.
- **Забыть проверку `r * r == x`.** Тогда `math.isqrt(5) = 2` (простое) ложно засчитает число `5`.
