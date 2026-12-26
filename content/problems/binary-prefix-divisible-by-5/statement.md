Дан Array `nums` из нулей и единиц. Номера элементов в нём **начинаются с 0**.

Обозначим через <code>x<sub>i</sub></code> число, двоичная запись которого - Subarray `nums[0..i]` (старший бит слева, младший справа).

- Например, если `nums = [1,0,1]`, то <code>x<sub>0</sub> = 1</code>, <code>x<sub>1</sub> = 2</code> и <code>x<sub>2</sub> = 5</code>.

Верните Array значений bool `answer`, где `answer[i]` равно `True`, если <code>x<sub>i</sub></code> делится на `5`.

Метод класса `Solution`: `def prefixesDivBy5(self, nums: list[int]) -> list[bool]`.

### Пример 1

```text
<strong>Вход:</strong> nums = [0,1,1]
<strong>Выход:</strong> [True,False,False]
<strong>Пояснение:</strong> двоичные записи входных чисел 0, 01 и 011, в десятичной записи это 0, 1 и 3.
Только первое число делится на 5, поэтому только answer[0] равно True.
```

### Пример 2

```text
<strong>Вход:</strong> nums = [1,1,1]
<strong>Выход:</strong> [False,False,False]
```

### Ограничения

- <code>1 ≤ nums.length ≤ 10<sup>5</sup></code>
- `nums[i]` равно `0` или `1`
