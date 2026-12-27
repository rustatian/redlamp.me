Тебе нужно пройти `numCourses` курсов с номерами от `0` до `numCourses - 1`. Дан список `prerequisites`, где пара <code>prerequisites[i] = [a<sub>i</sub>, b<sub>i</sub>]</code> означает, что перед курсом <code>a<sub>i</sub></code> обязательно нужно пройти курс <code>b<sub>i</sub></code>.

Например, пара `[0, 1]` означает, что для прохождения курса `0` сначала нужно пройти курс `1`.

Верни `True`, если можно завершить все курсы, и `False` в противном случае.

Метод класса `Solution`: `def canFinish(self, numCourses: int, prerequisites: list[list[int]]) -> bool`.

### Пример 1

```text
Вход: numCourses = 2, prerequisites = [[1,0]]
Выход: True
```

Пояснение: всего `2` курса. Сначала проходим курс `0`, затем курс `1`.

### Пример 2

```text
Вход: numCourses = 2, prerequisites = [[1,0],[0,1]]
Выход: False
```

Пояснение: курс `1` требует курс `0`, а курс `0` требует курс `1` - замкнутый круг.

### Ограничения

- <code>1 ≤ numCourses ≤ 2000</code>
- <code>0 ≤ prerequisites.length ≤ 5000</code>
- `prerequisites[i].length == 2`
- <code>0 ≤ a<sub>i</sub>, b<sub>i</sub> &lt; numCourses</code>
- все пары <code>[a<sub>i</sub>, b<sub>i</sub>]</code> различны
