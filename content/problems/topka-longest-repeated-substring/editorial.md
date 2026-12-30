### Разбор примера 1

Для `"banana"`:

- `L = 4`: окна `"bana"`, `"anan"`, `"nana"` все различны (`False`).
- `L = 3`: `"ana"` встречается дважды (индексы `1` и `3`, `True`).

Ответ: `3`.

::figure{id="ed-topka-lrs"}

### Решение. Binary Search по длине + двойной Rolling Hash

1. Строим `h1, h2, p1, p2` длины `n + 1` один раз.
2. Пишем `has_dup(L)`: перебираем окна `[i, i + L)` и проверяем повтор упакованного двойного хеша в `set`.
3. Делаем **Binary Search** по максимуму на `[0, n - 1]` с верхней серединой `mid = (lo + hi + 1) // 2`.

```python no-run
import sys

M1, M2 = 1_000_000_007, 1_000_000_009
B1, B2 = 131, 137


def main() -> None:
    s = sys.stdin.read().strip()
    n = len(s)
    h1 = [0] * (n + 1)
    h2 = [0] * (n + 1)
    p1 = [1] * (n + 1)
    p2 = [1] * (n + 1)
    for i, ch in enumerate(s):
        code = ord(ch)
        h1[i + 1] = (h1[i] * B1 + code) % M1
        h2[i + 1] = (h2[i] * B2 + code) % M2
        p1[i + 1] = p1[i] * B1 % M1
        p2[i + 1] = p2[i] * B2 % M2

    def has_dup(length: int) -> bool:
        if length == 0:
            return True
        pw1 = p1[length]
        pw2 = p2[length]
        seen: set[int] = set()
        for i in range(n - length + 1):
            x = (h1[i + length] - h1[i] * pw1) % M1
            y = (h2[i + length] - h2[i] * pw2) % M2
            key = x * M2 + y
            if key in seen:
                return True
            seen.add(key)
        return False

    lo, hi = 0, n - 1
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if has_dup(mid):
            lo = mid
        else:
            hi = mid - 1
    sys.stdout.write(f"{lo}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n log n) в среднем. **Дополнительная память:** O(n) на хеши и `seen`.

### Типичные ошибки

- **Писать `mid = (lo + hi) // 2` при обновлении `lo = mid`.** При `lo + 1 == hi` цикл зациклится навсегда.
- **Запрещать перекрытия.** Для `"aaaa"` ответ `3` (`"aaa"` на `0` и `1`), а не `2`.
- **Использовать один модуль `10^9 + 7`.** При `n = 100 000` на шагах **Binary Search** возможна ложная коллизия.
