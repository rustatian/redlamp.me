Даны два Array целых чисел `nums1` и `nums2`. Верните *Array их пересечения*. Каждый элемент в ответе должен быть **уникальным**. Порядок в ответе **любой**.

Пересечение двух Array содержит все значения, которые есть в обоих.

Метод класса `Solution`: `def intersection(self, nums1: list[int], nums2: list[int]) -> list[int]`.

### Пример 1

```text
<strong>Вход:</strong> nums1 = [1,2,2,1], nums2 = [2,2]
<strong>Выход:</strong> [2]
```

### Пример 2

```text
<strong>Вход:</strong> nums1 = [4,9,5], nums2 = [9,4,9,8,4]
<strong>Выход:</strong> [9,4]
<strong>Пояснение:</strong> Ответ [4,9] тоже правильный.
```

### Ограничения

- `1 ≤ nums1.length, nums2.length ≤ 1000`
- `0 ≤ nums1[i], nums2[i] ≤ 1000`
