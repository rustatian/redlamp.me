### Почему не нужно хранить весь список nums2

Наивная симуляция на каждом запросе типа 1 переворачивает до \(n\) битов `nums1`, а на типе 2 пробегает все \(n\) элементов `nums2` - итого O(n · q) = \(10^{10}\) операций. Но посмотри на запросы типа 2 и 3: тип 3 спрашивает только **общую сумму** всех элементов `nums2`! А запрос типа 2 прибавляет к этой сумме ровно `p * (число единиц в nums1)`:

\[\sum_{i=0}^{n-1} (\text{nums2}[i] + p \cdot \text{nums1}[i]) = \text{sum2} + p \cdot \sum_{i=0}^{n-1} \text{nums1}[i].\]

Значит, список `nums2` целиком нам не нужен - достаточно хранить одно число `sum2 = sum(nums2)` и уметь быстро инвертировать биты на отрезке `[l..r]` и знать общее число единиц `ones[1]`.

### Итеративное Lazy Segment Tree с битом инверсии

В каждом узле `node` храним число единиц `ones[node]`, число настоящих листьев под ним `seg_len[node]` и отложенный бит инверсии `flip[node]` (0 или 1). Когда на узел приходит инверсия, нули и единицы меняются местами: `ones[node] = seg_len[node] - ones[node]`, а для внутреннего узла (`node < size`) переключаем метку `flip[node] ^= 1` (две инверсии отменяют друг друга).

На запросе типа 1 вызываем `push(l0)` и `push(r0 - 1)`, применяем `apply` ко всем покрывающим узлам на `[l0, r0)` и обновляем предков через `pull(l0)` и `pull(r0 - 1)`. Проверим на `nums1 = [1, 0, 1, 0]` (`size = 4`): запрос `[1, 0, 1]` целиком накрывает узел \(2\) (`ones[2] = 2 - 1 = 1`, `flip[2] = 1`, в корне `ones[1] = 2`), а следующий запрос `[1, 1, 2]` вызывает `push(5)` (спускает `flip[2]` в листья \(4, 5\)) и обнуляет листья \(5, 6\), доводя `ones[1]` до \(0\). Тогда на типе 2 просто делаем `sum2 += ones[1] * p` за O(1).

::figure{id="ed-flip-lazy"}

```python no-run
class Solution:
    def handleQuery(self, nums1: list[int], nums2: list[int], queries: list[list[int]]) -> list[int]:
        n = len(nums1)
        size, height = 1, 0
        while size < n:
            size <<= 1
            height += 1
        ones = [0] * (2 * size)
        seg_len = [0] * (2 * size)
        flip = [0] * (2 * size)
        for i in range(n):
            ones[size + i] = nums1[i]
            seg_len[size + i] = 1
        for i in range(size - 1, 0, -1):
            ones[i] = ones[2 * i] + ones[2 * i + 1]
            seg_len[i] = seg_len[2 * i] + seg_len[2 * i + 1]

        def apply(node: int) -> None:
            ones[node] = seg_len[node] - ones[node]
            if node < size:
                flip[node] ^= 1

        def push(node: int) -> None:
            for shift in range(height, 0, -1):
                p = node >> shift
                if flip[p]:
                    apply(2 * p)
                    apply(2 * p + 1)
                    flip[p] = 0

        def pull(node: int) -> None:
            node >>= 1
            while node > 0:
                val = ones[2 * node] + ones[2 * node + 1]
                ones[node] = seg_len[node] - val if flip[node] else val
                node >>= 1

        sum2 = sum(nums2)
        ans = []
        for q in queries:
            tp = q[0]
            if tp == 1:
                l0, r0 = q[1] + size, q[2] + 1 + size
                push(l0)
                push(r0 - 1)
                lc, rc = l0, r0
                while lc < rc:
                    if lc & 1:
                        apply(lc)
                        lc += 1
                    if rc & 1:
                        rc -= 1
                        apply(rc)
                    lc >>= 1
                    rc >>= 1
                pull(l0)
                pull(r0 - 1)
            elif tp == 2:
                sum2 += ones[1] * q[1]
            else:
                ans.append(sum2)
        return ans
```

**Время:** O(n + q log n) - тип 1 работает за O(log n), типы 2 и 3 за O(1). **Дополнительная память:** O(n) для списков `ones`, `seg_len` и `flip`.

### Типичные ошибки

- **Обновлять каждый элемент `nums2` на запросах типа `2` или `nums1` циклом на типе `1`.** При `n = 10^5` и `q = 10^5` прямое моделирование тратит до `10^10` операций, хотя запросу типа `3` нужна только общая сумма `sum2 += ones[1] * p`.
- **Забыть `+ 1` для правой границы полуинтервала (`r0 = q[2] + size` вместо `q[2] + 1 + size`).** Отрезок `[l, r]` в запросе типа `1` включает оба конца: без `+ 1` правая позиция `r` не инвертируется, и на тесте `nums1 = [1], nums2 = [0], queries = [[1, 0, 0], [2, 1, 0], [3, 0, 0]]` цикл `while lc < rc` пропустит единственную ячейку и вернёт `[1]` вместо `[0]`.
- **Писать `flip[node] = 1` вместо `flip[node] ^= 1` (или забыть `push`/`pull` на границах).** Присваивание `= 1` не отменяет двойную инверсию: два одинаковых запроса `[1, 0, 1]` подряд должны вернуть исходные биты, а `= 1` перевернёт отрезок только один раз.
