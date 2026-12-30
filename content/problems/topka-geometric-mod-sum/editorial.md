### Разбор примера 1

- Запрос `2 3 4 1000000007`: `r = 3 != 1`, поэтому считаем `2 * (3^4 - 1) / (3 - 1) = 2 * 80 / 2 = 80`.
- Запрос `5 1 10 7`: `r % 7 == 1`, знаменатель `r - 1 = 0`, значит все `10` членов равны `5`: `5 * 10 % 7 = 1`.
- Запрос `4 7 5 7`: `r % 7 == 0`, все члены начиная со второго равны `0`, ответ `4 % 7 = 4`.

::figure{id="ed-topka-geom-sum"}

### Решение. Особые случаи и Modular Inverse

1. Берём `a %= p` и `r %= p`.
2. Если `r == 0`, сразу выводим `a`.
3. Если `r == 1`, выводим `a * (k % p) % p`.
4. Иначе `r - 1` не делится на простое `p`, поэтому ответ равен `a * (pow(r, k, p) - 1) % p * pow(r - 1, p - 2, p) % p`.

```python no-run
import sys


def geom_sum(a: int, r: int, k: int, p: int) -> int:
    a %= p
    r %= p
    if r == 0:
        return a
    if r == 1:
        return a * (k % p) % p
    num = (pow(r, k, p) - 1) % p
    inv = pow(r - 1, p - 2, p)
    return a * num % p * inv % p


def main() -> None:
    data = sys.stdin.read().split()
    q = int(data[0])
    out = []
    pos = 1
    for _ in range(q):
        a = int(data[pos])
        r = int(data[pos + 1])
        k = int(data[pos + 2])
        p = int(data[pos + 3])
        pos += 4
        out.append(str(geom_sum(a, r, k, p)))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O(q log p) (точнее O(q (log k + log p))). **Дополнительная память:** O(1) на расчёт каждого запроса.

### Типичные ошибки

- **Не проверять `r % p == 1`.** Тогда `pow(r - 1, p - 2, p) = pow(0, p - 2, p) = 0`, и весь ответ превращается в `0`.
- **Забыть `k % p` или скобки в `(pow(r, k, p) - 1) % p`.** При `pow(r, k, p) == 0` разность равна `-1`, а `% p` переводит её в `p - 1`.
- **Передавать `r` без `% p` в `pow(r - 1, p - 2, p)`.** Если `r == 0` и `p == 2`, остаток `r - 1 = -1` всё равно сработает в Python, но явный `r %= p` и `if r == 0` надёжнее и понятнее.
