Дан Array `nums` из нулей и единиц. Верните *наибольшую длину Subarray, в котором поровну* `0` *и* `1`.

Метод класса `Solution`: `def findMaxLength(self, nums: list[int]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> nums = [0,1]
<strong>Выход:</strong> 2
<strong>Пояснение:</strong> [0, 1] это самый длинный Subarray, в котором поровну 0 и 1.
```

### Пример 2

```text
<strong>Вход:</strong> nums = [0,1,0]
<strong>Выход:</strong> 2
<strong>Пояснение:</strong> [0, 1] (или [1, 0]) это самый длинный Subarray, в котором поровну 0 и 1.
```

### Пример 3

```text
<strong>Вход:</strong> nums = [0,1,1,1,1,1,0,0,0]
<strong>Выход:</strong> 6
<strong>Пояснение:</strong> [1,1,1,0,0,0] это самый длинный Subarray, в котором поровну 0 и 1.
```

### Ограничения

- <code>1 ≤ nums.length ≤ 10<sup>5</sup></code>
- `nums[i]` равно `0` или `1`.
