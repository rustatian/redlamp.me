Разберём пример из условия: `a = [1, 4, 4, 4, 2, 2, 2, 2, 0, 0, 5, 7, 7]` (для удобства перейдём к 0-индексации `0..12`). Чтобы посчитать число одноцветных блоков на отрезке \([l, r]\), достаточно начать с `1` (первый элемент всегда открывает блок) и прибавить `1` за каждую пару соседей \((i, i + 1)\) внутри отрезка, где \(a_i \ne a_{i+1}\).

Заменим проверку \(a_i \ne a_{i+1}\) на побитовое XOR соседних элементов: \(d_i = a_i \oplus a_{i+1}\) для \(0 \le i \le n - 2\). Тогда \(a_i = a_{i+1}\) ровно тогда, когда \(d_i = 0\). Для примера получаем список из \(12\) чисел:

\[d = [5, 0, 0, 6, 0, 0, 0, 2, 0, 5, 2, 0]\]

Нулей в \(d\) ровно \(7\), значит на всём отрезке \([0, 12]\) число блоков равно \(1 + 12 - 7 = 6\).

### Как операции на отрезке действуют на разности \(d_i\)

В первой подзадаче \(n, q \le 2000\) можно обновлять элементы в цикле за O(nq). Посмотрим на подзадачу с одними `xor` и `ask`: если применить `xor x` ко всем элементам на \([l, r]\), то для любой внутренней пары \(l \le i \le r - 1\) оба числа получат одно и то же `^ x`, которое сокращается:

\[(a_i \oplus x) \oplus (a_{i+1} \oplus x) = a_i \oplus a_{i+1} = d_i\]

То есть внутри отрезка `xor` вообще не меняет \(d_i\), а изменить может только две граничные разности \(d_{l-1}\) и \(d_r\)!

Теперь проверим на маленьких числах, как на внутреннюю разность \(d_i\) действуют `and x` и `or x`. Возьмём пару \((4, 2)\) с \(d = 4 \oplus 2 = 6 = 110_2\) и применим `and 4` (\(100_2\)): получим \((4, 0)\), новая разность \(4 \oplus 0 = 4 = 100_2 = 6 \mathbin{\&} 4\). Возьмём пару \((5, 7)\) с \(d = 5 \oplus 7 = 2 = 010_2\) и применим `or 3` (\(011_2\)): получим \((7, 7)\), новая разность \(7 \oplus 7 = 0 = 2 \mathbin{\&} (\neg 3)\).

Почему так происходит в каждом бите \(b\)?

- При `and x`: если бит \(b\) в \(x\) равен \(0\), то в обоих числах этот бит обнуляется, значит их XOR в бите \(b\) становится \(0\). Если бит \(b\) в \(x\) равен \(1\), оба числа сохраняют этот бит, и их XOR не меняется. Итого \(d_i\) заменяется на \(d_i \mathbin{\&} x\).
- При `or x`: если бит \(b\) в \(x\) равен \(1\), то в обоих числах этот бит становится \(1\), а \(1 \oplus 1 = 0\), значит бит \(b\) в \(d_i\) обнуляется. Если бит \(b\) в \(x\) равен \(0\), бит не меняется. Итого \(d_i\) заменяется на \(d_i \mathbin{\&} (7 \oplus x)\).

:::rule
**Правило.** Для любой внутренней пары \(l \le i \le r - 1\) операции `and x`, `or x` и `xor x` на \([l, r]\) сводятся к одному и тому же действию над \(d_i\): побитовому AND с маской \(M\), где \(M = x\) для `and`, \(M = 7 \oplus x\) для `or` и \(M = 7\) для `xor`. На границах \(l - 1\) и \(r\) достаточно пересчитать \(d_{l-1} = a_{l-1} \oplus a_l\) и \(d_r = a_r \oplus a_{r+1}\).
:::

::figure{id="diff-segtree"}

### Два Segment Tree за O((n + q) log n)

Цвета лежат в диапазоне \(0..7\), значит и каждая разность \(d_i\) принимает всего \(8\) значений от \(0\) до \(7\). Построим два компактных итеративных Segment Tree.

1. **Дерево для точечных значений \(a_i\)** (чтобы мгновенно узнавать \(a_{l-1}, a_l, a_r, a_{r+1}\) на границах). Любая цепочка побитовых `and`, `or` и `xor` над 3 битами задаётся парой чисел \((A, B)\) как отображение \(v \mapsto (v \mathbin{\&} A) \oplus B\):
   - `and x` это \((x, 0)\);
   - `or x` это \((7 \oplus x, x)\) (проверка: при бите \(1\) в \(x\) получаем \(0 \oplus 1 = 1\), при бите \(0\) получаем \(v \oplus 0 = v\));
   - `xor x` это \((7, x)\).

   Композиция \((A_1, B_1)\), а затем \((A_2, B_2)\) равна \((A_1 \mathbin{\&} A_2,\ (B_1 \mathbin{\&} A_2) \oplus B_2)\). Дерево поддерживает обновление на отрезке и чтение в точке с проталкиванием меток от корня к листу за O(log n).

2. **Дерево для разностей \(d_0, \dots, d_{n-2}\)**. В каждой вершине храним \(8\) счётчиков `cnt[0..7]` (сколько позиций в отрезке вершины имеют значение \(k\)) и отложенную маску `lazy` (исходно \(7\)). При наложении маски `mask` все счётчики перераспределяются за \(7\) шагов: `cnt[k & mask] += cnt[k]`, `cnt[k] = 0` для каждого `k` от `1` до `7`, где `k & mask != k` (проход по возрастанию `k` безопасен на месте, потому что `k & mask < k` и результат уже неподвижен относительно `& mask`). Запрос `ask l r` возвращает `1 + (r - l) - zeros(l, r - 1)`, где `zeros` равно сумме `cnt[0]` на отрезке \([l, r - 1]\).

### Решение 1. Итеративные Segment Tree по значениям и 8-корзинным разностям

```python no-run
import sys


def solve() -> None:
    tokens = sys.stdin.buffer.read().split()
    n = int(tokens[0])
    q = int(tokens[1])
    a = [int(tokens[2 + i]) for i in range(n)]
    idx = 2 + n

    if n == 1:
        out = []
        for _ in range(q):
            if tokens[idx] == b"ask":
                out.append("1")
                idx += 3
            else:
                idx += 4
        if out:
            sys.stdout.write("\n".join(out) + "\n")
        return

    sz_a = 1 << (n - 1).bit_length()
    log_a = sz_a.bit_length() - 1
    ta = [7] * (2 * sz_a)
    tb = [0] * (2 * sz_a)

    def push_path_a(p: int) -> None:
        for h in range(log_a, 0, -1):
            v = p >> h
            a_tag = ta[v]
            b_tag = tb[v]
            if a_tag != 7 or b_tag != 0:
                lc = v << 1
                rc = lc | 1
                ta[lc] &= a_tag
                tb[lc] = (tb[lc] & a_tag) ^ b_tag
                ta[rc] &= a_tag
                tb[rc] = (tb[rc] & a_tag) ^ b_tag
                ta[v] = 7
                tb[v] = 0

    def update_a(l: int, r: int, a_tag: int, b_tag: int) -> None:
        l0 = l + sz_a
        r0 = r + sz_a
        push_path_a(l0)
        push_path_a(r0)
        li, ri = l0, r0
        while li <= ri:
            if li & 1:
                ta[li] &= a_tag
                tb[li] = (tb[li] & a_tag) ^ b_tag
                li += 1
            if not (ri & 1):
                ta[ri] &= a_tag
                tb[ri] = (tb[ri] & a_tag) ^ b_tag
                ri -= 1
            li >>= 1
            ri >>= 1

    def get_a(pos: int) -> int:
        p = pos + sz_a
        push_path_a(p)
        return (a[pos] & ta[p]) ^ tb[p]

    m = n - 1
    sz_d = 1 << (m - 1).bit_length()
    log_d = sz_d.bit_length() - 1
    cnt = [0] * (16 * sz_d)
    lazy = [7] * (2 * sz_d)

    for i in range(m):
        cnt[((sz_d + i) << 3) + (a[i] ^ a[i + 1])] = 1
    for v in range(sz_d - 1, 0, -1):
        base = v << 3
        lb = base << 1
        rb = lb + 8
        for k in range(8):
            cnt[base + k] = cnt[lb + k] + cnt[rb + k]

    def apply_d(v: int, mask: int) -> None:
        if mask == 7:
            return
        base = v << 3
        for k in range(1, 8):
            nk = k & mask
            if nk != k:
                cnt[base + nk] += cnt[base + k]
                cnt[base + k] = 0
        lazy[v] &= mask

    def push_path_d(p: int) -> None:
        for h in range(log_d, 0, -1):
            v = p >> h
            mk = lazy[v]
            if mk != 7:
                apply_d(v << 1, mk)
                apply_d((v << 1) | 1, mk)
                lazy[v] = 7

    def pull_path_d(p: int) -> None:
        p >>= 1
        while p > 0:
            if lazy[p] == 7:
                base = p << 3
                lb = base << 1
                rb = lb + 8
                for k in range(8):
                    cnt[base + k] = cnt[lb + k] + cnt[rb + k]
            p >>= 1

    def point_set_d(pos: int, val: int) -> None:
        p = pos + sz_d
        push_path_d(p)
        base = p << 3
        for k in range(8):
            cnt[base + k] = 0
        cnt[base + val] = 1
        pull_path_d(p)

    def range_and_d(l: int, r: int, mask: int) -> None:
        if l > r or mask == 7:
            return
        l0 = l + sz_d
        r0 = r + sz_d
        push_path_d(l0)
        push_path_d(r0)
        li, ri = l0, r0
        while li <= ri:
            if li & 1:
                apply_d(li, mask)
                li += 1
            if not (ri & 1):
                apply_d(ri, mask)
                ri -= 1
            li >>= 1
            ri >>= 1
        pull_path_d(l0)
        pull_path_d(r0)

    def range_zeros_d(l: int, r: int) -> int:
        if l > r:
            return 0
        l0 = l + sz_d
        r0 = r + sz_d
        push_path_d(l0)
        push_path_d(r0)
        li, ri = l0, r0
        res = 0
        while li <= ri:
            if li & 1:
                res += cnt[li << 3]
                li += 1
            if not (ri & 1):
                res += cnt[ri << 3]
                ri -= 1
            li >>= 1
            ri >>= 1
        return res

    out = []
    for _ in range(q):
        kind = tokens[idx]
        l = int(tokens[idx + 1]) - 1
        r = int(tokens[idx + 2]) - 1
        if kind == b"ask":
            idx += 3
            if l == r:
                out.append("1")
            else:
                out.append(str(1 + (r - l) - range_zeros_d(l, r - 1)))
        else:
            x = int(tokens[idx + 3])
            idx += 4
            if kind == b"and":
                update_a(l, r, x, 0)
                range_and_d(l, r - 1, x)
            elif kind == b"or":
                update_a(l, r, 7 ^ x, x)
                range_and_d(l, r - 1, 7 ^ x)
            else:
                update_a(l, r, 7, x)
            if l > 0:
                point_set_d(l - 1, get_a(l - 1) ^ get_a(l))
            if r < n - 1:
                point_set_d(r, get_a(r) ^ get_a(r + 1))

    if out:
        sys.stdout.write("\n".join(out) + "\n")


solve()
```

**Время:** O((n + q) log n) в худшем случае: каждое обновление и запрос проходят высоту двух Segment Tree за O(log n), а перераспределение `cnt` и пересчёт вершин выполняются ровно по 8 маскам. **Дополнительная память:** O(n) на хранение обоих Segment Tree (не более 4n вершин в каждом).

### Типичные ошибки

- **Забыть случай \(n = 1\).** Когда метеор всего один, список разностей \(d\) пуст, и любой запрос `ask 1 1` всегда даёт `1`.
- **Перезаписывать вершину в `pull_path_d`, когда на ней висит `lazy != 7`.** Если отрезок обновления полностью накрыл вершину `p`, её счётчики уже обновлены через `apply_d`, а дети ещё не получили эту метку.
- **Применять `range_and_d` к `[l, r]` вместо `[l, r - 1]`.** Разность \(d_r = a_r \oplus a_{r+1}\) пересекает правую границу отрезка, поэтому её нельзя накрывать внутренней маской: обе границы \(d_{l-1}\) и \(d_r\) нужно пересчитывать отдельно по актуальным \(a_i\).
