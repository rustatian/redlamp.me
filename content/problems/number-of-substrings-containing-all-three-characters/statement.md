Дана строка `s`, в которой есть только символы *a*, *b* и *c*.

Верните число подстрок, в которых **хотя бы** по одному разу есть каждый из символов *a*, *b* и *c*.

Метод класса `Solution`: `def numberOfSubstrings(self, s: str) -> int`.

### Пример 1

```text
<strong>Вход:</strong> s = "abcabc"
<strong>Выход:</strong> 10
<strong>Пояснение:</strong> Хотя бы по одному разу символы a, b и c есть в подстроках "abc", "abca", "abcab", "abcabc", "bca", "bcab", "bcabc", "cab", "cabc" и "abc" (<strong>ещё раз</strong>).
```

### Пример 2

```text
<strong>Вход:</strong> s = "aaacb"
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Хотя бы по одному разу символы a, b и c есть в подстроках "aaacb", "aacb" и "acb".
```

### Пример 3

```text
<strong>Вход:</strong> s = "abc"
<strong>Выход:</strong> 1
```

### Ограничения

- <code>3 ≤ s.length ≤ 5 · 10<sup>4</sup></code>
- `s` состоит только из символов `'a'`, `'b'` и `'c'`
