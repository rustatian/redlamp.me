Дан Array номиналов монет `coins` и целое число `amount` - нужная сумма. Монет каждого номинала бесконечно много.

Верните наименьшее число монет, которым можно набрать ровно `amount`. Если набрать эту сумму нельзя, верните `-1`.

Метод класса `Solution`: `def coinChange(self, coins: list[int], amount: int) -> int`.

### Пример 1

```text
Вход: coins = [1,2,5], amount = 11
Выход: 3
```

11 = 5 + 5 + 1.

### Пример 2

```text
Вход: coins = [2], amount = 3
Выход: -1
```

### Пример 3

```text
Вход: coins = [1], amount = 0
Выход: 0
```

### Ограничения

- `1 ≤ coins.length ≤ 12`.
- <code>1 ≤ coins[i] ≤ 2<sup>31</sup> − 1</code>.
- <code>0 ≤ amount ≤ 10<sup>4</sup></code>.
