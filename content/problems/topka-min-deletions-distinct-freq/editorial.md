### Разбор примера 1

Для `"ceabaacb"` отсортированные по убыванию частоты: `[3, 2, 2, 1]`.

- `3`: потолок `cap = 3` -> оставляем `3`, новый `cap = 2`.
- `2`: `target = min(2, 2) = 2` -> удаляем `0`, новый `cap = 1`.
- `2`: `target = min(2, 1) = 1` -> удаляем `1`, новый `cap = 0`.
- `1`: `target = min(1, 0) = 0` -> удаляем `1`, новый `cap = 0`.

Итог: `0 + 0 + 1 + 1 = 2`.

::figure{id="ed-topka-min-del"}

### Решение. Жадный потолок по убыванию

1. Считаем `Counter(s)` и сортируем частоты по убыванию (`<= 26` чисел).
2. Держим `cap = len(s)` и `deleted = 0`.
3. Для каждой частоты `f`: `target = min(f, cap)`, `deleted += f - target`, `cap = max(0, target - 1)`.

```python no-run
import sys
from collections import Counter


def main() -> None:
    s = sys.stdin.read().strip()
    freqs = sorted(Counter(s).values(), reverse=True)
    cap = len(s)
    deleted = 0
    for f in freqs:
        target = f if f < cap else cap
        deleted += f - target
        cap = target - 1 if target > 0 else 0
    sys.stdout.write(f"{deleted}\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n) (`<= 26` букв алфавита). **Дополнительная память:** O(1) дополнительно (кроме входной строки).

### Типичные ошибки

- **Ограничивать нули (запрещать двум буквам стать `0`).** Нулевые частоты не обязаны быть различны: `cap` удерживается на `0` через `max(0, target - 1)`.
- **Идти по возрастанию частот вместо убывания.** На `[3, 2, 2, 1]` это даст лишние удаления.
- **Уменьшать `cap` без `max(0, ...)`.** Тогда `target` станет отрицательным и ответ завысится.
