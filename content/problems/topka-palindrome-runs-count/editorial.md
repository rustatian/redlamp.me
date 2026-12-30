### Разбор примера 1

- `aabbc`: частоты `{a: 2, b: 2, c: 1}`. Нечётная только одна буква (`c` идёт в центр). В левой половине `a: 1, b: 1` (сумма `2`), ответ `2! / (1! * 1!) = 2`.
- `aabb`: нечётных `0`, в левой половине `a: 1, b: 1`, ответ `2`.
- `abc`: нечётных `3 > 1`, ответ `0`.
- `a`: нечётная `1`, левая половина пуста (`m = 0`), ответ `0! = 1`.

::figure{id="ed-topka-pal-count"}

### Решение. Левая половина и таблицы Factorial

1. Строим таблицы `fact` и `inv_fact` один раз до `max_half = max(len(s) // 2 for s in words)`.
2. Для каждой строки считаем список частот `cnt` длины `26`.
3. Если нечётных частот больше `1`, ответ `0`.
4. Иначе берём `half[i] = cnt[i] // 2`, `m = sum(half)`, и считаем `fact[m] * prod(inv_fact[h]) % MOD`.

```python no-run
import sys

MOD = 10**9 + 7


def main() -> None:
    data = sys.stdin.read().split()
    t = int(data[0])
    words = data[1 : t + 1]
    max_half = max(len(w) // 2 for w in words)
    fact = [1] * (max_half + 1)
    for i in range(1, max_half + 1):
        fact[i] = fact[i - 1] * i % MOD
    inv_fact = [1] * (max_half + 1)
    inv_fact[max_half] = pow(fact[max_half], MOD - 2, MOD)
    for i in range(max_half, 0, -1):
        inv_fact[i - 1] = inv_fact[i] * i % MOD

    out = []
    for w in words:
        cnt = [0] * 26
        for ch in w:
            cnt[ord(ch) - 97] += 1
        odds = 0
        half_len = 0
        for c in cnt:
            if c & 1:
                odds += 1
            half_len += c // 2
        if odds > 1:
            out.append("0")
            continue
        ans = fact[half_len]
        for c in cnt:
            ans = ans * inv_fact[c // 2] % MOD
        out.append(str(ans))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O(S + log MOD), где `S` - суммарная длина строк. **Дополнительная память:** O(max_half) (не больше `S / 2`).

### Типичные ошибки

- **Считать ответ по всей длине строки вместо левой половины.** Это считает и не-палиндромы.
- **Забыть делить на `inv_fact[c // 2]` для повторяющихся букв.** Тогда для `aaaa` получится `2! = 2` вместо `1`.
- **Отбрасывать строки с `odds == 1`.** Одна нечётная буква спокойно ставится в центр строки нечётной длины.
