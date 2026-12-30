### Разбор примера 1

Для `a = [4, 2, 5, 3, 6, 1]`:

- `left = [-1, -1, 1, 1, 3, -1]`
- `right = [1, 5, 3, 5, 5, 6]`
- `span[i] = right[i] - left[i] - 1`: `[1, 5, 1, 3, 1, 6]`.

::figure{id="ed-topka-mono-stack"}

### Решение. Два прохода монотонным Stack

1. В `left_smaller` идём `0..n-1` и поддерживаем строго возрастающие по значению индексы, снимая элементы с `a[st[-1]] >= a[i]`.
2. В `right_smaller` идём `n-1..0` с тем же правилом и значением по умолчанию `n`.
3. Возвращаем `[right[i] - left[i] - 1 for i in range(n)]`.

```python no-run
def left_smaller(a: list[int]) -> list[int]:
    n = len(a)
    left = [-1] * n
    st: list[int] = []
    for i in range(n):
        while st and a[st[-1]] >= a[i]:
            st.pop()
        left[i] = st[-1] if st else -1
        st.append(i)
    return left


def right_smaller(a: list[int]) -> list[int]:
    n = len(a)
    right = [n] * n
    st: list[int] = []
    for i in range(n - 1, -1, -1):
        while st and a[st[-1]] >= a[i]:
            st.pop()
        right[i] = st[-1] if st else n
        st.append(i)
    return right


class Solution:
    def nearestSmallerSpans(self, a: list[int]) -> list[int]:
        left = left_smaller(a)
        right = right_smaller(a)
        return [right[i] - left[i] - 1 for i in range(len(a))]
```

**Время:** O(n). **Дополнительная память:** O(n) на `left`, `right` и `Stack`.

### Типичные ошибки

- **Снимать по строгому `>` вместо `>=`.** Тогда равный элемент остановит расширение и `span` станет меньше максимального.
- **Сравнивать индексы вместо значений `a[st[-1]]`.** В `Stack` лежат индексы, а сравнивать нужно `a[st[-1]]` и `a[i]`.
- **Забыть `- 1` в `right[i] - left[i] - 1`.** Оба края `left[i]` и `right[i]` строго меньше `a[i]` и не входят в отрезок.
