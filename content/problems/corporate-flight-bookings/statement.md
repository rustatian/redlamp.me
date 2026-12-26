Есть `n` рейсов, они пронумерованы от `1` до `n`.

Дан Array бронирований `bookings`, где <code>bookings[i] = [first<sub>i</sub>, last<sub>i</sub>, seats<sub>i</sub>]</code> означает бронирование рейсов с <code>first<sub>i</sub></code> по <code>last<sub>i</sub></code> (**включительно**): на **каждом рейсе** этого отрезка забронировано <code>seats<sub>i</sub></code> мест.

Верните *Array* `answer` *длины* `n`*, где* `answer[i]` *это общее число мест, забронированных на рейс* `i`.

Метод класса `Solution`: `def corpFlightBookings(self, bookings: list[list[int]], n: int) -> list[int]`.

### Пример 1

```text
<strong>Вход:</strong> bookings = [[1,2,10],[2,3,20],[2,5,25]], n = 5
<strong>Выход:</strong> [10,55,45,25,25]
<strong>Пояснение:</strong>
Номера рейсов:    1   2   3   4   5
Бронирование 1:  10  10
Бронирование 2:      20  20
Бронирование 3:      25  25  25  25
Всего мест:      10  55  45  25  25
Поэтому answer = [10,55,45,25,25]
```

### Пример 2

```text
<strong>Вход:</strong> bookings = [[1,2,10],[2,2,15]], n = 2
<strong>Выход:</strong> [10,25]
<strong>Пояснение:</strong>
Номера рейсов:    1   2
Бронирование 1:  10  10
Бронирование 2:      15
Всего мест:      10  25
Поэтому answer = [10,25]
```

### Ограничения

- <code>1 ≤ n ≤ 2 · 10<sup>4</sup></code>
- <code>1 ≤ bookings.length ≤ 2 · 10<sup>4</sup></code>
- `bookings[i].length == 3`
- <code>1 ≤ first<sub>i</sub> ≤ last<sub>i</sub> ≤ n</code>
- <code>1 ≤ seats<sub>i</sub> ≤ 10<sup>4</sup></code>
