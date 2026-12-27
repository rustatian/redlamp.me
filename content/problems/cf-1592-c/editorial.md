### Разбор примеров и ключевое наблюдение

Обозначим через `total` побитовый XOR значений всех вершин Tree.

**Случай 1: `total == 0`.** Возьмём четвёртый набор примера 1: \(n = 5, k = 3\), \(a = [1, 6, 4, 1, 2]\). Здесь \(1 \oplus 6 \oplus 4 \oplus 1 \oplus 2 = 0\). Если удалить *любое* одно ребро, Tree распадётся на два Connected Components с XOR \(x\) и \(y\). Так как \(x \oplus y = \text{total} = 0\), получаем \(x = y\). По условию \(k \ge 2\), поэтому удалить 1 ребро всегда разрешено. Ответ - `YES`.

**Случай 2: `total != 0`.** Пусть удалось разбить Tree на \(m \ge 2\) Connected Components с одинаковым XOR, равным \(c\). Тогда общий XOR равен \(c \oplus c \oplus \dots \oplus c\) (\(m\) раз). При чётном \(m\) все пары сокращаются и выходит `0`, что противоречит `total != 0`. Значит, \(m\) нечётно (\(m \ge 3\)) и \(c = \text{total}\).

Кроме того, если существует разбиение на \(m \ge 5\) Connected Components с XOR равным `total`, можно склеить любые три соседних Connected Components обратно в один: её XOR снова будет \(\text{total} \oplus \text{total} \oplus \text{total} = \text{total}\), а число Connected Components уменьшится на 2. Повторяя это, всегда приходим к разбиению ровно на **3 Connected Components** с XOR равным `total`.

Значит, при `total != 0` ответ `YES` тогда и только тогда, когда \(k \ge 3\) и в Tree можно удалить 2 ребра, получив 3 Connected Components с XOR равным `total`.

Проверим на пути `1 - 2 - 3 - 4 - 5` со значениями \([3, 3, 3, 3, 3]\): здесь `total = 3`. При \(k = 2\) (это запрещает удалять больше одного ребра) ответ `NO`. При \(k = 3\) можно удалить рёбра `(4, 5)` и `(3, 4)`: получатся три Connected Components `{5}`, `{4}` и `{1, 2, 3}` с XOR равным `3`, ответ `YES`.

### Медленный подход и Greedy DFS снизу вверх

Перебор всех пар удаляемых рёбер с подсчётом XOR Connected Components требует O(n<sup>2</sup>) времени, что не подходит для \(n = 10^5\).

Подвесим Tree за вершину `1` с помощью итеративного **DFS** (без рекурсии, чтобы не получить `RecursionError` на длинной цепочке) и запомним порядок входа `order` и родителей `parent`. Затем пройдём по `reversed(order)` - от листьев к корню, поддерживая в `sub[v]` текущий XOR оставшегося поддерева вершины `v`:

- если \(v \ne 1\) и `sub[v] == total`, режем ребро `(v, parent[v])`: увеличиваем счётчик `cuts` и *не* передаём `sub[v]` родителю (оставляем вклад `0`);
- иначе делаем `sub[parent[v]] ^= sub[v]`.

Почему этот Greedy подход не упустит верное разбиение на 3 Connected Components? Возможны два расположения двух верных разрезов `x` и `y`:

1. Поддеревья `x` и `y` не вложены друг в друга, и оба имеют XOR равный `total`. При проходе снизу вверх внутри поддерева `x` обязательно найдётся первый разрез (либо сам `x`, либо более глубокий узел с XOR `total`). Аналогично внутри `y` найдётся второй разрез.
2. Поддерево `x` вложено в `y`: исходный XOR у `x` равен `total`, а у `y` равен `0` (так как оставшаяся часть `y` без `x` имеет XOR `total`). Когда внутри `x` отрезается кусок с XOR `total`, остаточный XOR узла `y` меняется с `0` на `total`, поэтому при подъёме до `y` (если не нашёлся разрез раньше внутри `y` без `x`) будет отрезан и `y`.

Поскольку корень `1` мы не режем, после двух разрезов оставшаяся часть гарантированно непуста (содержит вершину `1`) и имеет XOR \(\text{total} \oplus \text{total} \oplus \text{total} = \text{total}\). Значит, ответ `YES` ровно при `cuts >= 2`.

::figure{id="ed-cf1592c-cut"}

```python no-run
import sys


def solve() -> None:
    data = list(map(int, sys.stdin.buffer.read().split()))
    t = data[0]
    pos = 1
    out = []

    for _ in range(t):
        n, k = data[pos], data[pos + 1]
        pos += 2
        a = [0] * (n + 1)
        total = 0
        for i in range(1, n + 1):
            val = data[pos]
            pos += 1
            a[i] = val
            total ^= val

        adj: list[list[int]] = [[] for _ in range(n + 1)]
        for _ in range(n - 1):
            u, v = data[pos], data[pos + 1]
            pos += 2
            adj[u].append(v)
            adj[v].append(u)

        if total == 0:
            out.append("YES")
            continue
        if k < 3:
            out.append("NO")
            continue

        # Iterative DFS builds parent links and discovery order without recursion.
        parent = [0] * (n + 1)
        parent[1] = -1
        order = []
        stack = [1]
        while stack:
            u = stack.pop()
            order.append(u)
            pu = parent[u]
            for v in adj[u]:
                if v != pu:
                    parent[v] = u
                    stack.append(v)

        sub = a
        cuts = 0
        for v in reversed(order):
            if v == 1:
                continue
            if sub[v] == total:
                cuts += 1
                if cuts == 2:
                    break
            else:
                sub[parent[v]] ^= sub[v]

        out.append("YES" if cuts >= 2 else "NO")

    sys.stdout.write("\n".join(out) + "\n")


solve()
```

**Время:** O(n) на один набор и O(∑n) суммарно по всем наборам входных данных. **Дополнительная память:** O(n) для списка соседей, `parent`, `order` и `sub`.

### Типичные ошибки

- **Забыть проверку `k < 3` в ветке `total != 0`.** При ненулевом общем XOR нужно разбить `Tree` минимум на `3` `Connected Components` (удалить хотя бы `2` ребра): в третьем наборе примера 1 (`n = 5, k = 2`, `[1, 7, 2, 3, 5]`) разрешено удалить лишь `1` ребро, поэтому ответ `NO`.
- **Передавать `sub[v]` родителю после разреза или разрешать разрез в корне `v == 1`.** Если после разреза всё равно выполнить `sub[parent[v]] ^= sub[v]`, то у предка при вложенных разрезах остаточный XOR не изменится с `0` на `total` и второй разрез не найдётся; а разрез корня оставит пустую оставшуюся часть.
- **Обходить `Tree` рекурсивным `DFS` при \(n = 10^5\).** На дереве-цепочке глубина вызовов превысит лимит рекурсии Python (`1000`) и вызовет `RecursionError`, поэтому нужен итеративный обход через явный `Stack`.
