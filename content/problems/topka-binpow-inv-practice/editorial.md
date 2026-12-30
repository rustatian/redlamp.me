### Разбор примера 1

Для `a = 3, b = 6, e = 13, c = 3, p = 7`:

- `exp = 13 = 1101_2`, поэтому `binpow(3, 13, 7)` перемножает \(3^1, 3^4, 3^8 \pmod 7\): `3 * 4 * 2 % 7 = 3`.
- `mod_inv(3, 7) = binpow(3, 5, 7) = 5`, ведь `3 * 5 = 15 % 7 = 1`.
- Деление `6 / 3 mod 7` равно `6 * 5 % 7 = 2`.

Ответ `[3, 2]`.

::figure{id="ed-topka-binpow-inv"}

### Решение. Binary Exponentiation и малая теорема Ферма

1. В `binpow(base, exp, mod)` держим `res = 1 % mod` и `base %= mod`. На каждом шаге цикла `while exp > 0:` при нечётном `exp` умножаем `res` на `base`, затем возводим `base` в квадрат по модулю `mod` и делим `exp` пополам сдвигом `>>= 1`.
2. Так как `p` простое и `1 <= c < p`, по малой теореме Ферма обратный элемент равен `binpow(c, p - 2, p)`.

```python no-run
def binpow(base: int, exp: int, mod: int) -> int:
    res = 1 % mod
    base %= mod
    while exp > 0:
        if exp & 1:
            res = res * base % mod
        base = base * base % mod
        exp >>= 1
    return res


def mod_inv(x: int, p: int) -> int:
    return binpow(x, p - 2, p)


class Solution:
    def modEvaluate(self, a: int, b: int, e: int, c: int, p: int) -> list[int]:
        power = binpow(a, e, p)
        quotient = (b % p) * mod_inv(c, p) % p
        return [power, quotient]
```

**Время:** O(log e + log p). **Дополнительная память:** O(1).

### Типичные ошибки

- **Умножать `res = res * res` вместо `base = base * base`.** Это портит накопленное произведение.
- **Забыть `res = 1 % mod` и `base %= mod`.** При большом `base` или `mod = 1` ответ станет неверным.
- **Использовать `b // c` вместо `(b % p) * mod_inv(c, p) % p`.** Обычное деление неверно для остатков (например, на `b = 1, c = 2, p = 11` даст `0` вместо `6`).
