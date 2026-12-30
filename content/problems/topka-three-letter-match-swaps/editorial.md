### Разбор примера 1

`"aabc"` -> `"bcaa"`: позиции `0..3` дают пары `(a, b), (a, c), (b, a), (c, a)`.

- 2-цикл `a <-> b`: `min(1, 1) = 1` обмен (закрывает `2` позиции).
- 2-цикл `a <-> c`: `min(1, 1) = 1` обмен (закрывает `2` позиции).
- Осталось `rem = 4 - 2 * 2 = 0` ошибок. Итог: `2`.

::figure{id="ed-topka-three-match"}

### Решение. 2-циклы, затем 3-циклы

1. Проверяем `Counter(s) == Counter(t)`.
2. Для всех `i` с `s[i] != t[i]` увеличиваем счётчик `diff[(s[i], t[i])]` и `bad`.
3. `two = sum(min(diff[x, y], diff[y, x]) for (x, y) in [(a, b), (a, c), (b, c)])`.
4. Остаток `rem = bad - 2 * two` гарантированно состоит только из 3-циклов (`rem % 3 == 0`). Ответ: `two + 2 * (rem // 3)`.

```python no-run
import sys
from collections import Counter


def main() -> None:
    data = sys.stdin.read().split()
    s = data[0]
    t = data[1]
    if Counter(s) != Counter(t):
        sys.stdout.write("-1\n")
        return
    diff: dict[tuple[str, str], int] = {}
    bad = 0
    for a, b in zip(s, t):
        if a != b:
            key = (a, b)
            diff[key] = diff.get(key, 0) + 1
            bad += 1
    two = 0
    for x, y in (("a", "b"), ("a", "c"), ("b", "c")):
        ab = diff.get((x, y), 0)
        ba = diff.get((y, x), 0)
        two += ab if ab < ba else ba
    rem = bad - 2 * two
    sys.stdout.write(f"{two + 2 * (rem // 3)}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n). **Дополнительная память:** O(1) дополнительно (6 ключей в `diff` и счётчики 3 букв).

### Типичные ошибки

- **Делить `bad` на `2` без учёта 3-циклов.** На `"abc"` -> `"bca"` ошибок `3`, но нужен `2` обмена (а не `ceil(3 / 2)` случайно; на `"abcabc"` -> `"bcabca"` ошибок `6`, нужно `4`, не `3`!).
- **Забыть проверку `Counter(s) == Counter(t)`.** Без неё невозможный случай вернёт случайное число.
- **Считать `(a, b)` и `(b, a)` дважды в цикле по парам.** Перебираем только неупорядоченные пары `("a", "b"), ("a", "c"), ("b", "c")`.
