### Шаг 1: проверяем ловушку цен и считаем f(H) на маленьком примере

Заметим ловушку в ценах операций: перенос одного кирпича стоит \(M\), но тот же эффект даёт пара «убрать один кирпич за \(R\) и добавить один кирпич за \(A\)» стоимостью \(A + R\). Поэтому реальная цена переноса равна \(m_{\text{cost}} = \min(M, A + R)\) (в примере 4 при \(A = 1, R = 2, M = 4\) прямой перенос никогда не выгоден, потому что \(A + R = 3 \lt 4\)).

Проверим, как посчитать цену выравнивания до конкретной высоты \(H\) на примере 5: `h = [5, 5, 3, 6, 5]`, \(A = 1, R = 2, M = 2\) (\(m_{\text{cost}} = 2\)). Если выбрать \(H = 5\), то низкому столбику \(3\) не хватает \(\text{need} = 5 - 3 = 2\) кирпичей, а у высокого столбика \(6\) есть \(\text{extra} = 6 - 5 = 1\) лишний кирпич. Выгоднее перенести \(\text{mv} = \min(2, 1) = 1\) кирпич за \(2\) и докупить оставшийся \(1\) кирпич за \(1\): итого \(f(5) = 1 \cdot 2 + 1 \cdot 1 = 3\). Аналогично получаем на всём отрезке \([3..6]\): \(f(3) = 18\), \(f(4) = 10\), \(f(5) = 3\), \(f(6) = 6\), а приращения равны \(\Delta = [-8, -7, +3]\) - они только растут!

В общем случае для фиксированной высоты \(H\) считаем отдельно нехватку \(\text{need}(H) = \sum_{h_i \lt H} (H - h_i)\) и избыток \(\text{extra}(H) = \sum_{h_i \gt H} (h_i - H)\). Поскольку \(m_{\text{cost}} \le A + R\), делаем \(\text{mv} = \min(\text{need}, \text{extra})\) переносов, а остаток добираем по \(A\) или убираем по \(R\):

\[f(H) = \text{mv} \cdot m_{\text{cost}} + (\text{need} - \text{mv}) \cdot A + (\text{extra} - \text{mv}) \cdot R.\]

### Шаг 2: доказываем выпуклость f(H) на всём отрезке

Обозначим \(S = \sum h_i\) - общее число кирпичей, и \(L(H) = \#\{i : h_i \le H\}\). При шаге \(H \to H + 1\) нехватка растёт на \(\Delta\text{need}(H) = L(H)\), а избыток падает на \(\Delta\text{extra}(H) = -(N - L(H))\). При этом \(\text{extra}(H) - \text{need}(H) = S - N \cdot H\). Рассмотрим две ветки минимума \(\text{mv}\):

- \(f_1(H) = m_{\text{cost}} \cdot \text{need}(H) + R \cdot (S - N \cdot H)\) (совпадает с \(f(H)\) при \(N \cdot H \le S\), когда \(\text{need} \le \text{extra}\)). Его приращение равно \(\Delta f_1(H) = m_{\text{cost}} \cdot L(H) - N \cdot R\) - оно не убывает, значит \(f_1\) выпукла! (Проверка на примере 5 при \(H = 3\): \(L(3) = 1\), \(\Delta f_1(3) = 2 \cdot 1 - 5 \cdot 2 = -8 = f(4) - f(3)\).)
- \(f_2(H) = m_{\text{cost}} \cdot \text{extra}(H) + A \cdot (N \cdot H - S)\) (совпадает с \(f(H)\) при \(N \cdot H \ge S\), когда \(\text{need} \ge \text{extra}\)). Его приращение равно \(\Delta f_2(H) = -m_{\text{cost}} \cdot (N - L(H)) + A \cdot N = (A - m_{\text{cost}}) \cdot N + m_{\text{cost}} \cdot L(H)\) - оно тоже не убывает, значит \(f_2\) выпукла! (Проверка при \(H = 5\): \(L(5) = 4\), \(\Delta f_2(5) = (1 - 2) \cdot 5 + 2 \cdot 4 = +3 = f(6) - f(5)\).)

Теперь сравним сами функции: \(f_2(H) - f_1(H) = (A + R - m_{\text{cost}}) \cdot (N \cdot H - S)\). Так как \(m_{\text{cost}} \le A + R\), коэффициент \(A + R - m_{\text{cost}} \ge 0\), поэтому \(f(H) = \max(f_1(H), f_2(H))\) для каждого целого \(H\) (и в точке перехода через \(S / N\) наклон может только вырасти на \(N \cdot (A + R - m_{\text{cost}}) \ge 0\)). Максимум двух выпуклых функций выпукл, поэтому целочисленный Binary Search по условию `f(mid) <= f(mid + 1)` на \([\min(h), \max(h)]\) находит минимум за \(\le 30\) итераций.

### Трассировка примера 5

Для `h = [5, 5, 3, 6, 5]`, \(A = 1, R = 2, M = 2\) имеем \(f(3..6) = [18, 10, 3, 6]\): при `lo = 3, hi = 6, mid = 4` видим \(f(4) = 10 \gt f(5) = 3 \Rightarrow\) `lo = 5`; затем `mid = 5` даёт \(f(5) = 3 \le f(6) = 6 \Rightarrow\) `hi = 5`. Остановка на \(H = 5\), ответ \(3\).

::figure{id="ed-cf1355e-bs"}

```python no-run
import sys


def solve() -> None:
    data = list(map(int, sys.stdin.read().split()))
    n, add_c, rem_c, mov_c = data[0], data[1], data[2], data[3]
    h = data[4 : 4 + n]
    m_cost = min(mov_c, add_c + rem_c)

    def eval_cost(target: int) -> int:
        need = 0
        extra = 0
        for x in h:
            if x < target:
                need += target - x
            else:
                extra += x - target
        mv = need if need < extra else extra
        return mv * m_cost + (need - mv) * add_c + (extra - mv) * rem_c

    lo = min(h)
    hi = max(h)
    while lo < hi:
        mid = (lo + hi) // 2
        if eval_cost(mid) <= eval_cost(mid + 1):
            hi = mid
        else:
            lo = mid + 1
    print(eval_cost(lo))


solve()
```

**Время:** O(n log U), где \(U = \max(h) - \min(h) \le 10^9\) (не больше \(30\) итераций Binary Search по \(n\) столбикам). **Дополнительная память:** O(1) поверх входного списка `h`.
