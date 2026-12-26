### Почему нельзя просто проверять пики в цикле

На запросе `[1, l, r]` прямой подсчёт пиков от `l + 1` до `r - 1` делает до \(n\) шагов, что при \(n = q = 10^5\) даёт O(n · q) = \(10^{10}\) операций. При этом Prefix Sum не поможет напрямую, потому что запросы второго типа меняют элементы `nums` прямо между подсчётами.

### Храним флаги пиков и суммы блоков длины √n

Заметим два факта:

1. Внутри Subarray `nums[l..r]` крайние позиции `l` и `r` пиками быть не могут, а для любого внутреннего индекса \(i \in [l + 1..r - 1]\) оба его соседа \(i - 1\) и \(i + 1\) лежат в `nums[l..r]`. Значит, пик на \(i\) внутри `nums[l..r]` в точности совпадает с глобальным флагом `peak[i] = 1`, и ответ на запрос равен сумме `peak[l + 1 .. r - 1]` (или \(0\), если \(r - l \lt 2\)).
2. Изменение `nums[idx] = val` влияет на статус пика только в трёх соседних позициях: `idx - 1`, `idx` и `idx + 1` (внутри \(1..n - 2\)).

Проверим пример 2 (`nums = [4, 1, 4, 2, 1, 5]`, \(n = 6\), \(B = \text{isqrt}(6) = 2\)): пик стоит только на индексе \(2\) (\(4 \gt 1\) и \(4 \gt 2\)), поэтому `peak = [0, 0, 1, 0, 0, 0]` и суммы трёх блоков `b_sum = [0, 1, 0]`. Запрос `[1, 0, 2]` суммирует `peak` на \([1..1]\) и даёт \(0\), а запрос `[1, 0, 4]` суммирует \([1..3] = \text{peak}[1] + \text{b\_sum}[1] = 1\).

Разобьём список флагов `peak` на блоки длины \(B = \max(1, \text{isqrt}(n))\) и поддерживаем суммы блоков `b_sum`. Точечное обновление меняет не больше трёх флагов и три суммы блоков за O(1), а запрос суммы на `[l + 1 .. r - 1]` работает за O(√n) (не забываем отдельную ветку, когда оба края в одном блоке).

::figure{id="ed-peaks-sqrt"}

```python no-run
from math import isqrt


class Solution:
    def countOfPeaks(self, nums: list[int], queries: list[list[int]]) -> list[int]:
        n = len(nums)
        b = max(1, isqrt(n))
        peak = [0] * n
        b_sum = [0] * ((n + b - 1) // b)

        def refresh(i: int) -> None:
            if i <= 0 or i >= n - 1:
                return
            want = 1 if nums[i] > nums[i - 1] and nums[i] > nums[i + 1] else 0
            if want != peak[i]:
                b_sum[i // b] += want - peak[i]
                peak[i] = want

        for i in range(1, n - 1):
            refresh(i)

        ans = []
        for q in queries:
            if q[0] == 1:
                lo, hi = q[1] + 1, q[2] - 1
                if lo > hi:
                    ans.append(0)
                    continue
                bl, br = lo // b, hi // b
                if bl == br:
                    ans.append(sum(peak[lo : hi + 1]))
                else:
                    total = sum(peak[lo : (bl + 1) * b])
                    for blk in range(bl + 1, br):
                        total += b_sum[blk]
                    total += sum(peak[br * b : hi + 1])
                    ans.append(total)
            else:
                idx, val = q[1], q[2]
                nums[idx] = val
                refresh(idx - 1)
                refresh(idx)
                refresh(idx + 1)
        return ans
```

**Время:** O(n + q √n) - построение за O(n), обновление за O(1), каждый запрос за O(√n). **Дополнительная память:** O(n) для флагов `peak` и сумм блоков `b_sum`.
