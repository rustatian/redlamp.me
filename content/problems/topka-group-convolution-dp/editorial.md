### Разбор примера 1

- `s=0, x=0`: `1 * 3 = 3` (`res[0] = 3`).
- `s=0, x=1`: `1 * 1 = 1` и `s=1, x=0`: `2 * 3 = 6` -> `res[1] = 7`.
- `s=0, x=2`: `1 * 2 = 2` и `s=1, x=1`: `2 * 1 = 2` -> `res[2] = 4`.
- `s=1, x=2`: `2 * 2 = 4` (`res[3] = 4`).

::figure{id="ed-dp3-conv"}

### Решение. Пошаговая свёртка

1. Ставим `dp = [1]`.
2. Для каждой группы `opts` заводим `nxt = [0] * (len(dp) + len(opts) - 1)` и перебираем ненулевые пары `(s, v)` и `(x, w)`.
3. Возвращаем `dp`.

```python no-run
MOD = 1_000_000_007


class Solution:
    def convolveGroupWeights(self, groups: list[list[int]]) -> list[int]:
        dp = [1]
        for opts in groups:
            nxt = [0] * (len(dp) + len(opts) - 1)
            for s, v in enumerate(dp):
                if v == 0:
                    continue
                for x, w in enumerate(opts):
                    if w:
                        nxt[s + x] = (nxt[s + x] + v * w) % MOD
            dp = nxt
        return dp
```

**Время:** O(L^2), где `L = sum(|opts| - 1)`. **Дополнительная память:** O(L).

### Типичные ошибки

- **Начинать с `dp = [0]`.** Все произведения останутся нулями.
- **Создавать `nxt` длины `len(dp) + len(opts)`.** Лишний нулевой хвост сломает точное совпадение длины ответа.
- **Забыть `% MOD`.** Произведения весов быстро перерастут `10^9 + 7`.
