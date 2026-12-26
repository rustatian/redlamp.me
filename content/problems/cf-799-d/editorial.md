### Главное наблюдение: хватит 34 самых больших расширений

Все множители не меньше \(2\), а стороны прямоугольника \(a, b \le 10^5\). Поскольку \(2^{17} = 131\,072 \gt 10^5\), для увеличения `h` до `a` нужно не больше \(17\) расширений, и для увеличения `w` до `b` тоже не больше \(17\) расширений. Значит, больше \(17 + 17 = 34\) расширений никогда не понадобится.

К тому же по правилу обмена всегда выгодно брать самые большие множители: если в каком-то ответе из `k` расширений использован множитель меньше одного из неиспользованных, заменим его на больший - итоговые стороны только вырастут. Поэтому упорядочим множители по убыванию и оставим только первые `34` (`ext[:34]`).

Есть два варианта повернуть прямоугольник: получить `h ≥ a, w ≥ b` или `h ≥ b, w ≥ a`. Для каждой цели нужны минимальные суммарные множители `nh = ceil(target_h / h)` и `nw = ceil(target_w / w)` (так как \(a, b, h, w \ge 1\), формула `(target + cur - 1) // cur` всегда не меньше `1`). Если хотя бы для одной цели `nh == 1` и `nw == 1`, ответ сразу `0`.

### Решение 1. Meet-in-the-Middle и Two Pointers

Пробуем число расширений `k_len` от `1` до `len(ext)`. При минимальном подходящем `k_len` мы обязаны использовать **все** `k_len` самых больших расширений (иначе хватило бы `k_len - 1`). Значит, нужно разбить `ext[:k_len]` на две группы с произведениями `P ≥ nh` и `Q ≥ nw`.

При `k_len = 34` прямой перебор \(2^{34}\) невозможен. Применим Meet-in-the-Middle: разделим `ext[:k_len]` пополам (по не больше \(17\) элементов). В каждой половине храним только **недоминируемые** пары `(p, q)` с обрезкой `p = min(p, nh)` и `q = min(q, nw)`: если у двух пар одинаковое `p`, оставляем большее `q`; идя по убыванию `p`, оставляем пару, только если её `q` строго больше уже встреченного максимума. После этого в `left` (развернув список) `p` растёт, а `q` убывает; в `right` `p` убывает, а `q` растёт.

Теперь проверяем, найдутся ли `(lp, lq) ∈ left` и `(rp, rq) ∈ right` с `lp · rp ≥ nh` и `lq · rq ≥ nw`, с помощью Two Pointers: при росте `lp` нижняя граница `req_rp = ceil(nh / lp)` не растёт, поэтому указатель `j` по `right` движется только вправо, поддерживая `max_rq` среди всех правых пар с `rp ≥ req_rp`. Пара найдена, когда `lq · max_rq ≥ nw`.

Проверим на примере 4: `a = 3`, `b = 4`, `h = 1`, `w = 1`, `ext = [3, 2, 2]`. Для цели `(nh, nw) = (3, 4)` при `k_len = 3` получаем `left = [(1, 3), (3, 1)]` (из `[3]`) и `right = [(3, 1), (2, 2), (1, 4)]` (из `[2, 2]`). На `(1, 3)` нужно `rp ≥ 3`: подходит только `(3, 1)`, произведение \(3 \cdot 1 = 3 \lt 4\). На `(3, 1)` нужно `rp ≥ 1`: подходят все три пары, `max_rq = 4`, и \(1 \cdot 4 = 4 \ge 4\) - ответ `3`.

::figure{id="ed-cf799d-mitm"}

**Почему алгоритм корректен:** обрезка значений до `nh` и `nw` не меняет истинность неравенств `lp · rp ≥ nh` и `lq · rq ≥ nw`. Отбрасывание доминируемых пар безопасно: если `p1 ≥ p2` и `q1 ≥ q2`, то любая правая пара, подходящая к `(p2, q2)`, подойдёт и к `(p1, q1)`.

```python no-run
import sys


def solve() -> None:
    data = list(map(int, sys.stdin.read().split()))
    a, b, h, w, n = data[0], data[1], data[2], data[3], data[4]
    ext = sorted(data[5 : 5 + n], reverse=True)[:34]

    def need_mult(target: int, cur: int) -> int:
        return (target + cur - 1) // cur

    def can_with_k(k_len: int, nh: int, nw: int) -> bool:
        arr = ext[:k_len]
        mid = k_len // 2

        def gen(sub: list[int]) -> list[tuple[int, int]]:
            pairs = [(1, 1)]
            for x in sub:
                best: dict[int, int] = {}
                for p, q in pairs:
                    np = min(p * x, nh)
                    if q > best.get(np, 0):
                        best[np] = q
                    nq = min(q * x, nw)
                    if nq > best.get(p, 0):
                        best[p] = nq
                pruned: list[tuple[int, int]] = []
                max_q = 0
                for p, q in sorted(best.items(), reverse=True):
                    if q > max_q:
                        pruned.append((p, q))
                        max_q = q
                pairs = pruned
            return pairs

        left = gen(arr[:mid])
        right = gen(arr[mid:])
        left.reverse()
        j = 0
        max_rq = 0
        len_r = len(right)
        for lp, lq in left:
            req_rp = (nh + lp - 1) // lp
            while j < len_r and right[j][0] >= req_rp:
                if right[j][1] > max_rq:
                    max_rq = right[j][1]
                j += 1
            if max_rq > 0 and lq * max_rq >= nw:
                return True
        return False

    goals = [(need_mult(a, h), need_mult(b, w)), (need_mult(b, h), need_mult(a, w))]
    if any(nh <= 1 and nw <= 1 for nh, nw in goals):
        print(0)
        return
    for k_len in range(1, len(ext) + 1):
        for nh, nw in goals:
            if can_with_k(k_len, nh, nw):
                print(k_len)
                return
    print(-1)


solve()
```

**Время:** ожидаемое O(n log n + K^2 · P log P) (из-за операций с Hash Table `dict`), где \(K = \min(n, 34)\), а `P` - размер недоминируемого фронта одной половины (не больше \(\min(2^{\lceil K/2 \rceil}, \max(a, b))\); на практике благодаря объединению одинаковых произведений и отсечению `P` очень мал). **Дополнительная память:** O(n + P) для списка расширений и фронтов `left` и `right`.

### Решение 2. Dynamic Programming по длине стороны (разбор Codeforces)

Ту же идею отбора `34` самых больших множителей можно записать через Dynamic Programming: будем хранить в Hash Table `dp[x]` наибольшую достижимую вторую сторону `y` при первой стороне `x`, обрезая обе координаты сверху значением `lim = max(a, b)` (если сторона уже не меньше `max(a, b)`, она подходит и под `a`, и под `b`). На каждом шаге `step` для каждого состояния `(x, y)` либо умножаем `x` на `mult`, либо умножаем `y` на `mult`, и после пересчёта проверяем, вмещается ли прямоугольник `a × b` (или `b × a`).

::figure{id="ed-cf799d-dp"}

**Почему алгоритм корректен:** если ответ равен `step`, оптимальное решение использует `step` наибольших множителей. После `step` итераций словарь `dp` содержит все пары достижимых обрезанных сторон с максимальной второй стороной для каждой первой, поэтому подходящая пара гарантированно найдётся ровно на шаге `step`.

```python no-run
import sys


def solve() -> None:
    data = list(map(int, sys.stdin.read().split()))
    a, b, h, w, n = data[0], data[1], data[2], data[3], data[4]
    ext = sorted(data[5 : 5 + n], reverse=True)[:34]
    if (h >= a and w >= b) or (h >= b and w >= a):
        print(0)
        return

    lim = max(a, b)
    dp: dict[int, int] = {min(h, lim): min(w, lim)}
    for step, mult in enumerate(ext, 1):
        nxt: dict[int, int] = {}
        for x, y in dp.items():
            nx = x * mult
            if nx > lim:
                nx = lim
            if y > nxt.get(nx, 0):
                nxt[nx] = y
            ny = y * mult
            if ny > lim:
                ny = lim
            if ny > nxt.get(x, 0):
                nxt[x] = ny
        dp = nxt
        for x, y in dp.items():
            if (x >= a and y >= b) or (x >= b and y >= a):
                print(step)
                return
    print(-1)


solve()
```

**Время:** ожидаемое O(n log n + K · S) (из-за операций со словарём `dict`), где \(K = \min(n, 34)\), а `S` - число достижимых обрезанных длин `x ≤ max(a, b)` (в худшем случае не больше <code>10<sup>5</sup></code>, обычно намного меньше). **Дополнительная память:** O(n + S) для списка расширений и словарей `dp` и `nxt`.

### Типичные ошибки

- **Забыть повернуть прямоугольник:** в условии можно разместить `a × b` как вдоль `h × w`, так и вдоль `w × h`. Проверяйте обе ориентации.
- **Сделать `ext[:17]` вместо `ext[:34]`:** `17` расширений хватает на **одну** сторону, а при старте `1 × 1` и цели <code>10<sup>5</sup> × 10<sup>5</sup></code> с множителями `2` нужны по `17` расширений на каждую сторону (всего `34`).
- **Не округлять `target / cur` вверх:** если `a = 5` и `h = 2`, множителя `2` мало (`2 · 2 = 4 < 5`); нужен минимум `ceil(5 / 2) = 3`.
