### От квадратичного Dynamic Programming к запросу максимума на отрезке

Пусть \(\text{dp}[x]\) - наибольшая длина подходящей возрастающей Subsequence, оканчивающейся числом \(x\). Если просматривать `nums` слева направо, то перед числом \(x\) может стоять любое ранее встретившееся число \(y\) из отрезка \([\max(1, x - k)..x - 1]\):

\[\text{dp}[x] = \max\Big(\text{dp}[x],\ 1 + \max_{\max(1, x - k) \le y \le x - 1} \text{dp}[y]\Big).\]

Проверим на примере 1 (`nums = [4, 2, 1, 4, 3, 4, 5, 8, 15], k = 3`): когда приходит \(x = 5\), смотрим максимум \(\text{dp}\) на \([2..4]\) (там уже есть \(1 \to 3 \to 4\) длины \(3\)) и получаем \(\text{dp}[5] = 4\); для \(8\) смотрим \([5..7]\) и получаем \(\text{dp}[8] = 5\). Но искать максимум циклом по \(k\) значениям или по всем предыдущим элементам занимает O(n · k) или O(n²) - при \(n = k = 10^5\) это \(10^{10}\) шагов.

### Ускоряем переход итеративным Segment Tree максимума

Все значения лежат в небольшом диапазоне \(1..M\) (\(M = \max(\text{nums}) \le 10^5\)). Построим итеративное Segment Tree максимума по значениям \(1..M\) (листья \(0..size - 1\), где \(0\) и листья выше \(M\) не используются): для каждого числа `x` делаем один запрос максимума на полуинтервале `[max(1, x - k), x)` за O(log M) и точечное обновление `dp[x] = max(dp[x], best + 1)` за O(log M). В конце ответ равен общему максимуму в корне `tree[1]`.

::figure{id="ed-lis2-seg"}

```python no-run
class Solution:
    def lengthOfLIS(self, nums: list[int], k: int) -> int:
        max_v = max(nums)
        size = 1
        while size <= max_v:
            size <<= 1
        tree = [0] * (2 * size)

        for x in nums:
            lo = x - k if x - k > 1 else 1
            best = 0
            lc, rc = lo + size, x + size
            while lc < rc:
                if lc & 1:
                    if tree[lc] > best:
                        best = tree[lc]
                    lc += 1
                if rc & 1:
                    rc -= 1
                    if tree[rc] > best:
                        best = tree[rc]
                lc >>= 1
                rc >>= 1
            cand = best + 1
            pos = x + size
            if cand > tree[pos]:
                tree[pos] = cand
                pos >>= 1
                while pos > 0:
                    left_v = tree[2 * pos]
                    right_v = tree[2 * pos + 1]
                    tree[pos] = left_v if left_v > right_v else right_v
                    pos >>= 1
        return tree[1]
```

**Время:** O(n log M), где \(M = \max(\text{nums}) \le 10^5\). **Дополнительная память:** O(M) для списка `tree`.
