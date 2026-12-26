Даны два Array положительных целых чисел `chargeTimes` и `runningCosts` длины `n`. Зарядка робота `i` стоит `chargeTimes[i]`, работа - `runningCosts[i]`. Дан бюджет `budget`.

Стоимость запуска `k` роботов подряд равна `max(chargeTimes) + k * sum(runningCosts)`. Максимум и сумма берутся только по выбранным роботам.

Верните *наибольшее число роботов подряд*, которых можно запустить в пределах бюджета.

Метод класса `Solution`: `def maximumRobots(self, chargeTimes: list[int], runningCosts: list[int], budget: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> chargeTimes = [3,6,1,3,4], runningCosts = [2,1,3,4,5], budget = 25
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> первые три робота стоят max(3,6,1) + 3 * sum(2,1,3) = 6 + 3 * 6 = 24. Ни одно окно длины 4 не укладывается в бюджет.
```

### Пример 2

```text
<strong>Вход:</strong> chargeTimes = [11,12,19], runningCosts = [10,8,7], budget = 19
<strong>Выход:</strong> 0
<strong>Пояснение:</strong> даже один робот стоит больше бюджета: 21, 20 или 26.
```

### Ограничения

- `chargeTimes.length == runningCosts.length == n`
- <code>1 ≤ n ≤ 5 · 10<sup>4</sup></code>
- <code>1 ≤ chargeTimes[i], runningCosts[i] ≤ 10<sup>5</sup></code>
- <code>1 ≤ budget ≤ 10<sup>15</sup></code>
