### Разбор примера 1

- `"dcba"`: убывающая строка, во всех трёх разбиениях `s1 > s2 > s3` -> `NO`.
- `"abbbbc"`: `s[0] < s[1] <= ... <= s[n - 2] < s[n - 1]`, ни один шаблон не подходит -> `NO`.
- `"cabaa"`: `"c" + "a" + "baa"` (`"a" <= "c"` и `"a" <= "baa"`) -> `YES`.
- `"abac"`: `"ab" + "a" + "c"` (`"a" <= "ab"` и `"a" <= "c"`) -> `YES`.

::figure{id="ed-topka-split-three"}

### Решение. Канонические шаблоны длины 1 и с границей n - 1

1. Случай 1 (`s2 <= s1` и `s2 <= s3`): ищем `k in 1..n-2` с `s[k] <= s[0]` и `s[k] <= s[k + 1]`.
2. Случай 2 (`s2 >= s1` и `s2 >= s3`): проверяем `s[1] >= s[0] and s[1] > s[2]`, цикл `k in 1..n-2` для `s[k] > s[0] and (s[k] > s[k + 1] or s[k] >= s[n - 1])`, и крайний случай `s[1:n-1] >= s[0] and s[1:n-1] >= s[n-1]`.

```python no-run
import sys


def can_split(s: str) -> bool:
    n = len(s)
    first = s[0]
    last = s[n - 1]
    for k in range(1, n - 1):
        if s[k] <= first and s[k] <= s[k + 1]:
            return True
    if s[1] >= first and s[1] > s[2]:
        return True
    for k in range(1, n - 1):
        if s[k] > first and (s[k] > s[k + 1] or s[k] >= last):
            return True
    mid = s[1 : n - 1]
    return mid >= first and mid >= last


def main() -> None:
    data = sys.stdin.read().split()
    q = int(data[0])
    out = ["YES" if can_split(data[i + 1]) else "NO" for i in range(q)]
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O(sum |s|). **Дополнительная память:** O(max |s|) на срез `mid`.

### Типичные ошибки

- **Сравнивать только первые символы без учёта длины префикса.** Для `s2 >= s1` при `s[k] == s[0]` строка `s[k]` длины `1` меньше `s[:k]` длины `k > 1`.
- **Забыть случай `s[0] + s[1:n-1] + s[n-1]`.** Например, `"aba"` не подходит под `s[1] > s[2]`, но `"a" + "b" + "a"` работает.
- **Забыть запрещённый вид `"abbbbc"`.** В ней `s[1:n-1] = "bbbb"`: `"bbbb" > "a"`, но `"bbbb" < "c"`, поэтому ответ `NO`.
