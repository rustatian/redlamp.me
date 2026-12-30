### Разбор примера 1

`nums = [2, 1, 3, 2]`, `limit = 4`:

- `r = 0`: `cur = 2 <= 4`, `l = 0`, `win_len = 1`, `count = 1`, `max_len = 1`;
- `r = 1`: `cur = 3 <= 4`, `l = 0`, `win_len = 2`, `count = 3`, `max_len = 2`;
- `r = 2`: `cur = 6 > 4`, сдвигаем `l = 1` (`cur = 4`), `win_len = 2`, `count = 5`;
- `r = 3`: `cur = 6 > 4`, сдвигаем до `l = 3` (`cur = 2`), `win_len = 1`, `count = 6`.

Ответ `[6, 2]`.

::figure{id="ed-topka-tp-count"}

### Решение. Two Pointers и Sliding Window

1. Так как `nums[i] >= 0`, сумма окна `[l..r]` не убывает при расширении и не возрастает при сужении.
2. На каждом `r` добавляем `nums[r]` к `cur` и двигаем `l` вправо, пока `cur > limit`.
3. При `nums[r] > limit` указатель `l` доходит до `r + 1`, `cur` становится `0`, а `win_len = r - (r + 1) + 1 = 0`.
4. Прибавляем `win_len` к `count` и обновляем `max_len`.

```python no-run
def analyze_windows(nums: list[int], limit: int) -> list[int]:
    l = 0
    cur = 0
    count = 0
    max_len = 0
    for r, x in enumerate(nums):
        cur += x
        while cur > limit:
            cur -= nums[l]
            l += 1
        win_len = r - l + 1
        count += win_len
        if win_len > max_len:
            max_len = win_len
    return [count, max_len]


class Solution:
    def countBoundedSubarrays(self, nums: list[int], limit: int) -> list[int]:
        return analyze_windows(nums, limit)
```

**Время:** O(n) (оба указателя идут только вправо). **Дополнительная память:** O(1).

### Типичные ошибки

- **Писать `while l < r and cur > limit:`.** На примере 2 (`nums = [5, 6, 7], limit = 4`) одиночный элемент `5` не выкинется из окна и попадёт в ответ.
- **Добавлять `1` вместо `r - l + 1`.** Тогда потеряются все вложенные допустимые **Subarray**, оканчивающиеся в `r`.
- **Забывать про нули при `limit = 0`.** Нулевой элемент допустим (`0 <= 0`), а цикл `while cur > limit` автоматически сохраняет окна из нулей.
