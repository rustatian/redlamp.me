Дан Array целых чисел `arr` чётной длины `n` и целое число `k`.

Нужно разбить Array ровно на `n / 2` пар так, чтобы сумма каждой пары делилась на `k`.

Верните `True`, если это можно сделать, иначе верните `False`.

Метод класса `Solution`: `def canArrange(self, arr: list[int], k: int) -> bool`.

### Пример 1

```text
<strong>Вход:</strong> arr = [1,2,3,4,5,10,6,7,8,9], k = 5
<strong>Выход:</strong> True
<strong>Пояснение:</strong> пары (1,9), (2,8), (3,7), (4,6) и (5,10).
```

### Пример 2

```text
<strong>Вход:</strong> arr = [1,2,3,4,5,6], k = 7
<strong>Выход:</strong> True
<strong>Пояснение:</strong> пары (1,6), (2,5) и (3,4).
```

### Пример 3

```text
<strong>Вход:</strong> arr = [1,2,3,4,5,6], k = 10
<strong>Выход:</strong> False
<strong>Пояснение:</strong> проверка всех возможных пар показывает, что arr нельзя разбить на 3 пары с суммой, кратной 10.
```

### Ограничения

- `arr.length == n`
- <code>1 ≤ n ≤ 10<sup>5</sup></code>
- `n` чётное
- <code>-10<sup>9</sup> ≤ arr[i] ≤ 10<sup>9</sup></code>
- <code>1 ≤ k ≤ 10<sup>5</sup></code>
