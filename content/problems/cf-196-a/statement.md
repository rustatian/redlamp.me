Дана String `s`, которая состоит только из строчных английских букв. Найдите её лексикографически максимальную подпоследовательность.

Назовём непустую String <code>s[p<sub>1</sub>p<sub>2</sub>... p<sub>k</sub>] = s<sub>p<sub>1</sub></sub>s<sub>p<sub>2</sub></sub>... s<sub>p<sub>k</sub></sub></code> (<code>1 ≤ p<sub>1</sub> &lt; p<sub>2</sub> &lt; ... &lt; p<sub>k</sub> ≤ |s|</code>) подпоследовательностью String <code>s = s<sub>1</sub>s<sub>2</sub>... s<sub>|s|</sub></code>.

String <code>x = x<sub>1</sub>x<sub>2</sub>... x<sub>|x|</sub></code> лексикографически больше String <code>y = y<sub>1</sub>y<sub>2</sub>... y<sub>|y|</sub></code>, если либо `|x| > |y|` и <code>x<sub>1</sub> = y<sub>1</sub>, x<sub>2</sub> = y<sub>2</sub>, ..., x<sub>|y|</sub> = y<sub>|y|</sub></code>, либо существует такое число `r` (`r < |x|`, `r < |y|`), что <code>x<sub>1</sub> = y<sub>1</sub>, x<sub>2</sub> = y<sub>2</sub>, ..., x<sub>r</sub> = y<sub>r</sub></code> и <code>x<sub>r + 1</sub> &gt; y<sub>r + 1</sub></code>. Символы сравниваются по их кодам ASCII.

### Входные данные

В единственной строке записана непустая String `s`, которая состоит только из строчных английских букв. Длина String не больше <code>10<sup>5</sup></code>.

### Выходные данные

Выведите лексикографически максимальную подпоследовательность String `s`.

### Пример 1

**Входные данные:**

```text
ababba
```

**Выходные данные:**

```text
bbba
```

### Пример 2

**Входные данные:**

```text
abbcbccacbbcbaaba
```

**Выходные данные:**

```text
cccccbba
```

### Примечание

Посмотрим на примеры и на искомые подпоследовательности (их буквы выделены: они заглавные и жирные).

Первый пример: <code>a<strong>B</strong>a<strong>BBA</strong></code>

Второй пример: <code>abb<strong>C</strong>b<strong>CC</strong>a<strong>C</strong>bb<strong>CB</strong>aa<strong>BA</strong></code>

### Ограничения

- String `s` непустая и состоит только из строчных английских букв
- <code>|s| ≤ 10<sup>5</sup></code>
