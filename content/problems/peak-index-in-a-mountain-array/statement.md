Дан Array целых чисел `arr` длины `n`, который является **горой**: значения растут до **вершины**, а потом убывают. Точнее, `arr[0] < arr[1] < ... < arr[p] > arr[p + 1] > ... > arr[n − 1]` для некоторого индекса `p`, `0 < p < n − 1`.

Верните индекс вершины.

Нужен алгоритм со временем `O(log(n))`.

Метод класса `Solution`: `def peakIndexInMountainArray(self, arr: list[int]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> arr = [0,1,0]
<strong>Выход:</strong> 1
```

### Пример 2

```text
<strong>Вход:</strong> arr = [0,2,1,0]
<strong>Выход:</strong> 1
```

### Пример 3

```text
<strong>Вход:</strong> arr = [0,10,5,2]
<strong>Выход:</strong> 1
```

### Ограничения

- <code>3 ≤ arr.length ≤ 10<sup>5</sup></code>
- <code>0 ≤ arr[i] ≤ 10<sup>6</sup></code>
- `arr` **гарантированно** является горой
