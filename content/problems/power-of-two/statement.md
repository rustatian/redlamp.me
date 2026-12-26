Дано целое число `n`. Верните `True`, если существует целое число `x`, для которого <code>n = 2<sup>x</sup></code>. Иначе верните `False`.

Метод класса `Solution`: `def isPowerOfTwo(self, n: int) -> bool`.

### Пример 1

```text
<strong>Вход:</strong> n = 1
<strong>Выход:</strong> True
```

2<sup>0</sup> = 1.

### Пример 2

```text
<strong>Вход:</strong> n = 16
<strong>Выход:</strong> True
```

2<sup>4</sup> = 16.

### Пример 3

```text
<strong>Вход:</strong> n = 3
<strong>Выход:</strong> False
```

### Ограничения

<code>−2<sup>31</sup> ≤ n ≤ 2<sup>31</sup> − 1</code>.

**Дополнительно:** решите задачу без циклов и Recursion.
