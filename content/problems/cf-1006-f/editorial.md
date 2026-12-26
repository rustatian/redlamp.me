### Почему обычный перебор путей не успевает

Из клетки \((0, 0)\) в клетку \((n - 1, m - 1)\) нужно сделать ровно \(n - 1\) шагов вниз и \(m - 1\) шагов вправо - всего \(L = n + m - 2\) шагов. При \(n = m = 20\) получается \(L = 38\) и \(C_{38}^{19} \approx 3{,}5 \cdot 10^{10}\) путей. Хранить все достижимые значения XOR в таблице Dynamic Programming тоже нельзя, потому что числа \(a_{i,j}\) достигают \(10^{18}\).

### Встреча на средней диагонали: Meet-in-the-Middle на сетке

Разделим длину пути \(L = n + m - 2\) на две половины: \(\text{half}_1 = \lfloor L / 2 \rfloor\) шагов от \((0, 0)\) вниз или вправо и \(\text{half}_2 = L - \text{half}_1\) шагов от \((n - 1, m - 1)\) вверх или влево. При \(n, m \le 20\) имеем \(\text{half}_1 \le 19\), поэтому с каждой стороны перебирается не больше \(2^{19} = 524\,288\) полупутей.

После ровно \(\text{half}_1\) шагов из \((0, 0)\) любой путь попадает на одну и ту же диагональ \(r + c = \text{half}_1\). Значит, клетку встречи на этой диагонали однозначно задаёт номер строки \(r\) (а столбец равен \(c = \text{half}_1 - r\)).

Остаётся аккуратно учесть клетку встречи \((r, c)\): она включена и в левый полупуть (XOR равен `l_xor`), и в правый полупуть (XOR равен `r_xor`). Если просто взять `l_xor ^ r_xor`, число `grid[r][c]` войдёт дважды и исчезнет (так как \(x \oplus x = 0\)). Поэтому XOR полного пути равен:

\[l_{\text{xor}} \oplus r_{\text{xor}} \oplus \text{grid}[r][c] = k \iff l_{\text{xor}} = r_{\text{xor}} \oplus k \oplus \text{grid}[r][c].\]

Проверим пример 1 (\(3 \times 3\), \(k = 11\), \(L = 4\), \(\text{half}_1 = \text{half}_2 = 2\)). Диагональ \(r + c = 2\) состоит из клеток \((0, 2) = 5\), \((1, 1) = 10\), \((2, 0) = 12\):

- из \((0, 0)\) за \(2\) шага получаем словари `cnt[0] = {6: 1}`, `cnt[1] = {9: 1, 15: 1}`, `cnt[2] = {9: 1}`;
- из \((2, 2)\) за \(2\) шага вверх и влево в \((1, 1)\) приходят пути с `r_xor = 4 ^ 6 ^ 10 = 8` (ищем `8 ^ 11 ^ 10 = 9`, \(+1\)) и `r_xor = 4 ^ 0 ^ 10 = 14` (ищем `14 ^ 11 ^ 10 = 15`, \(+1\)), а в \((2, 0)\) приходит `r_xor = 4 ^ 6 ^ 12 = 14` (ищем `14 ^ 11 ^ 12 = 9`, \(+1\)). Сумма совпадений равна \(3\).

::figure{id="ed-cf1006f-mitm"}

```python no-run
import sys


def solve() -> None:
    data = list(map(int, sys.stdin.read().split()))
    n, m, k = data[0], data[1], data[2]
    grid = []
    pos = 3
    for _ in range(n):
        grid.append(data[pos : pos + m])
        pos += m

    half1 = (n + m - 2) // 2
    half2 = (n + m - 2) - half1
    cnt: list[dict[int, int]] = [{} for _ in range(n)]

    def left_dfs(r: int, c: int, step: int, cur: int) -> None:
        if step == half1:
            row_map = cnt[r]
            row_map[cur] = row_map.get(cur, 0) + 1
            return
        if r + 1 < n:
            left_dfs(r + 1, c, step + 1, cur ^ grid[r + 1][c])
        if c + 1 < m:
            left_dfs(r, c + 1, step + 1, cur ^ grid[r][c + 1])

    left_dfs(0, 0, 0, grid[0][0])

    ans = 0

    def right_dfs(r: int, c: int, step: int, cur: int) -> None:
        nonlocal ans
        if step == half2:
            need = cur ^ k ^ grid[r][c]
            ans += cnt[r].get(need, 0)
            return
        if r > 0:
            right_dfs(r - 1, c, step + 1, cur ^ grid[r - 1][c])
        if c > 0:
            right_dfs(r, c - 1, step + 1, cur ^ grid[r][c - 1])

    right_dfs(n - 1, m - 1, 0, grid[n - 1][m - 1])
    print(ans)


solve()
```

**Время:** ожидаемое O(2^(L/2)), где \(L = n + m - 2 \le 38\) - не более \(2^{19}\) полупутей от каждого угла и ожидаемое O(1) при поиске в `dict` на встрече. **Дополнительная память:** O(2^(L/2)) для словарей `cnt[r]` на средней диагонали.
