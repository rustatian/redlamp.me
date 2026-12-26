Вася решил написать анонимное письмо: он вырезает буквы из заголовка газеты. Он знает заголовок <code>s<sub>1</sub></code> и текст <code>s<sub>2</sub></code>, который хочет отправить. Вася может использовать каждую букву заголовка не больше одного раза. Вася не вырезает пробелы из заголовка: он просто оставляет пустое место, чтобы обозначить их. Помогите ему: узнайте, сможет ли он составить нужный текст.

### Входные данные

В первой строке записан заголовок газеты <code>s<sub>1</sub></code>. Во второй строке записан текст письма <code>s<sub>2</sub></code>. <code>s<sub>1</sub></code> и <code>s<sub>2</sub></code> это непустые String из пробелов, заглавных и строчных латинских букв. Их длины не больше `200` символов. Заглавные и строчные буквы различаются. Вася не вырезает пробелы из заголовка.

### Выходные данные

Выведите `YES`, если Вася может написать данное анонимное письмо, иначе выведите `NO`.

### Пример 1

**Входные данные:**

```text
Instead of dogging Your footsteps it disappears but you dont notice anything
where is your dog
```

**Выходные данные:**

```text
NO
```

### Пример 2

**Входные данные:**

```text
Instead of dogging Your footsteps it disappears but you dont notice anything
Your dog is upstears
```

**Выходные данные:**

```text
YES
```

### Пример 3

**Входные данные:**

```text
Instead of dogging your footsteps it disappears but you dont notice anything
Your dog is upstears
```

**Выходные данные:**

```text
NO
```

### Пример 4

**Входные данные:**

```text
abcdefg hijk
k j i h g f e d c b a
```

**Выходные данные:**

```text
YES
```

### Ограничения

- <code>s<sub>1</sub></code> и <code>s<sub>2</sub></code> не пустые, их длины не больше `200` символов
- <code>s<sub>1</sub></code> и <code>s<sub>2</sub></code> состоят из пробелов, заглавных и строчных латинских букв
