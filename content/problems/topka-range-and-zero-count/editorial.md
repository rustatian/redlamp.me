### Разбор примера 1

- Старт: `[0, 7, 0, 0, 4]` (`cnt[0] = 3, cnt[4] = 1, cnt[7] = 1`).
- `1 0 4 3`: `[0, 3, 0, 0, 0]`.
- `2 0 4`: `4` нуля.
- `2 1 3`: `2` нуля (`d[2], d[3]`).

::figure{id="ed-rb3-zcnt"}

### Решение. Segment Tree с 8 счётчиками и тегом & mask

1. В каждом узле `p` храним 8 счётчиков `tree[p * 8 .. p * 8 + 7]` (плоский список для скорости в Python).
2. `apply(p, mask)`: перекладываем `nxt[c & mask] += cnt[c]` и ставим `lazy[p] &= mask`.
3. В запросе суммируем только нулевую корзину `tree[node * 8]`!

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
    tree = [0] * (16 * size)
    lazy = [7] * size
    pos = 2
    for i in range(n):
        v = int(data[pos + i])
        tree[((size + i) << 3) + v] = 1
    pos += n
    for i in range(size - 1, 0, -1):
        b0 = i << 3
        bl = (i << 1) << 3
        br = ((i << 1) | 1) << 3
        for c in range(8):
            tree[b0 + c] = tree[bl + c] + tree[br + c]

    def apply(p: int, mask: int) -> None:
        if mask == 7:
            return
        base = p << 3
        nxt = [0, 0, 0, 0, 0, 0, 0, 0]
        for c in range(8):
            cnt = tree[base + c]
            if cnt:
                nxt[c & mask] += cnt
        for c in range(8):
            tree[base + c] = nxt[c]
        if p < size:
            lazy[p] &= mask

    def push(p: int) -> None:
        for s in range(h, 0, -1):
            i = p >> s
            lm = lazy[i]
            if lm != 7:
                apply(i << 1, lm)
                apply((i << 1) | 1, lm)
                lazy[i] = 7

    def pull(p: int) -> None:
        while p > 1:
            p >>= 1
            b0 = p << 3
            bl = (p << 1) << 3
            br = ((p << 1) | 1) << 3
            lm = lazy[p]
            if lm == 7:
                for c in range(8):
                    tree[b0 + c] = tree[bl + c] + tree[br + c]
            else:
                nxt = [0, 0, 0, 0, 0, 0, 0, 0]
                for c in range(8):
                    nxt[c & lm] += tree[bl + c] + tree[br + c]
                for c in range(8):
                    tree[b0 + c] = nxt[c]

    out: list[str] = []
    for _ in range(q):
        op = int(data[pos])
        l = int(data[pos + 1])
        r = int(data[pos + 2]) + 1
        if op == 1:
            mask = int(data[pos + 3])
            pos += 4
            if mask != 7:
                l0, r0 = l + size, r + size
                push(l0)
                push(r0 - 1)
                a, b = l0, r0
                while a < b:
                    if a & 1:
                        apply(a, mask)
                        a += 1
                    if b & 1:
                        b -= 1
                        apply(b, mask)
                    a >>= 1
                    b >>= 1
                pull(l0)
                pull(r0 - 1)
        else:
            pos += 3
            a, b = l + size, r + size
            push(a)
            push(b - 1)
            zeros = 0
            while a < b:
                if a & 1:
                    zeros += tree[a << 3]
                    a += 1
                if b & 1:
                    b -= 1
                    zeros += tree[b << 3]
                a >>= 1
                b >>= 1
            out.append(str(zeros))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O((n + q) log n). **Дополнительная память:** O(n).

### Типичные ошибки

- **Обновлять `tree[base + (c & mask)] += tree[base + c]` на месте без `nxt`.** Значение может перезатереть ещё не прочитанную корзину.
- **Инициализировать `lazy = [0] * size` вместо `[7] * size`.** Ноль является поглощающим элементом для `&`, а нейтральный равен `7`.
- **Забыть `if mask == 7: return`.** Без этого тратится лишняя работа на пустое обновление.
