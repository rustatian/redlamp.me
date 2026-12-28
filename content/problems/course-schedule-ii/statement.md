Тебе нужно пройти `numCourses` курсов с номерами от `0` до `numCourses - 1`. Дан список `prerequisites`, где пара <code>prerequisites[i] = [a<sub>i</sub>, b<sub>i</sub>]</code> означает, что перед курсом <code>a<sub>i</sub></code> обязательно нужно пройти курс <code>b<sub>i</sub></code>.

Верни порядок прохождения всех курсов. Если существует несколько верных порядков, верни **любой** из них. Если пройти все курсы невозможно, верни пустой список `[]`.

Метод класса `Solution`: `def findOrder(self, numCourses: int, prerequisites: list[list[int]]) -> list[int]`.

### Пример 1

```text
Вход: numCourses = 2, prerequisites = [[1,0]]
Выход: [0,1]
```

Пояснение: сначала нужно пройти курс `0`, а потом курс `1`.

### Пример 2

```text
Вход: numCourses = 4, prerequisites = [[1,0],[2,0],[3,1],[3,2]]
Выход: [0,1,2,3]
```

Пояснение: курс `0` открывает курсы `1` и `2`, а они вместе открывают курс `3`. Подойдёт как `[0, 1, 2, 3]`, так и `[0, 2, 1, 3]`.

### Пример 3

```text
Вход: numCourses = 1, prerequisites = []
Выход: [0]
```

### Ограничения

- <code>1 ≤ numCourses ≤ 2000</code>
- <code>0 ≤ prerequisites.length ≤ numCourses · (numCourses - 1)</code>
- `prerequisites[i].length == 2`
- <code>0 ≤ a<sub>i</sub>, b<sub>i</sub> &lt; numCourses</code>
- <code>a<sub>i</sub> ≠ b<sub>i</sub></code>
- все пары <code>[a<sub>i</sub>, b<sub>i</sub>]</code> различны
