### Моделируем по дням и сводим к сумме на отрезке

Проверим руками на маленьком входе `n = 6, delay = 2, forget = 4`. Пусть \(\text{dp}[d]\) - число людей, которые **впервые узнали** секрет в день \(d\) (\(\text{dp}[1] = 1\)). Узнавший в день \(j\) рассказывает секрет в дни \(j + \text{delay}, \dots, j + \text{forget} - 1\), а в день \(j + \text{forget}\) забывает его и больше не делится. Значит, в день \(d\) рассказывают все, кто узнал секрет на отрезке дней `[d - forget + 1 .. d - delay]`:

\[\text{dp}[d] = \sum_{j = \max(1,\, d - \text{forget} + 1)}^{d - \text{delay}} \text{dp}[j] \pmod{10^9 + 7}.\]

Прямое суммирование внутри цикла по \(d\) даёт O(n²) (до \(10^6\) сложений при \(n = 1000\)). Но отрезок рассказчиков каждый день сдвигается на \(1\) вправо.

### Поддерживаем сумму активных рассказчиков за O(1)

Держим переменную `share` - сумму \(\text{dp}[j]\) на текущем окне `[day - forget + 1 .. day - delay]`. При переходе на новый день `day`:

- если `day - delay >= 1`, в окно входят люди дня `day - delay`: `share = (share + dp[day - delay]) % MOD`;
- если `day - forget >= 1`, из окна выходят забывшие люди дня `day - forget`: `share = (share - dp[day - forget]) % MOD`;
- новые узнавшие в день `day` равны `dp[day] = share`.

В конце дня \(n\) секрет помнят все, кто узнал его в дни от \(n - \text{forget} + 1\) до \(n\) включительно.

::figure{id="ed-secret-dp"}

```python no-run
class Solution:
    def peopleAwareOfSecret(self, n: int, delay: int, forget: int) -> int:
        mod = 10**9 + 7
        dp = [0] * (n + 1)
        dp[1] = 1
        share = 0
        for day in range(2, n + 1):
            if day - delay >= 1:
                share = (share + dp[day - delay]) % mod
            if day - forget >= 1:
                share = (share - dp[day - forget]) % mod
            dp[day] = share
        return sum(dp[n - forget + 1 :]) % mod
```

**Время:** O(n) за один проход по \(n\) дням. **Дополнительная память:** O(n) для таблицы `dp`.
