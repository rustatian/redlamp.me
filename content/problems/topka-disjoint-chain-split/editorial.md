### Разбор примера 1

Для шаблона `b = [2, 1, 3]` роли: `2 -> 0`, `1 -> 1`, `3 -> 2`.

- Тест 1 (`[2, 2, 1, 3, 1, 3]`): `cnt` доходит до `[2, 2, 2]` без нарушений, `6 % 3 == 0` -> `YES 2`.
- Тест 2 (`[2, 1, 1, 3, 2, 3]`): вторая `1` приходит при `cnt = [1, 1, 0]` (`bad = True`), мы её пропускаем! Дальнейшая `3` закрывает `1`-ю копию (`cnt = [1, 1, 1]`), вторая `2` открывает `2`-ю (`cnt = [2, 1, 1]`), вторая `3` пропускается (нет `1`!). Итог: `NO 1`.
- Тест 3 (`[2, 1, 3, 2, 1]`): нарушений нет, но `cnt = [2, 2, 1]` (`5 % 3 != 0`) -> `NO 1`.

::figure{id="ed-topka-chain-split"}

### Решение. Счётчики ролей

1. Строим `pos[b[j]] = j`.
2. Для каждого `val` из `a` находим `x = pos[val]`.
3. Если `x == 0` или `cnt[x - 1] > cnt[x]`, делаем `cnt[x] += 1`, иначе ставим `ok = False` (этот элемент мешает полному разбиению, мы его пропускаем).
4. После прохода ответ `YES {n // m}` при `ok and n % m == 0 and cnt[0] == cnt[m - 1]`, иначе `NO {cnt[m - 1]}`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    t = int(data[0])
    pos_idx = 1
    out: list[str] = []
    for _ in range(t):
        n = int(data[pos_idx])
        m = int(data[pos_idx + 1])
        pos_idx += 2
        a = data[pos_idx : pos_idx + n]
        pos_idx += n
        b = data[pos_idx : pos_idx + m]
        pos_idx += m

        role = [0] * (m + 1)
        for j, val in enumerate(b):
            role[int(val)] = j
        cnt = [0] * m
        ok = True
        for val in a:
            x = role[int(val)]
            if x == 0 or cnt[x - 1] > cnt[x]:
                cnt[x] += 1
            else:
                ok = False
        if ok and n % m == 0 and cnt[0] == cnt[m - 1]:
            out.append(f"YES {n // m}")
        else:
            out.append(f"NO {cnt[m - 1]}")
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O(sum n) суммарно по всем тестам. **Дополнительная память:** O(m) дополнительно на `role` и `cnt`.

### Типичные ошибки

- **Пропустить лишнюю `1` без флага `ok = False`.** Тогда можно случайно ответить `YES`, хотя остались лишние элементы.
- **Считать ответ при `NO` как `min(cnt)` без проверки порядка.** Например, для `b = [1, 2]` и `a = [2, 1]` `min` частот равен `1`, но правильная цепочка `0`.
- **Забыть `cnt[0] == cnt[m - 1]`.** Если `a = [1, 1]` и `b = [1, 2]`, то `ok = True` и `n % m == 0`, но завершённых копий `0`.
