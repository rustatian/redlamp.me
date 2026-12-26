Нужно погрузить коробки в грузовик. Дан список типов `boxTypes`, где `boxTypes[i] = [numberOfBoxes, numberOfUnitsPerBox]`: сначала число доступных коробок этого типа, затем число предметов в каждой такой коробке.

Также дано число `truckSize` - наибольшее количество коробок, которое помещается в грузовик. Все коробки занимают по одному месту. Верните наибольшее суммарное число предметов, которое можно увезти.

Метод класса `Solution`: `def maximumUnits(self, boxTypes: list[list[int]], truckSize: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> boxTypes = [[1,3],[2,2],[3,1]], truckSize = 4
<strong>Выход:</strong> 8
```

Берём 1 коробку по 3 предмета, 2 коробки по 2 предмета и 1 коробку по 1 предмету: 1 · 3 + 2 · 2 + 1 · 1 = 8.

### Пример 2

```text
<strong>Вход:</strong> boxTypes = [[5,10],[2,5],[4,7],[3,9]], truckSize = 10
<strong>Выход:</strong> 91
```

Берём 5 коробок по 10, 3 по 9 и 2 по 7: 50 + 27 + 14 = 91.

### Ограничения

- `1 ≤ boxTypes.length ≤ 1000`.
- `1 ≤ numberOfBoxes, numberOfUnitsPerBox ≤ 1000`.
- <code>1 ≤ truckSize ≤ 10<sup>6</sup></code>.
