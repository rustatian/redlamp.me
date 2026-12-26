Дан Array номиналов монет `coins` и целое число `amount` - нужная сумма. Монет каждого номинала бесконечно много.

Верните наименьшее число монет, которым можно набрать ровно `amount`. Если набрать эту сумму нельзя, верните `-1`.

Метод класса `Solution`: `def coinChange(self, coins: list[int], amount: int) -> int`.

### Пример 1

```text
<strong>Вход:</strong> coins = [1,2,5], amount = 11
<strong>Выход:</strong> 3
```

11 = 5 + 5 + 1.

### Пример 2

```text
<strong>Вход:</strong> coins = [2], amount = 3
<strong>Выход:</strong> -1
```

### Пример 3

```text
<strong>Вход:</strong> coins = [1], amount = 0
<strong>Выход:</strong> 0
```

### Ограничения

- `1 ≤ coins.length ≤ 12`.
- <code>1 ≤ coins[i] ≤ 2<sup>31</sup> − 1</code>.
- <code>0 ≤ amount ≤ 10<sup>4</sup></code>.
