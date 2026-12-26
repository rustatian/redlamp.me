Palindrome читается одинаково слева направо и справа налево после двух действий: все заглавные буквы заменили на строчные и удалили все символы, кроме букв и цифр.

Дана String `s`. Верните `True`, если это **Palindrome**, иначе верните `False`.

Метод класса `Solution`: `def isPalindrome(self, s: str) -> bool`.

### Пример 1

```text
<strong>Вход:</strong> s = "A man, a plan, a canal: Panama"
<strong>Выход:</strong> True
<strong>Пояснение:</strong> "amanaplanacanalpanama" читается одинаково в обоих направлениях.
```

### Пример 2

```text
<strong>Вход:</strong> s = "race a car"
<strong>Выход:</strong> False
<strong>Пояснение:</strong> "raceacar" читается по-разному в двух направлениях.
```

### Пример 3

```text
<strong>Вход:</strong> s = " "
<strong>Выход:</strong> True
<strong>Пояснение:</strong> После удаления всех символов, кроме букв и цифр, s становится пустой String "".
Пустая String читается одинаково в обоих направлениях, поэтому это Palindrome.
```

### Ограничения

- <code>1 ≤ s.length ≤ 2 · 10<sup>5</sup></code>
- `s` состоит только из печатаемых символов ASCII
