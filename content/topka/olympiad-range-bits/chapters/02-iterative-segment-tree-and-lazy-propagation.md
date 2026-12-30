:::lead
Обычное **Prefix Sum** отвечает на сумму отрезка за \(O(1)\), но ломается, когда числа меняются. **Fenwick Tree** поддерживает прибавление в точке, а **Segment Tree** с **Lazy Propagation** умеет быстро обновлять целые отрезки (прибавление, умножение, минимум, сумма) за \(O(\log n)\) без рекурсии!
:::

## 1. Итеративный Segment Tree снизу вверх {#s1}

Вместо рекурсивного дерева на `4 * n` узлов удобно использовать **итеративный Segment Tree** размера `2 * size`, где `size` это наименьшая степень двойки `>= n`.

- Листья (элементы исходного списка) лежат в индексах `size .. size + n - 1`.
- Внутренний узел `i` (`1 .. size - 1`) хранит объединение своих двух детей: `tree[2 * i]` и `tree[2 * i + 1]`.
- Родитель узла `i` равен `i >> 1`.

Проверим на `n = 4` (`size = 4`, листья `[5, 2, 7, 1]` в позициях `4, 5, 6, 7`):

- `tree[2] = min(tree[4], tree[5]) = min(5, 2) = 2` (отрезок `[0, 2)`).
- `tree[3] = min(tree[6], tree[7]) = min(7, 1) = 1` (отрезок `[2, 4)`).
- `tree[1] = min(tree[2], tree[3]) = 1` (весь отрезок `[0, 4)`).

Запрос минимума на полуинтервале `[l, r)` сдвигается на `l += size, r += size`. Пока `l < r`: если `l` нечётный (`l & 1`), берём `tree[l]` и сдвигаем `l += 1`; если `r` нечётный, уменьшаем `r -= 1` и берём `tree[r]`; затем `l >>= 1; r >>= 1`.

::figure{id="rb2-iter-segtree"}

Запусти код и проверь итеративный **Segment Tree** на минимуме:

```python
class SegTreeMin:
    def __init__(self, nums: list[int]) -> None:
        self.n = len(nums)
        size = 1
        while size < self.n:
            size <<= 1
        self.size = size
        inf = 10**18
        self.tree = [inf] * (2 * size)
        for i, v in enumerate(nums):
            self.tree[size + i] = v
        for i in range(size - 1, 0, -1):
            a = self.tree[i << 1]
            b = self.tree[(i << 1) | 1]
            self.tree[i] = a if a < b else b

    def set_val(self, idx: int, val: int) -> None:
        i = idx + self.size
        self.tree[i] = val
        i >>= 1
        while i:
            a = self.tree[i << 1]
            b = self.tree[(i << 1) | 1]
            self.tree[i] = a if a < b else b
            i >>= 1

    def query(self, l: int, r: int) -> int:
        l += self.size
        r += self.size
        ans = 10**18
        while l < r:
            if l & 1:
                if self.tree[l] < ans:
                    ans = self.tree[l]
                l += 1
            if r & 1:
                r -= 1
                if self.tree[r] < ans:
                    ans = self.tree[r]
            l >>= 1
            r >>= 1
        return ans


st = SegTreeMin([5, 2, 7, 1, 4])
print("q(0,3):", st.query(0, 3), "q(1,5):", st.query(1, 5))
st.set_val(3, 9)
print("after:", st.query(1, 5))
```

## 2. Итеративный Lazy Propagation: apply, push, pull {#s2}

Когда нужно **прибавить `d` всем элементам на отрезке `[l, r)`** и спрашивать сумму на отрезке, обновлять каждый лист отдельно слишком долго. В **Lazy Propagation** мы храним отложенную добавку `lazy[i]` в узле `i` (который покрывает `length[i]` листьев):

- **`apply(i, d)`**: прибавить `d * length[i]` к `tree[i]` и (если `i < size`) прибавить `d` к `lazy[i]`.
- **`push(idx)`**: перед спуском к границе `idx` (`l` или `r - 1`) пройти по всем его предкам **сверху вниз** (`s = h .. 1`) и протолкнуть `lazy[p]` в обоих детей `p << 1` и `(p << 1) | 1`.
- **`pull(idx)`**: после обновления границ пересчитать предков **снизу вверх** (`i >>= 1`), не забывая добавлять собственный `lazy[i] * length[i]`!

::figure{id="rb2-lazy-push"}

Запусти код и сверь сумму с прямым циклом:

```python
class LazyAddSum:
    def __init__(self, nums: list[int]) -> None:
        size = 1
        while size < len(nums):
            size <<= 1
        self.size = size
        self.h = size.bit_length() - 1
        self.tree = [0] * (2 * size)
        self.length = [1] * (2 * size)
        self.lazy = [0] * size
        for i, v in enumerate(nums):
            self.tree[size + i] = v
        for i in range(size - 1, 0, -1):
            self.tree[i] = self.tree[i << 1] + self.tree[(i << 1) | 1]
            self.length[i] = self.length[i << 1] + self.length[(i << 1) | 1]

    def _apply(self, p: int, val: int) -> None:
        self.tree[p] += val * self.length[p]
        if p < self.size:
            self.lazy[p] += val

    def _push(self, p: int) -> None:
        for s in range(self.h, 0, -1):
            i = p >> s
            d = self.lazy[i]
            if d:
                self._apply(i << 1, d)
                self._apply((i << 1) | 1, d)
                self.lazy[i] = 0

    def _pull(self, p: int) -> None:
        while p > 1:
            p >>= 1
            self.tree[p] = self.tree[p << 1] + self.tree[(p << 1) | 1] + self.lazy[p] * self.length[p]

    def range_add(self, l: int, r: int, val: int) -> None:
        l0 = l + self.size
        r0 = r + self.size
        self._push(l0)
        self._push(r0 - 1)
        l, r = l0, r0
        while l < r:
            if l & 1:
                self._apply(l, val)
                l += 1
            if r & 1:
                r -= 1
                self._apply(r, val)
            l >>= 1
            r >>= 1
        self._pull(l0)
        self._pull(r0 - 1)

    def range_sum(self, l: int, r: int) -> int:
        l += self.size
        r += self.size
        self._push(l)
        self._push(r - 1)
        res = 0
        while l < r:
            if l & 1:
                res += self.tree[l]
                l += 1
            if r & 1:
                r -= 1
                res += self.tree[r]
            l >>= 1
            r >>= 1
        return res


st = LazyAddSum([1, 2, 3, 4, 5])
st.range_add(1, 4, 10)
st.range_add(2, 5, -3)
print("sums:", st.range_sum(0, 5), st.range_sum(1, 3))
```

## 3. Композиция аффинных операций (mul, add) {#s3}

Если на отрезке разрешены **две** операции `x -> x * mul + add` (умножение и прибавление по модулю `MOD`), порядок их композиции **имеет значение**!

Проверим на числе `x = 2`:

- Сначала `(mul=3, add=1)`: `2 * 3 + 1 = 7`.
- Потом поверх применяем `(mul=2, add=5)`: `7 * 2 + 5 = 19`.

Раскроем скобки: `(x * m1 + a1) * m2 + a2 = x * (m1 * m2) + (a1 * m2 + a2)`.

- `new_mul = (m1 * m2) % MOD` (`3 * 2 = 6`).
- `new_add = (a1 * m2 + a2) % MOD` (`1 * 2 + 5 = 7`).
- Проверка на `x = 2`: `2 * 6 + 7 = 19`!

Обрати внимание: для пустого тега нейтральный элемент равен `(mul=1, add=0)`!

```python
MOD = 1_000_000_007


def compose_affine(old_m: int, old_a: int, new_m: int, new_a: int) -> tuple[int, int]:
    return (old_m * new_m) % MOD, (old_a * new_m + new_a) % MOD


m, a = compose_affine(3, 1, 2, 5)
print("composed:", (m, a), "check x=2:", (2 * m + a) % MOD)
```

:::rule
**Правило Lazy Propagation.** Перед запросом или изменением полуинтервала `[l, r)` обязательно делай `_push(l + size)` и `_push(r + size - 1)`. Если операция не коммутативна (как `(mul, add)`), при композиции старый тег умножается на новый множитель: `new_add = old_add * new_m + new_a`.
:::

## 4. Что нужно запомнить {#s4}

- В итеративном **Segment Tree** работаем с полуинтервалом `[l, r)`, поэтому правый край для `_push` и `_pull` равен `r + size - 1` (последний включённый лист).
- В `_pull(p)` не забывай учитывать `self.lazy[p]`, если он не равен нулю (или делай `_push` на оба края до изменения и после).
- Нейтральный аффинный тег равен `(1, 0)`, а не `(0, 0)`.

## 5. Как решать задачи этой главы {#s5}

1. В тренажёре **Тренажёр: допиши итеративный Segment Tree** реализуй `set_val` и `query` для минимума на полуинтервале.
2. В задаче прибавления на отрезке и суммы реализуй `LazyAddSum` со знаковыми значениями `val`.
3. В задаче с аффинными обновлениями объедини операции `x -> x * mul + add` по модулю `10^9 + 7`.
