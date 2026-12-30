### Разбор примера 1

- Старт: `[1, 2, 3, 4, 5]`.
- `1 1 3 10`: `[1, 12, 13, 14, 5]`.
- `1 2 4 -3`: `[1, 12, 10, 11, 2]`.
- `2 0 4`: `1 + 12 + 10 + 11 + 2 = 36`.
- `2 1 2`: `12 + 10 = 22`.

::figure{id="ed-rb2-lazy"}

### Решение. Итеративный LazyAddSum

Переводим включительный `[l, r]` в полуинтервал `[l, r + 1)`. Вызываем `_push(l0)` и `_push(r0 - 1)`, обновляем покрывающие узлы и пересчитываем предков `_pull(l0)` и `_pull(r0 - 1)`.

```python no-run
import sys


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
    lazy = [0] * size
    pos = 2
    for i in range(n):
        tree[size + i] = int(data[pos + i])
    pos += n
    for i in range(size - 1, 0, -1):
        tree[i] = tree[i << 1] + tree[(i << 1) | 1]
        length[i] = length[i << 1] + length[(i << 1) | 1]

    def apply(p: int, val: int) -> None:
        tree[p] += val * length[p]
        if p < size:
            lazy[p] += val

    def push(p: int) -> None:
        for s in range(h, 0, -1):
            i = p >> s
            d = lazy[i]
            if d:
                apply(i << 1, d)
                apply((i << 1) | 1, d)
                lazy[i] = 0

    def pull(p: int) -> None:
        while p > 1:
            p >>= 1
            tree[p] = tree[p << 1] + tree[(p << 1) | 1] + lazy[p] * length[p]

    out: list[str] = []
    for _ in range(q):
        op = int(data[pos])
        l = int(data[pos + 1])
        r = int(data[pos + 2]) + 1
        if op == 1:
            val = int(data[pos + 3])
            pos += 4
            l0, r0 = l + size, r + size
            push(l0)
            push(r0 - 1)
            a, b = l0, r0
            while a < b:
                if a & 1:
                    apply(a, val)
                    a += 1
                if b & 1:
                    b -= 1
                    apply(b, val)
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
                    res += tree[a]
                    a += 1
                if b & 1:
                    b -= 1
                    res += tree[b]
                a >>= 1
                b >>= 1
            out.append(str(res))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n + q log n). **Дополнительная память:** O(n).

### Типичные ошибки

- **Забыть перевести включительный `r` в `r + 1`.** Тогда правая граница отрезка потеряется.
- **Пропустить `length[p]` при `apply(p, val)`.** Добавка учтётся один раз вместо длины всего узла.
- **Забыть `lazy[p] * length[p]` в `pull(p)`.** При слиянии детей потеряется отложенный тег самого узла.
