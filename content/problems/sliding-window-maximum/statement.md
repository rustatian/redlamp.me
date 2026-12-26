Дан Array целых чисел `nums`. Sliding Window размера `k` движется от левого края Array к правому. Видны только `k` чисел в окне. Каждый раз окно сдвигается вправо на одну позицию.

Верните *максимум каждого окна*.

Метод класса `Solution`: `def maxSlidingWindow(self, nums: list[int], k: int) -> list[int]`.

### Пример 1

```text
<strong>Вход:</strong> nums = [1,3,-1,-3,5,3,6,7], k = 3
<strong>Выход:</strong> [3,3,5,5,6,7]
<strong>Пояснение:</strong> окна [1,3,-1], [3,-1,-3], [-1,-3,5], [-3,5,3], [5,3,6], [3,6,7] дают максимумы 3, 3, 5, 5, 6, 7.
```

### Пример 2

```text
<strong>Вход:</strong> nums = [1], k = 1
<strong>Выход:</strong> [1]
```

### Ограничения

- <code>1 ≤ nums.length ≤ 10<sup>5</sup></code>
- <code>-10<sup>4</sup> ≤ nums[i] ≤ 10<sup>4</sup></code>
- `1 ≤ k ≤ nums.length`
