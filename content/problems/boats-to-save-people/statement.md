Дан Array `people`, где `people[i]` это вес `i`-го человека. Лодок **сколько угодно**, и каждая лодка выдерживает вес не больше `limit`. В одной лодке может быть не больше двух человек сразу, если их общий вес не больше `limit`.

Верните *наименьшее количество лодок, чтобы перевезти всех людей*.

Метод класса `Solution`: `def numRescueBoats(self, people: list[int], limit: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> people = [1,2], limit = 3
<strong>Выход:</strong> 1
<strong>Пояснение:</strong> 1 лодка: (1, 2)
```

### Пример 2

```text
<strong>Вход:</strong> people = [3,2,2,1], limit = 3
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> 3 лодки: (1, 2), (2) и (3)
```

### Пример 3

```text
<strong>Вход:</strong> people = [3,5,3,4], limit = 5
<strong>Выход:</strong> 4
<strong>Пояснение:</strong> 4 лодки: (3), (3), (4), (5)
```

### Ограничения

- <code>1 ≤ people.length ≤ 5 · 10<sup>4</sup></code>
- <code>1 ≤ people[i] ≤ limit ≤ 3 · 10<sup>4</sup></code>
