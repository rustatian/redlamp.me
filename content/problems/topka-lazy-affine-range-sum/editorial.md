### Разбор примера 1

- Старт: `[1, 2, 3, 4]`.
- `1 0 2 3 1` (`x -> 3*x + 1`): `[4, 7, 10, 4]`.
- `1 1 3 2 5` (`x -> 2*x + 5`): `[4, 19, 25, 13]`.
- `2 0 3`: `4 + 19 + 25 + 13 = 61`.

::figure{id="ed-rb2-affine"}

### Решение. Итеративный Lazy Segment Tree с тегом (mul, add)

1. Нейтральный тег: `(lazy_m = 1, lazy_a = 0)`.
2. `apply(p, nm, na)`: `tree[p] = (tree[p] * nm + na * length[p]) % MOD`, затем для `p < size`: `lazy_m[p] = lazy_m[p] * nm % MOD`, `lazy_a[p] = (lazy_a[p] * nm + na) % MOD`.
3. В `pull(p)` учитываем `(tree[2*p] + tree[2*p+1]) * lazy_m[p] + lazy_a[p] * length[p]`.

```python no-run
import sys

MOD = 1_000_000_007


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    q = int(data[1])
    size = 1
    while size < n:
        size <<= 1
    h = size.bit_length() - 1
    tree = [0] * (2 * size)
    length = [1] * (2 * size)
    lazy_m = [1] * size
    lazy_a = [0] * size
    pos = 2
    for i in range(n):
        tree[size + i] = int(data[pos + i]) % MOD
    pos += n
    for i in range(size - 1, 0, -1):
        tree[i] = (tree[i << 1] + tree[(i << 1) | 1]) % MOD
        length[i] = length[i << 1] + length[(i << 1) | 1]

    def apply(p: int, nm: int, na: int) -> None:
        tree[p] = (tree[p] * nm + na * length[p]) % MOD
        if p < size:
            lazy_m[p] = (lazy_m[p] * nm) % MOD
            lazy_a[p] = (lazy_a[p] * nm + na) % MOD

    def push(p: int) -> None:
        for s in range(h, 0, -1):
            i = p >> s
            lm = lazy_m[i]
            la = lazy_a[i]
            if lm != 1 or la != 0:
                apply(i << 1, lm, la)
                apply((i << 1) | 1, lm, la)
                lazy_m[i] = 1
                lazy_a[i] = 0

    def pull(p: int) -> None:
        while p > 1:
            p >>= 1
            tree[p] = ((tree[p << 1] + tree[(p << 1) | 1]) * lazy_m[p] + lazy_a[p] * length[p]) % MOD

    out: list[str] = []
    for _ in range(q):
        op = int(data[pos])
        l = int(data[pos + 1])
        r = int(data[pos + 2]) + 1
        if op == 1:
            nm = int(data[pos + 3]) % MOD
            na = int(data[pos + 4]) % MOD
            pos += 5
            l0, r0 = l + size, r + size
            push(l0)
            push(r0 - 1)
            a, b = l0, r0
            while a < b:
                if a & 1:
                    apply(a, nm, na)
                    a += 1
                if b & 1:
                    b -= 1
                    apply(b, nm, na)
                a >>= 1
                b >>= 1
            pull(l0)
            pull(r0 - 1)
        else:
            pos += 3
            a, b = l + size, r + size
            push(a)
            push(b - 1)
            res = 0
            while a < b:
                if a & 1:
                    res = (res + tree[a]) % MOD
                    a += 1
                if b & 1:
                    b -= 1
                    res = (res + tree[b]) % MOD
                a >>= 1
                b >>= 1
            out.append(str(res))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n + q log n). **Дополнительная память:** O(n).

### Типичные ошибки

- **Не умножать `lazy_a[p]` на `nm`.** При наложении `(nm, na)` поверх `(old_m, old_a)` новое слагаемое равно `old_a * nm + na`.
- **Забыть сбросить `lazy_m[i] = 1` (а не `0`).** Ноль уничтожит все значения под узлом `i`.
- **Пропускать проверку `lm != 1 or la != 0` при `nm == 0`.** Умножение на `0` (присваивание константы `na`) должно проталкиваться!
