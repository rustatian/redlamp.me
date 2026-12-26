### Почему физическая вставка в отсортированный список не успевает

Если на каждом шаге искать позицию вставки через Binary Search и вставлять элемент в `list` (`nums.insert(pos, x)`), то сдвиг хвоста списка занимает O(n), а для \(n = 10^5\) вставок выходит O(n²) = \(10^{10}\) операций. При этом сам список `nums` нам вообще не нужен - для стоимости вставки числа \(x\) достаточно знать два числа: сколько уже вставленных чисел строго меньше \(x\) и сколько строго больше \(x\).

### Частотное итеративное Segment Tree суммы по значениям

Значения `instructions[i]` лежат в отрезке \(1..M\) (\(M = \max(\text{instructions}) \le 10^5\)). Проверим пример 1 (`[1, 5, 6, 2]`): при вставках \(1\), \(5\), \(6\) минимум меньших и больших равен \(0\), а перед вставкой \(2\) в Segment Tree лежат \(\{1, 5, 6\}\) - меньше \(1\) число (сумма на \([1, 2)\)), больше \(2\) числа (сумма на \([3, 7)\)), платим \(\min(1, 2) = 1\). Построим итеративное Segment Tree суммы над частотами значений \(1..M\):

1. Для очередного числа `x` запрос суммы на полуинтервале `[1, x)` за O(log M) даёт количество строго меньших элементов `less`, а запрос на `[x + 1, max_v + 1)` даёт количество строго больших `greater` (существующие копии самого `x` не входят ни туда, ни сюда!).
2. Прибавляем `min(less, greater)` к ответу по модулю \(10^9 + 7\).
3. Увеличиваем `tree[x + size] += 1` и обновляем предков до корня за O(log M).

::figure{id="ed-sorted-seg"}

```python no-run
class Solution:
    def createSortedArray(self, instructions: list[int]) -> int:
        mod = 10**9 + 7
        max_v = max(instructions)
        size = 1
        while size <= max_v:
            size <<= 1
        tree = [0] * (2 * size)

        def range_sum(lo: int, hi: int) -> int:
            ans = 0
            lc, rc = lo + size, hi + size
            while lc < rc:
                if lc & 1:
                    ans += tree[lc]
                    lc += 1
                if rc & 1:
                    rc -= 1
                    ans += tree[rc]
                lc >>= 1
                rc >>= 1
            return ans

        cost = 0
        for x in instructions:
            less = range_sum(1, x)
            greater = range_sum(x + 1, max_v + 1)
            cost = (cost + (less if less < greater else greater)) % mod
            pos = x + size
            tree[pos] += 1
            pos >>= 1
            while pos > 0:
                tree[pos] = tree[2 * pos] + tree[2 * pos + 1]
                pos >>= 1
        return cost
```

**Время:** O(n log M), где \(M = \max(\text{instructions}) \le 10^5\). **Дополнительная память:** O(M) для списка `tree`.
