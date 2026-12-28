Проследим второй пример руками: `numCourses = 4`, `prerequisites = [[1, 0], [2, 0], [3, 1], [3, 2]]`.

Каждая пара `[a, b]` означает «сначала `b`, потом `a`», то есть направленное ребро `b -> a`. Получаем рёбра `0 -> 1`, `0 -> 2`, `1 -> 3`, `2 -> 3`. Посчитаем число входящих стрелок `indeg` для каждого курса:

- `indeg[0] = 0`: курс `0` можно пройти сразу;
- `indeg[1] = 1` и `indeg[2] = 1`: оба ждут курс `0`;
- `indeg[3] = 2`: ждёт оба курса `1` и `2`.

Берём свободный курс `0` в ответ `[0]`, снимаем его стрелки - у `1` и `2` счётчик падает до `0`. Берём `1` (`[0, 1]`), у `3` остаётся `indeg[3] = 1`. Берём `2` (`[0, 1, 2]`), у `3` счётчик падает до `0`. Наконец берём `3` и получаем `[0, 1, 2, 3]`.

### Решение. Алгоритм Кана (Topological Sort)

Мы строим **Topological Sort** ориентированного Graph зависимостей с помощью алгоритма Кана (глава 3 лекции «Graph Theory», раздел 1):

1. Для каждой пары `[course, prereq]` добавляем `course` в `adj[prereq]` и увеличиваем `indeg[course] += 1`.
2. Кладём в `Deque` все курсы с `indeg[v] == 0`.
3. Пока `Deque` не пуста, достаём `v = q.popleft()`, добавляем `v` в `order` и для каждого зависимого курса `u` из `adj[v]` уменьшаем `indeg[u] -= 1`. Если `indeg[u]` стало равно `0`, кладём `u` в `Deque`.
4. Если `len(order) == numCourses`, каждый курс встретился ровно один раз и стоит после всех своих требований - возвращаем `order`. Если `len(order) < numCourses`, оставшиеся курсы заблокированы циклом - возвращаем `[]`.

::figure{id="course-order-kahn"}

```python no-run
from collections import deque


class Solution:
    def findOrder(self, numCourses: int, prerequisites: list[list[int]]) -> list[int]:
        adj: list[list[int]] = [[] for _ in range(numCourses)]
        indeg = [0] * numCourses
        for course, prereq in prerequisites:
            adj[prereq].append(course)
            indeg[course] += 1

        q = deque(v for v in range(numCourses) if indeg[v] == 0)
        order: list[int] = []
        while q:
            v = q.popleft()
            order.append(v)
            for u in adj[v]:
                indeg[u] -= 1
                if indeg[u] == 0:
                    q.append(u)

        return order if len(order) == numCourses else []
```

**Время:** O(V + E) в худшем случае, где \(V = \text{numCourses}\) и \(E = \text{len}(\text{prerequisites})\). Каждая вершина попадает в `Deque` не более одного раза, а каждое ребро уменьшает `indeg` ровно один раз. **Дополнительная память:** O(V + E) в худшем случае для списка соседей `adj`, `indeg` и `Deque` (выходной список ответа `order` занимает O(V) отдельно).

### Типичные ошибки

- **Построить рёбра в обратную сторону: `adj[course].append(prereq)` вместо `adj[prereq].append(course)`.** Тогда на примере 1 (`numCourses = 2, prerequisites = [[1, 0]]`) алгоритм Кана вернёт `[1, 0]` вместо `[0, 1]`, нарушая требование «сначала `0`, потом `1`».
- **Вернуть `order` без проверки `len(order) == numCourses`.** На тесте `numCourses = 3, prerequisites = [[1, 0], [2, 1], [1, 2]]` курс `0` не зависит ни от кого и попадёт в `order = [0]`, но из-за цикла `1 <-> 2` все курсы пройти нельзя: без проверки код вернёт `[0]` вместо `[]`.
- **Добавлять соседа `u` в `Deque` до того, как `indeg[u]` обнулилось.** На примере 2 курс `3` зависит от `1` и `2`; если положить `3` в `Deque` сразу после `1` (при `indeg[3] == 1`) и затем ещё раз после `2`, курс `3` войдёт в `order` дважды (`[0, 1, 2, 3, 3]`, длина `5 != 4`), и функция ошибочно вернёт `[]`. А на несимметричном примере `numCourses = 5, prerequisites = [[1, 0], [4, 0], [2, 4], [3, 1], [3, 2]]` курс `3` вообще выйдет из `Deque` раньше своего требования `2`.
