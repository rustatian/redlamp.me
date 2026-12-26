Дан Array различных номиналов монет `coins` и целое число `amount`. Монет каждого номинала бесконечно много.

Верните количество различных **неупорядоченных** Combinations монет, сумма которых равна `amount`. Гарантируется, что ответ помещается в 32-битное знаковое целое.

Метод класса `Solution`: `def change(self, amount: int, coins: list[int]) -> int`.

### Пример 1

```text
<strong>Вход:</strong> amount = 5, coins = [1,2,5]
<strong>Выход:</strong> 4
```

Четыре набора: `5`, `2+2+1`, `2+1+1+1` и `1+1+1+1+1`.

### Пример 2

```text
<strong>Вход:</strong> amount = 3, coins = [2]
<strong>Выход:</strong> 0
```

### Пример 3

```text
<strong>Вход:</strong> amount = 10, coins = [10]
<strong>Выход:</strong> 1
```

### Ограничения

- `1 ≤ coins.length ≤ 300`.
- `1 ≤ coins[i] ≤ 5000`, все номиналы различны.
- `0 ≤ amount ≤ 5000`.
