### Разбор примера 1

Исходная цепочка `0 - 1 - 2 - 3`:

- удаляем ребро `1` (`1 - 2`) -> `{0,1}, {2,3}` (`2` компоненты);
- удаляем ребро `0` (`0 - 1`) -> `{0}, {1}, {2,3}` (`3` компоненты);
- удаляем ребро `2` (`2 - 3`) -> `4` изолированные вершины (`4` компоненты).

В обратном порядке (с конца): старт `4` -> записываем `4`, добавляем `(2, 3)` (`3`) -> записываем `3`, добавляем `(0, 1)` (`2`) -> записываем `2`, добавляем `(1, 2)` (`1`). Разворачиваем: `[2, 3, 4]`.

::figure{id="ed-topka-off-del"}

### Решение. Разворот времени в DSU

1. Помечаем все удаляемые рёбра `removed[idx] = 1`.
2. Объединяем в **DSU** все выжившие рёбра (`removed[idx] == 0`).
3. Проходим `del_order` справа налево: сначала записываем `comps` (это состояние **после** данного удаления!), затем объединяем концы ребра `del_order[j]`.
4. Записываем `ans[j] = comps` при обходе справа налево и печатаем `ans`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    m = int(data[1])
    q = int(data[2])
    pos = 3
    u_arr = [0] * m
    v_arr = [0] * m
    for i in range(m):
        u_arr[i] = int(data[pos])
        v_arr[i] = int(data[pos + 1])
        pos += 2
    del_order = [int(data[pos + j]) for j in range(q)]
    removed = bytearray(m)
    for idx in del_order:
        removed[idx] = 1

    parent = list(range(n))
    size = [1] * n
    comps = n

    def union(a: int, b: int) -> None:
        nonlocal comps
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        while parent[b] != b:
            parent[b] = parent[parent[b]]
            b = parent[b]
        if a != b:
            if size[a] < size[b]:
                a, b = b, a
            parent[b] = a
            size[a] += size[b]
            comps -= 1

    for i in range(m):
        if not removed[i]:
            union(u_arr[i], v_arr[i])

    ans = [0] * q
    for j in range(q - 1, -1, -1):
        ans[j] = comps
        idx = del_order[j]
        union(u_arr[idx], v_arr[idx])
    sys.stdout.write("\n".join(str(x) for x in ans) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O(n + m * alpha(n)). **Дополнительная память:** O(n + m).

### Типичные ошибки

- **Вызывать `union` до записи `ans[j] = comps`.** Тогда получится число компонент **до** удаления вместо **после**.
- **Забыть выжившие рёбра (`removed[i] == 0`).** Итоговое состояние должно учитывать все неудалённые рёбра.
- **Не развернуть порядок.** Мы проходим `q - 1..0` и пишем сразу в `ans[j]`.
