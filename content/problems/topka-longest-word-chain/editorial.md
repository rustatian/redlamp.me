### Разбор примера 1

И `"apple"`, и `"apply"` имеют все префиксы в словаре (`"a", "ap", "app", "appl"`) и длину `5`. По **Lexicographic Order** `"apple" < "apply"`.

::figure{id="ed-topka-word-chain"}

### Решение. Поиск достижимых узлов в Trie + обратное восстановление

1. Вставляем все слова в **Trie**, ставя `end[u] = 1` в конечном узле каждого слова.
2. Обходим только узлы с `end[v] == 1` от корня (список `order` без рекурсии), вычисляя `depth[u]` и максимум `best_len`. Если `best_len == 0`, выводим `NONE`.
3. В обратном порядке по `order` отмечаем `can_reach_max[u] = 1`, если из узла `u` можно дойти до глубины `best_len`.
4. Жадно спускаемся от корня `best_len` раз, выбирая минимальную букву `ch` среди детей с `can_reach_max[v] == 1`.

```python no-run
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    children: list[dict[str, int]] = [{}]
    end = bytearray(1)
    for i in range(1, n + 1):
        w = data[i]
        u = 0
        for ch in w:
            nxt = children[u].get(ch)
            if nxt is None:
                nxt = len(children)
                children[u][ch] = nxt
                children.append({})
                end.append(0)
            u = nxt
        end[u] = 1

    depth = [0] * len(children)
    order = [0]
    best_len = 0
    for u in order:
        if depth[u] > best_len:
            best_len = depth[u]
        for v in children[u].values():
            if end[v]:
                depth[v] = depth[u] + 1
                order.append(v)

    if best_len == 0:
        sys.stdout.write("NONE\n")
        return

    can_reach_max = bytearray(len(children))
    for u in reversed(order):
        if depth[u] == best_len:
            can_reach_max[u] = 1
        else:
            for v in children[u].values():
                if can_reach_max[v]:
                    can_reach_max[u] = 1
                    break

    cur = 0
    out: list[str] = []
    for _ in range(best_len):
        for ch in sorted(children[cur]):
            v = children[cur][ch]
            if can_reach_max[v]:
                out.append(ch)
                cur = v
                break
    sys.stdout.write("".join(out) + "\n")


if __name__ == "__main__":
    main()
```

**Время:** O(S) (алфавит `<= 26`). **Дополнительная память:** O(S) на узлы **Trie**.

### Типичные ошибки

- **Использовать рекурсивную вставку в Trie для слова длины `10 000`.** Глубина **Call Stack** превысит лимит Python (`1000`) и вызовет `RecursionError` (при `sum |w_i| <= 100 000` полная цепочка префиксов имеет длину не более `446`, но отдельное слово в словаре может быть длиной до `100 000`).
- **Вывести пустую строку вместо `NONE`, когда нет слов длины `1`.** Проверяй `best_len == 0`.
- **Не проверять `end[v]` на промежуточных префиксах.** Тогда проскочит слово `"apple"` без слова `"app"`.
