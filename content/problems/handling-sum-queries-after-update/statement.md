Даны два Array целых чисел `nums1` (из нулей и единиц) и `nums2` одинаковой длины `n`, а также список запросов `queries` трёх типов:

- `[1, l, r]` - инвертировать все биты `nums1[i]` (`0 ↔ 1`) на отрезке `l ≤ i ≤ r`;
- `[2, p, 0]` - для всех `0 ≤ i < n` прибавить `nums1[i] · p` к `nums2[i]`;
- `[3, 0, 0]` - записать в ответ текущую сумму всех элементов `nums2`.

Верните список ответов на все запросы третьего типа.

Метод класса `Solution`: `def handleQuery(self, nums1: list[int], nums2: list[int], queries: list[list[int]]) -> list[int]`.

### Пример 1

```text
<strong>Вход:</strong> nums1 = [1,0,1], nums2 = [0,0,0], queries = [[1,1,1],[2,1,0],[3,0,0]]
<strong>Выход:</strong> [3]
```

После инверсии индекса 1 список nums1 = [1, 1, 1], тип 2 прибавляет 3 · 1 = 3 к сумме nums2.

### Пример 2

```text
<strong>Вход:</strong> nums1 = [1], nums2 = [5], queries = [[2,0,0],[3,0,0]]
<strong>Выход:</strong> [5]
```

### Ограничения

- <code>1 ≤ nums1.length == nums2.length ≤ 10<sup>5</sup></code>.
- <code>1 ≤ queries.length ≤ 10<sup>5</sup></code>, `queries[i].length == 3`.
- `0 ≤ nums1[i] ≤ 1`, <code>0 ≤ nums2[i] ≤ 10<sup>9</sup></code>, <code>0 ≤ p ≤ 10<sup>6</sup></code>.
