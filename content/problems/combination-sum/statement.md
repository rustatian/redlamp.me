Дан Array **разных** положительных целых чисел `candidates` и целое число `target`. Верните Array всех **различных Combinations** чисел из `candidates`, сумма которых равна `target`. Порядок Combinations в ответе **любой**.

**Одно и то же** число из `candidates` можно брать **сколько угодно раз**. Два результата различны, если хотя бы одно число встречается в них разное количество раз.

Тесты составлены так, что для каждого входа различных Combinations с суммой `target` меньше `150`.

Метод класса `Solution`: `def combinationSum(self, candidates: list[int], target: int) -> list[list[int]]`.

### Пример 1

```text
<strong>Вход:</strong> candidates = [2,3,6,7], target = 7
<strong>Выход:</strong> [[2,2,3],[7]]
<strong>Пояснение:</strong> 
Числа 2 и 3 есть в candidates, и 2 + 2 + 3 = 7. Число 2 можно брать несколько раз.
Число 7 есть в candidates, и 7 = 7.
Других Combinations нет.
```

### Пример 2

```text
<strong>Вход:</strong> candidates = [2,3,5], target = 8
<strong>Выход:</strong> [[2,2,2,2],[2,3,3],[3,5]]
```

### Пример 3

```text
<strong>Вход:</strong> candidates = [2], target = 1
<strong>Выход:</strong> []
```

### Ограничения

- `1 ≤ candidates.length ≤ 30`
- `2 ≤ candidates[i] ≤ 40`
- все элементы `candidates` разные
- `1 ≤ target ≤ 40`
