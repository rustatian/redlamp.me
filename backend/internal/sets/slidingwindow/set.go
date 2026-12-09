// Package slidingwindow is the learning set "Sliding Window".
package slidingwindow

import (
	_ "embed"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

//go:embed chapter1.html
var lesson1 string

//go:embed chapter2.html
var lesson2 string

//go:embed chapter3.html
var lesson3 string

func number(value int64) *int64 { return &value }

func text(value string) *string { return &value }

// Set is the content of the learning set.
var Set = sets.LearningSet{
	Slug:    "sliding-window",
	Title:   "Sliding Window",
	Group:   "Окна и очереди",
	Summary: "Sliding Window проходит по Array один раз: правая граница добавляет элементы, левая убирает их. Вы разбираете окна постоянной и переменной длины, обновляете сумму, счётчики и Hash Table и считаете хорошие окна без перебора. Для каждого решения считаете время и дополнительную память.",
	Topics:  []string{"Sliding Window", "Hash Table", "Counting"},
	Chapters: []sets.Chapter{
		{
			Title:         "Sliding Window фиксированной длины",
			Summary:       "Окно длины k сдвигается на один шаг: один элемент входит, один выходит. Сумму, счётчики, set и Hash Table окна вы обновляете за O(1), а не считаете заново за O(k). Отдельно считаете копии срезов и размер ответа.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "two-pointers", Chapter: 4}, {Set: "prefix-sums", Chapter: 1}},
			Lesson:        lesson1,
			Tasks: []sets.Task{
				{
					URL:        "https://codeforces.com/problemset/problem/1690/D",
					Title:      "Black and White Stripe",
					Difficulty: "easy",
					Topics:     []string{"String", "Sliding Window"},
					Note:       "Codeforces, рейтинг 1000. Sliding Window длины k хранит число белых клеток окна. n - длина полосы одного набора. Время: O(n) на набор, O(Σn) на весь вход: k чтений для первого окна и по 2 на каждый сдвиг. Память: O(1) дополнительно без среза; срез s[:k] добавит O(k). Для BBWBW и k = 3 окна содержат 1, 1 и 2 белые клетки, ответ 1. Brute Force считает каждое окно заново за O(nk).",
					Statement: `<p>Дана полоска клетчатой бумаги длины <code>n</code>. Каждая клетка белая или чёрная.</p><p>Какое наименьшее число клеток нужно перекрасить из белого цвета в чёрный, чтобы на полоске был отрезок из <code>k</code> чёрных клеток подряд?</p><p>Если во входных данных отрезок из <code>k</code> чёрных клеток подряд уже есть, выведите 0.</p><h3>Входные данные</h3><p>В первой строке записано целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>): количество наборов входных данных.</p><p>Дальше идут <code>t</code> наборов. В первой строке набора записаны два целых числа <code>n</code> и <code>k</code> (<code>1 ≤ k ≤ n ≤ 2 · 10<sup>5</sup></code>). Во второй строке записаны буквы 'W' (белая клетка) и 'B' (чёрная клетка). Длина этой строки равна <code>n</code>.</p><p>Гарантируется, что сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого из <code>t</code> наборов выведите одно целое число: наименьшее число клеток, которые нужно перекрасить из белого цвета в чёрный, чтобы на полоске был отрезок из <code>k</code> чёрных клеток подряд.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>4
5 3
BBWBW
5 5
BBWBW
5 1
BBWBW
1 1
W</pre><p><strong>Выходные данные:</strong></p><pre>1
2
0
1</pre><h3>Примечание</h3><p>В первом наборе <code>s = "BBWBW"</code> и <code>k = 3</code>. Достаточно перекрасить <code>s<sub>3</sub></code> и получить <code>s = "BBBBW"</code>. В ней есть отрезок длины <code>k = 3</code> из букв 'B'.</p><p>Во втором наборе <code>s = "BBWBW"</code> и <code>k = 5</code>. Достаточно перекрасить <code>s<sub>3</sub></code> и <code>s<sub>5</sub></code> и получить <code>s = "BBBBB"</code>. В ней есть отрезок длины <code>k = 5</code> из букв 'B'.</p><p>В третьем наборе <code>s = "BBWBW"</code> и <code>k = 1</code>. В <code>s</code> уже есть отрезок длины <code>k = 1</code> из букв 'B'.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>1 ≤ k ≤ n ≤ 2 · 10<sup>5</sup></code></li><li>строка набора состоит из <code>n</code> букв 'W' и 'B'</li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "4\n5 3\nBBWBW\n5 5\nBBWBW\n5 1\nBBWBW\n1 1\nW\n", Expected: text("1\n2\n0\n1\n")},
						{Input: "1\n1 1\nB\n", Expected: text("0\n")},
						{Input: "1\n5 5\nWWWWW\n", Expected: text("5\n")},
						{Input: "1\n6 2\nWWWWBB\n", Expected: text("0\n")},
						{Input: "2\n7 3\nBWBWBWB\n7 4\nWBBWBBW\n", Expected: text("1\n1\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/contains-duplicate-ii/",
					Number:     number(219),
					Title:      "Contains Duplicate II",
					Difficulty: "easy",
					Topics:     []string{"Array", "Hash Table", "Sliding Window"},
					Note:       "set хранит последние k чисел. n = len(nums). Время: ожидаемое O(n) для Hash Table (при коллизиях до O(n²)): n проверок, n добавлений, не больше n удалений. Память: O(min(n, k + 1)) дополнительно, ответ O(1). Для [1, 2, 3, 1, 2, 3] и k = 2 равные числа стоят на расстоянии 3, ответ False. Brute Force сравнивает пары на расстоянии до k: O(nk).",
					Statement: `<p>Дан Array целых чисел <code>nums</code> и целое число <code>k</code>. Верните <code>True</code>, если в Array есть два <strong>разных индекса</strong> <code>i</code> и <code>j</code>, для которых <code>nums[i] == nums[j]</code> и <code>abs(i - j) ≤ k</code>. Иначе верните <code>False</code>.</p><p>Метод класса <code>Solution</code>: <code>def containsNearbyDuplicate(self, nums: list[int], k: int) -&gt; bool</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,3,1], k = 3
<strong>Выход:</strong> True</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,0,1,1], k = 1
<strong>Выход:</strong> True</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [1,2,3,1,2,3], k = 2
<strong>Выход:</strong> False</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>−10<sup>9</sup> ≤ nums[i] ≤ 10<sup>9</sup></code></li><li><code>0 ≤ k ≤ 10<sup>5</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "containsNearbyDuplicate"}, Cases: []sets.TestCase{
						{Input: "[[1,2,3,1],3]", Expected: text("True")},
						{Input: "[[1,0,1,1],1]", Expected: text("True")},
						{Input: "[[1,2,3,1,2,3],2]", Expected: text("False")},
						{Input: "[[1,1],0]", Expected: text("False")},
						{Input: "[[1,2,1],1]", Expected: text("False")},
						{Input: "[[-1000000000,7,-1000000000],2]", Expected: text("True")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/find-all-anagrams-in-a-string/",
					Number:     number(438),
					Title:      "Find All Anagrams in a String",
					Difficulty: "medium",
					Topics:     []string{"Hash Table", "String", "Sliding Window"},
					Note:       "Два list по 26 счётчиков: для p и для окна длины m = len(p). n = len(s). Время: O(m + 26n): при сдвиге два обновления счётчиков, затем сравнение 26 чисел. Память: O(1) дополнительно для алфавита из 26 букв, ответ до n − m + 1 номеров. Для cbaebabacd и abc подходят окна 0 и 6. Sorting каждого окна даёт O(n · m log m).",
					Statement: `<p>Даны две String <code>s</code> и <code>p</code>. Верните Array всех начальных индексов тех подстрок <code>s</code>, которые являются Anagram строки <code>p</code>. Ответ можно вернуть в <strong>любом порядке</strong>.</p><p>Anagram строки - строка из тех же букв, возможно в другом порядке: каждая буква взята ровно столько раз, сколько в исходной строке.</p><p>Метод класса <code>Solution</code>: <code>def findAnagrams(self, s: str, p: str) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> s = "cbaebabacd", p = "abc"
<strong>Выход:</strong> [0,6]
<strong>Пояснение:</strong>
Подстрока с начальным индексом 0 - "cba", это Anagram строки "abc".
Подстрока с начальным индексом 6 - "bac", это Anagram строки "abc".</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> s = "abab", p = "ab"
<strong>Выход:</strong> [0,1,2]
<strong>Пояснение:</strong>
Подстрока с начальным индексом 0 - "ab", это Anagram строки "ab".
Подстрока с начальным индексом 1 - "ba", это Anagram строки "ab".
Подстрока с начальным индексом 2 - "ab", это Anagram строки "ab".</pre><h3>Ограничения</h3><ul><li><code>1 ≤ s.length, p.length ≤ 3 · 10<sup>4</sup></code></li><li><code>s</code> и <code>p</code> состоят только из строчных английских букв</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "findAnagrams", Order: "any"}, Cases: []sets.TestCase{
						{Input: `["cbaebabacd","abc"]`, Expected: text("[0,6]")},
						{Input: `["abab","ab"]`, Expected: text("[0,1,2]")},
						{Input: `["a","ab"]`, Expected: text("[]")},
						{Input: `["abc","cba"]`, Expected: text("[0]")},
						{Input: `["aaaa","aa"]`, Expected: text("[0,1,2]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/maximum-sum-of-distinct-subarrays-with-length-k/",
					Number:     number(2461),
					Title:      "Maximum Sum of Distinct Subarrays With Length K",
					Difficulty: "medium",
					Topics:     []string{"Array", "Hash Table", "Sliding Window"},
					Note:       "dict счётчиков и сумма окна длины k. n = len(nums). Окно подходит, когда len(cnt) == k. Время: ожидаемое O(n) для Hash Table (при коллизиях до O(n²)). Память: O(k) дополнительно (до k + 1 ключей перед удалением), ответ O(1). Ключ со счётчиком 0 нужно удалить. Для [1, 5, 4, 2, 9, 9, 9] и k = 3 подходят суммы 10, 11 и 15, ответ 15. Новый set для каждого окна даёт O(nk).",
					Statement: `<p>Дан Array целых чисел <code>nums</code> и целое число <code>k</code>. Найдите наибольшую сумму Subarray среди всех Subarray из <code>nums</code>, которые выполняют условия:</p><ul><li>длина Subarray равна <code>k</code>;</li><li>все элементы Subarray <strong>разные</strong>.</li></ul><p>Верните <em>наибольшую сумму среди всех Subarray, которые выполняют условия</em>. Если ни один Subarray не выполняет условия, верните <code>0</code>.</p><p><em>Subarray - непустая последовательность соседних элементов Array.</em></p><p>Метод класса <code>Solution</code>: <code>def maximumSubarraySum(self, nums: list[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,5,4,2,9,9,9], k = 3
<strong>Выход:</strong> 15
<strong>Пояснение:</strong> Subarray длины 3 в nums:
- [1,5,4] выполняет условия, его сумма 10.
- [5,4,2] выполняет условия, его сумма 11.
- [4,2,9] выполняет условия, его сумма 15.
- [2,9,9] не выполняет условия: элемент 9 повторяется.
- [9,9,9] не выполняет условия: элемент 9 повторяется.
Верните 15: это наибольшая сумма среди Subarray, которые выполняют условия.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [4,4,4], k = 3
<strong>Выход:</strong> 0
<strong>Пояснение:</strong> Subarray длины 3 в nums:
- [4,4,4] не выполняет условия: элемент 4 повторяется.
Верните 0: ни один Subarray не выполняет условия.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ k ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>1 ≤ nums[i] ≤ 10<sup>5</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "maximumSubarraySum"}, Cases: []sets.TestCase{
						{Input: "[[1,5,4,2,9,9,9],3]", Expected: text("15")},
						{Input: "[[4,4,4],3]", Expected: text("0")},
						{Input: "[[3,1,2],1]", Expected: text("3")},
						{Input: "[[9,9,1,2],2]", Expected: text("10")},
						{Input: "[[1,2,2,3,4],2]", Expected: text("7")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/961/B",
					Title:      "Lecture Sleep",
					Difficulty: "medium",
					Topics:     []string{"Array", "Sliding Window"},
					Note:       "Codeforces, рейтинг 1200. Основа - теоремы минут с t = 1, Sliding Window длины k ищет наибольший выигрыш минут сна. Время: O(n). Память: O(1) дополнительно, вход O(n). Для примера основа 6, выигрыши окон 5, 5, 10, 9, ответ 16. Brute Force пересчитывает каждое окно: O(nk).",
					Statement: `<p>Вы и ваш друг Миша слушаете лекцию по математическому анализу. Лекция длится <code>n</code> минут. В <code>i</code>-ю минуту лектор рассказывает <code>a<sub>i</sub></code> теорем.</p><p>Мише очень интересен математический анализ, но ему трудно не спать всю лекцию. Дан Array <code>t</code> поведения Миши. Если в <code>i</code>-ю минуту лекции Миша спит, то <code>t<sub>i</sub></code> равно 0, иначе <code>t<sub>i</sub></code> равно 1. Когда Миша не спит, он записывает все теоремы, которые ему рассказывают: <code>a<sub>i</sub></code> теорем в <code>i</code>-ю минуту. Иначе он ничего не записывает.</p><p>Вы знаете секретный способ, который не даёт Мише спать <code>k</code> минут подряд. Но использовать его можно только один раз. Начать можно в начале любой минуты от 1 до <code>n − k + 1</code>. Если начать в минуту <code>i</code>, то Миша не спит в минуты <code>j</code> от <code>i</code> до <code>i + k − 1</code> и записывает все теоремы, которые рассказывает лектор.</p><p>Найдите наибольшее число теорем, которые Миша сможет записать, если вы один раз используете секретный способ, чтобы его разбудить.</p><h3>Входные данные</h3><p>В первой строке записаны два целых числа <code>n</code> и <code>k</code> (<code>1 ≤ k ≤ n ≤ 10<sup>5</sup></code>): длина лекции в минутах и число минут, которые Миша может не спать благодаря способу.</p><p>Во второй строке записаны <code>n</code> целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> (<code>1 ≤ a<sub>i</sub> ≤ 10<sup>4</sup></code>): число теорем, которые лектор рассказывает в <code>i</code>-ю минуту.</p><p>В третьей строке записаны <code>n</code> целых чисел <code>t<sub>1</sub>, t<sub>2</sub>, ..., t<sub>n</sub></code> (<code>0 ≤ t<sub>i</sub> ≤ 1</code>): поведение Миши в <code>i</code>-ю минуту лекции.</p><h3>Выходные данные</h3><p>Выведите одно целое число: наибольшее число теорем, которые Миша сможет записать, если вы один раз используете секретный способ, чтобы его разбудить.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>6 3
1 3 5 2 5 4
1 1 0 1 0 0</pre><p><strong>Выходные данные:</strong></p><pre>16</pre><h3>Примечание</h3><p>В примере лучше всего использовать секретный способ в начале третьей минуты. Тогда Миша запишет 16 теорем.</p><h3>Ограничения</h3><ul><li><code>1 ≤ k ≤ n ≤ 10<sup>5</sup></code></li><li><code>1 ≤ a<sub>i</sub> ≤ 10<sup>4</sup></code></li><li><code>0 ≤ t<sub>i</sub> ≤ 1</code></li><li>Ограничение по времени: 1 секунда на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "6 3\n1 3 5 2 5 4\n1 1 0 1 0 0\n", Expected: text("16\n")},
						{Input: "1 1\n5\n0\n", Expected: text("5\n")},
						{Input: "3 2\n1 2 3\n1 1 1\n", Expected: text("6\n")},
						{Input: "5 2\n5 1 1 4 4\n1 0 1 0 0\n", Expected: text("14\n")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:       "sw1-out-index",
					Type:     "code",
					Prompt:   "Код считает суммы всех окон длины k ≥ 1 в непустом Array a (len(a) ≥ k). Окно с правым концом r занимает индексы от r − k + 1 до r включительно. Что поставить вместо ___?",
					Language: "python",
					Code: `s = sum(a[:k])
sums = [s]
for r in range(k, len(a)):
    s += a[r] - a[___]
    sums.append(s)`,
					Options: []string{"r - k", "r - k + 1", "r - 1", "r - k - 1"},
					Answer:  0,
					Explain: "1. Новое окно длины k с концом r занимает индексы от r − k + 1 до r включительно. 2. Прошлое окно заканчивалось на r − 1 и занимало индексы от (r − 1) − k + 1 = r − k до r − 1. 3. При сдвиге на 1 вправо общая часть от r − k + 1 до r − 1 остаётся, элемент a[r] входит, а самый левый элемент старого окна a[r − k] выходит. 4. Проверка на a = [2, 1, 5, 4] при k = 3 и r = 3: окно [1, 5, 4] вычитает a[3 - 3] = a[0] = 2 и даёт 8 + 4 − 2 = 10.",
					OptionExplains: []string{
						"",
						"Индекс r − k + 1 это левый край нового окна, он ещё остаётся внутри: для a = [2, 1, 5, 4] и k = 3 на шаге r = 3 вычтется a[1] = 1 вместо a[0] = 2, и сумма станет 11 вместо 10.",
						"Индекс r − 1 это элемент прямо перед правым концом нового окна: для a = [2, 1, 5, 4] и k = 3 на шаге r = 3 вычтется a[2] = 5, и сумма станет 7 вместо 10.",
						"Индекс r − k − 1 уходит левее старого окна: для a = [2, 1, 5, 4] и k = 3 на первом шаге r = 3 выражение r − k − 1 равно −1, и в Python a[-1] ошибочно вычтет последний элемент a[3] = 4.",
					},
				},
				{
					ID:       "sw1-single-loop",
					Type:     "code",
					Prompt:   "Код в одном цикле ищет наибольшую сумму окна длины k (1 ≤ k ≤ len(a)). Какое условие должно стоять вместо ___, чтобы окно набирало первые k элементов и только потом сдвигалось?",
					Language: "python",
					Code: `s = 0
best = None
for r in range(len(a)):
    s += a[r]
    if ___:
        s -= a[r - k]
    if r >= k - 1:
        best = s if best is None else max(best, s)`,
					Options: []string{"r >= k", "r >= k - 1", "r > k", "r > 0"},
					Answer:  0,
					Explain: "1. Первое окно длины k занимает индексы от 0 до k − 1 и полностью собирается при r = k − 1, поэтому на шагах 0..k − 1 удалять элементы ещё рано. 2. Первый выход за пределы первого окна происходит на шаге r = k, где уходит a[0] = a[k - k]. 3. Поэтому удаление s -= a[r - k] должно работать при r ≥ k, а запись ответа в best при r ≥ k − 1. 4. Проверка на a = [5, 1, 2], k = 3: на r = 2 (k − 1) удаление не срабатывает, best = 8.",
					OptionExplains: []string{
						"",
						"При r = k − 1 окно только собрало первые k элементов: если удалить при r ≥ k − 1, выполнится s -= a[-1], и на a = [5, 1, 2], k = 3 из суммы 8 вычтется последний элемент a[2] = 2 (получится 6 вместо 8).",
						"При условии r > k на шаге r = k старый элемент a[0] не удалится, и в окне окажется k + 1 элемент: для a = [1, 2, 3, 4] и k = 2 код вернёт 8 вместо 7.",
						"При условии r > 0 удаление начнётся уже при r = 1: для k = 3 и a = [5, 1, 2] на шагах r = 1 и r = 2 из суммы вычтутся a[-2] и a[-1], и ответ станет 5 вместо 8.",
					},
				},
				{
					ID:      "sw1-update",
					Type:    "short",
					Prompt:  "Дан Array a = [4, 2, 7, 1, 6, 3] и длина окна k = 3. Первое окно [4, 2, 7] уже посчитано (сумма 13). Чему равна сумма окна после двух сдвигов на 1 позицию вправо?",
					Answer:  "14",
					Explain: "1. Исходное окно занимает индексы 0..2 ([4, 2, 7], сумма 13). 2. Первый сдвиг убирает a[0] = 4 и добавляет a[3] = 1: 13 − 4 + 1 = 10 (окно [2, 7, 1] на индексах 1..3). 3. Второй сдвиг убирает a[1] = 2 и добавляет a[4] = 6: 10 − 2 + 6 = 14 (окно [7, 1, 6] на индексах 2..4).",
					CommonMistakes: map[string]string{
						"10": "10 это сумма после одного сдвига (окно [2, 7, 1]) или после трёх сдвигов (окно [1, 6, 3]), но в задаче окно сдвигают два раза вправо.",
						"20": "20 получается, если прибавить оба новых элемента справа (13 + 1 + 6), но забыть вычесть вышедшие слева 4 и 2.",
						"13": "13 это сумма исходного окна [4, 2, 7] до сдвигов.",
						"12": "12 получается, если на втором сдвиге ошибочно снова вычесть 4 вместо 2: 10 − 4 + 6 = 12.",
						"16": "16 получается, если на втором сдвиге прибавить вошедшее число 6 к сумме 10, но забыть вычесть вышедшее число 2.",
					},
					WrongHint: "Сделайте два последовательных шага: вычтите самый левый элемент прежнего окна и прибавьте следующий элемент справа.",
				},
				{
					ID:      "sw1-cost",
					Type:    "choice",
					Prompt:  "Нужно найти суммы всех окон длины k = 30 000 в Array длины n = 100 000. Сколько чтений элементов сделает Sliding Window с обновлением суммы за один проход?",
					Options: []string{"30 000 чтений", "70 000 чтений", "170 000 чтений", "2 100 030 000 чтений"},
					Answer:  2,
					Explain: "1. Для суммы первого окна из k = 30 000 элементов нужно прочитать 30 000 чисел. 2. Всего окон длины k в Array длины n ровно n − k + 1 = 70 001, значит после первого окна остаётся n − k = 70 000 сдвигов. 3. Каждый сдвиг читает ровно 2 элемента (вошедший и вышедший): 70 000 · 2 = 140 000 чтений. 4. Всего 30 000 + 140 000 = 170 000 чтений (общая формула 2n − k).",
					OptionExplains: []string{
						"30 000 это чтения только для самого первого окна, без учёта остальных 70 000 сдвигов.",
						"70 000 это число сдвигов n − k при одном чтении на сдвиг и без первого окна. На деле каждый сдвиг читает два элемента, а первое окно читает k элементов.",
						"",
						"2 100 030 000 (то есть 70 001 · 30 000) чтений делает Brute Force, который складывает каждое из n − k + 1 окон заново.",
					},
				},
				{
					ID:       "sw1-slice-memory",
					Type:     "code",
					Prompt:   `Оба фрагмента считают количество символов "W" в первом окне длины k (1 ≤ k ≤ n) строки s длины n. Чем они отличаются по времени и дополнительной памяти?`,
					Language: "python",
					Code: `# Способ A:
w = s[:k].count("W")

# Способ B:
w = 0
for i in range(k):
    if s[i] == "W":
        w += 1`,
					Options: []string{
						"Оба работают за O(k) времени и занимают O(1) дополнительной памяти",
						"Способ A работает за O(1) времени и O(1) памяти, а способ B за O(k) времени и O(k) памяти",
						"Оба работают за O(k) времени, но способ A копирует срез в O(k) памяти, а способ B обходится O(1) памяти",
						"Способ A читает всю строку за O(n) памяти, а способ B использует O(k) памяти для цикла",
					},
					Answer:  2,
					Explain: `1. В способе A срез s[:k] создаёт в памяти новую строку длины k, а затем count("W") проходит эти k символов: O(k) времени и O(k) дополнительной памяти. 2. В способе B цикл проверяет первые k индексов без создания копии и хранит лишь переменные w и i: O(k) времени и O(1) дополнительной памяти.`,
					OptionExplains: []string{
						"Срез s[:k] в Python не создаёт вид без копирования: он выделяет новую строку из k символов, что занимает O(k) дополнительной памяти.",
						"Способ A тоже тратит O(k) времени на копирование и просмотр k символов, а цикл B ничего не копирует и обходится O(1) памяти.",
						"",
						"Срез s[:k] копирует только первые k символов, а не всю строку длины n; в способе B переменные i и w занимают O(1), а не O(k) памяти.",
					},
				},
				{
					ID:       "sw1-set-trace",
					Type:     "code",
					Prompt:   "Код проверяет, есть ли в nums два разных индекса с равными числами на расстоянии не больше k. Какие числа лежат в множестве window сразу после завершения шага i = 4?",
					Language: "python",
					Code: `nums = [4, 1, 2, 3, 4, 1]
k = 2
window = set()
for i, x in enumerate(nums):
    if x in window:
        return True
    window.add(x)
    if len(window) > k:
        window.remove(nums[i - k])`,
					Options: []string{"{2, 3}", "{3, 4}", "{2, 3, 4}", "{2, 4}"},
					Answer:  1,
					Explain: "1. Шаги i = 0, 1 добавляют 4 и 1: window = {4, 1}. 2. На i = 2 добавляется 2 (размер 3 > 2), удаляется nums[0] = 4: остаётся {1, 2}. 3. На i = 3 добавляется 3, удаляется nums[1] = 1: остаётся {2, 3}. 4. На i = 4 число 4 отсутствует в {2, 3}, его добавляем в window (получаем {2, 3, 4}), и из-за len(window) > 2 удаляем nums[4 - 2] = nums[2] = 2: остаётся {3, 4}.",
					OptionExplains: []string{
						"{2, 3} это состояние множества window после предыдущего шага i = 3, до добавления nums[4] = 4.",
						"",
						"{2, 3, 4} это промежуточное состояние после window.add(4) на шаге i = 4, но до удаления лишнего элемента nums[4 - 2] = 2.",
						"{2, 4} получается, если на шаге i = 4 удалить из {2, 3, 4} не nums[i - k] = nums[2] = 2, а nums[i - k + 1] = nums[3] = 3.",
					},
				},
				{
					ID:       "sw1-dict-zero",
					Type:     "code",
					Prompt:   "Код ищет наибольшую сумму окна длины k, в котором все k чисел разные (например, nums = [1, 1, 2, 3], k = 2). Зачем удалять ключ командой del cnt[y], когда cnt[y] стал равен 0?",
					Language: "python",
					Code: `cnt = {}
total = best = 0
for r, x in enumerate(nums):
    cnt[x] = cnt.get(x, 0) + 1
    total += x
    if r >= k:
        y = nums[r - k]
        total -= y
        cnt[y] -= 1
        if cnt[y] == 0:
            del cnt[y]
    if r >= k - 1 and len(cnt) == k:
        best = max(best, total)`,
					Options: []string{
						"Иначе сумма total перестанет совпадать с суммой элементов текущего окна",
						"Иначе при повторном появлении y обновление cnt[x] = cnt.get(x, 0) + 1 вызовет KeyError",
						"Иначе len(cnt) продолжит учитывать числа со счётчиком 0, которых уже нет в окне",
						"Иначе словарь dict вырастет до O(n²) ячеек памяти вместо O(k)",
					},
					Answer:  2,
					Explain: "1. Проверка len(cnt) == k считает количество ключей в словаре, а не число ключей с положительным значением. 2. На nums = [1, 1, 2, 3], k = 2 без удаления окно [1, 2] даст best = 3, а на последнем окне [2, 3] в словаре останется запись 1: 0, то есть cnt = {1: 0, 2: 1, 3: 1} и len(cnt) = 3 ≠ 2. 3. Из-за этого код отвергнет окно [2, 3] с суммой 5 и вернёт 3 вместо 5.",
					OptionExplains: []string{
						"Переменная total обновляется командами total += x и total -= y независимо от словаря cnt и остаётся верной и без del cnt[y].",
						"Метод cnt.get(x, 0) вообще не вызывает KeyError, даже если ключа нет; а при cnt[y] == 0 ключ как раз есть в словаре.",
						"",
						"Без удаления ключей в словаре хранится не больше одного ключа на каждое разное число входа: это не больше O(n) памяти, а не O(n²).",
					},
				},
				{
					ID:      "sw1-lecture",
					Type:    "short",
					Prompt:  "Лекция длится 4 минуты, в минуту i лектор рассказывает a[i] теорем. Ученик бодрствует (t[i] = 1) или спит (t[i] = 0). Один раз можно удержать его бодрым ровно k = 2 минуты подряд. Даны a = [2, 4, 1, 3] и t = [1, 0, 0, 1]. Какое наибольшее число теорем он запишет?",
					Answer:  "10",
					Explain: "1. Постоянная основа это теоремы бодрых минут (t[i] = 1): a[0] + a[3] = 2 + 3 = 5. 2. Выигрыш от приёма дают только спящие минуты (t[i] = 0): значения [0, 4, 1, 0]. 3. Суммы трёх окон длины k = 2 по выигрышам равны 0 + 4 = 4, 4 + 1 = 5 и 1 + 0 = 1; наибольший выигрыш равен 5. 4. Итого 5 + 5 = 10 теорем.",
					CommonMistakes: map[string]string{
						"5":  "5 это только постоянная основа (бодрые минуты) или только лучший выигрыш окна [4, 1]; эти две части нужно сложить.",
						"11": "11 получается, если к основе 5 прибавить полную сумму окна [2, 4] (равную 6): тогда 2 теоремы первой минуты посчитаны дважды.",
						"6":  "6 это сумма первого окна [2, 4] без оставшихся минут с t = 1 (или основа 5 плюс выигрыш последнего окна 1).",
						"9":  "9 получается, если выбрать первое окно с выигрышем 4 вместо окна с наибольшим выигрышем 5: 5 + 4 = 9.",
					},
					WrongHint: "Посчитайте отдельно сумму бодрых минут (t[i] = 1), затем найдите окно длины k с наибольшим выигрышем только среди спящих минут (t[i] = 0) и сложите их.",
				},
			},
			Links: []sets.Link{
				{Title: "Sliding Window: окна фиксированной и переменной длины", URL: "https://repetitor.1c.ru/informatics/metod-skolzyashchego-okna/", Source: "1С:Репетитор"},
				{Title: "Sliding Window: среднее окон и шаблоны задач", URL: "https://habr.com/ru/articles/347378/", Source: "Хабр"},
				{Title: "Sliding Window: среднее каждого окна длины k", URL: "https://krilovskiy.com/posts/algo-patterns-sliding-window/", Source: "Блог В. Крыловского"},
				{Title: "collections.Counter", URL: "https://docs.python.org/3/library/collections.html#collections.Counter", Source: "Python docs (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "sw1-sum",
					Title: "Сумма окна: a = [2, 1, 5, 1, 3, 2], k = 3",
					Frames: []sets.FigureFrame{
						{Caption: "Первое окно [2, 1, 5]: 3 чтения, сумма 8.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 1, 5, 1, 3, 2}, Marked: []int{0, 1, 2}, Window: &[2]int{0, 2}},
							{Label: "сумма", Cells: []any{8}},
							{Label: "лучшая", Cells: []any{8}},
						}},
						{Caption: "Вошло 1, вышло 2: 8 − 2 + 1 = 7. Лучшая сумма пока 8.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 1, 5, 1, 3, 2}, Marked: []int{3}, Dimmed: []int{0}, Window: &[2]int{1, 3}},
							{Label: "сумма", Cells: []any{7}},
							{Label: "лучшая", Cells: []any{8}},
						}},
						{Caption: "Вошло 3, вышло 1: 7 − 1 + 3 = 9. Это новая лучшая сумма.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 1, 5, 1, 3, 2}, Marked: []int{4}, Dimmed: []int{1}, Window: &[2]int{2, 4}},
							{Label: "сумма", Cells: []any{9}},
							{Label: "лучшая", Cells: []any{9}},
						}},
						{Caption: "Вошло 2, вышло 5: 9 − 5 + 2 = 6. Всего 3 + 3 · 2 = 9 чтений против 12 у Brute Force.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 1, 5, 1, 3, 2}, Marked: []int{5}, Dimmed: []int{2}, Window: &[2]int{3, 5}},
							{Label: "сумма", Cells: []any{6}},
							{Label: "лучшая", Cells: []any{9}},
						}},
					},
				},
				{
					ID:    "sw1-anagram",
					Title: "Счётчики букв: s = \"cbaebabacd\", p = \"abc\"",
					Frames: []sets.FigureFrame{
						{Caption: "Окно cba: счётчики a, b, c равны 1, как у p. Номер 0 входит в ответ. Остальные 21 счётчик равны 0, их не показываем.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"c", "b", "a", "e", "b", "a", "b", "a", "c", "d"}, Marked: []int{2}, Window: &[2]int{0, 2}},
							{Label: "буква", Cells: []any{"a", "b", "c", "d", "e"}},
							{Label: "have", Cells: []any{1, 1, 1, 0, 0}},
							{Label: "need", Cells: []any{1, 1, 1, 0, 0}},
							{Label: "ответ", Cells: []any{0}},
						}},
						{Caption: "Вошла e, вышла c: изменились два счётчика. Счётчик c стал 0, окно bae не подходит.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"c", "b", "a", "e", "b", "a", "b", "a", "c", "d"}, Marked: []int{3}, Dimmed: []int{0}, Window: &[2]int{1, 3}},
							{Label: "буква", Cells: []any{"a", "b", "c", "d", "e"}},
							{Label: "have", Cells: []any{1, 1, 0, 0, 1}},
							{Label: "need", Cells: []any{1, 1, 1, 0, 0}},
							{Label: "ответ", Cells: []any{0}},
						}},
						{Caption: "Окно bac на номерах 6..8: счётчики снова равны need. Номер 6 входит в ответ.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"c", "b", "a", "e", "b", "a", "b", "a", "c", "d"}, Marked: []int{8}, Dimmed: []int{5}, Window: &[2]int{6, 8}},
							{Label: "буква", Cells: []any{"a", "b", "c", "d", "e"}},
							{Label: "have", Cells: []any{1, 1, 1, 0, 0}},
							{Label: "need", Cells: []any{1, 1, 1, 0, 0}},
							{Label: "ответ", Cells: []any{0, 6}},
						}},
						{Caption: "Последнее окно acd не подходит. Ответ [0, 6]: 8 окон и 8 сравнений по 26 счётчиков.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"c", "b", "a", "e", "b", "a", "b", "a", "c", "d"}, Marked: []int{9}, Dimmed: []int{6}, Window: &[2]int{7, 9}},
							{Label: "буква", Cells: []any{"a", "b", "c", "d", "e"}},
							{Label: "have", Cells: []any{1, 0, 1, 1, 0}},
							{Label: "need", Cells: []any{1, 1, 1, 0, 0}},
							{Label: "ответ", Cells: []any{0, 6}},
						}},
					},
				},
				{
					ID:    "sw1-lecture",
					Title: "Выигрыш окна: Codeforces 961B, k = 3",
					Frames: []sets.FigureFrame{
						{Caption: "Номера минут с 0. Основа: Миша сам записывает 1 + 3 + 2 = 6 теорем. Выигрыш первого окна, номера 0..2: 0 + 0 + 5 = 5.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 2, 5, 4}},
							{Label: "t", Cells: []any{1, 1, 0, 1, 0, 0}},
							{Label: "выигрыш", Cells: []any{0, 0, 5, 0, 5, 4}, Marked: []int{0, 1, 2}, Window: &[2]int{0, 2}},
							{Label: "основа", Cells: []any{6}},
							{Label: "лучший выигрыш", Cells: []any{5}},
						}},
						{Caption: "Вошёл номер 3, вышел номер 0: 5 − 0 + 0 = 5.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 2, 5, 4}},
							{Label: "t", Cells: []any{1, 1, 0, 1, 0, 0}},
							{Label: "выигрыш", Cells: []any{0, 0, 5, 0, 5, 4}, Marked: []int{3}, Dimmed: []int{0}, Window: &[2]int{1, 3}},
							{Label: "основа", Cells: []any{6}},
							{Label: "лучший выигрыш", Cells: []any{5}},
						}},
						{Caption: "Вошёл номер 4, вышел номер 1: 5 − 0 + 5 = 10. Лучший выигрыш 10.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 2, 5, 4}},
							{Label: "t", Cells: []any{1, 1, 0, 1, 0, 0}},
							{Label: "выигрыш", Cells: []any{0, 0, 5, 0, 5, 4}, Marked: []int{4}, Dimmed: []int{1}, Window: &[2]int{2, 4}},
							{Label: "основа", Cells: []any{6}},
							{Label: "лучший выигрыш", Cells: []any{10}},
						}},
						{Caption: "Вошёл номер 5, вышел номер 2: 10 − 5 + 4 = 9. Ответ 6 + 10 = 16.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 2, 5, 4}},
							{Label: "t", Cells: []any{1, 1, 0, 1, 0, 0}},
							{Label: "выигрыш", Cells: []any{0, 0, 5, 0, 5, 4}, Marked: []int{5}, Dimmed: []int{2}, Window: &[2]int{3, 5}},
							{Label: "основа", Cells: []any{6}},
							{Label: "лучший выигрыш", Cells: []any{10}},
						}},
					},
				},
			},
		},
		{
			Title:         "Sliding Window переменной длины",
			Summary:       "Правая граница расширяет окно, левая сжимает его: для самого длинного окна - пока оно плохое, для самого короткого - пока хорошее. Обе границы идут только вправо, поэтому весь проход стоит O(n). Вы проверяете условия работы обоих шаблонов и доказываете оценки без перебора.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "two-pointers", Chapter: 4}, {Set: "prefix-sums", Chapter: 1}, {Set: "binary-search", Chapter: 2}},
			Lesson:        lesson2,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/max-consecutive-ones/",
					Number:     number(485),
					Title:      "Max Consecutive Ones",
					Difficulty: "easy",
					Topics:     []string{"Array", "Sliding Window"},
					Note:       "Шаблон окна при k = 0: ноль переносит l за себя. n = len(nums). Время: O(n). Память: O(1) дополнительно. Для [1, 1, 0, 1, 1, 1] окна из единиц имеют длины 2 и 3, ответ 3. Brute Force с подсчётом от каждого начала: O(n²) на Array из единиц.",
					Statement: `<p>Дан двоичный Array <code>nums</code>: в нём только числа 0 и 1. Верните <em>наибольшее число единиц <code>1</code>, которые стоят в Array подряд</em>.</p><p>Метод класса <code>Solution</code>: <code>def findMaxConsecutiveOnes(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,1,0,1,1,1]
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Единицы стоят подряд в двух первых цифрах и в трёх последних цифрах. Наибольшее число единиц подряд равно 3.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,0,1,1,0,1]
<strong>Выход:</strong> 2</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>nums[i]</code> равно <code>0</code> или <code>1</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "findMaxConsecutiveOnes"}, Cases: []sets.TestCase{
						{Input: "[[1,1,0,1,1,1]]", Expected: text("3")},
						{Input: "[[1,0,1,1,0,1]]", Expected: text("2")},
						{Input: "[[0]]", Expected: text("0")},
						{Input: "[[1]]", Expected: text("1")},
						{Input: "[[1,1,0,1,1,1,1]]", Expected: text("4")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/max-consecutive-ones-iii/",
					Number:     number(1004),
					Title:      "Max Consecutive Ones III",
					Difficulty: "medium",
					Topics:     []string{"Array", "Sliding Window"},
					Note:       "Окно хранит число нулей; пока их больше k, l идёт вправо. n = len(nums). Время: O(n), r и l делают не больше n шагов каждый. Память: O(1) дополнительно. Для [1, 0, 1, 1, 0, 0, 1] и k = 1 ответ 4: окно [1, 0, 1, 1]. Brute Force по всем началам: O(n²).",
					Statement: `<p>Дан двоичный Array <code>nums</code> и целое число <code>k</code>. Верните <em>наибольшее число единиц <code>1</code>, которые стоят в Array подряд, если можно заменить на 1 не больше</em> <code>k</code> <em>нулей</em> <code>0</code>.</p><p>Метод класса <code>Solution</code>: <code>def longestOnes(self, nums: list[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,1,1,0,0,0,1,1,1,1,0], k = 2
<strong>Выход:</strong> 6
<strong>Пояснение:</strong> [1,1,1,0,0,1,1,1,1,1,1]
Нули на местах 5 и 10 (номера с 0) заменены на 1. Самый длинный Subarray из единиц занимает места 5..10.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [0,0,1,1,0,0,1,1,1,0,1,1,0,0,0,1,1,1,1], k = 3
<strong>Выход:</strong> 10
<strong>Пояснение:</strong> [0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,1,1,1,1]
Нули на местах 4, 5 и 9 (номера с 0) заменены на 1. Самый длинный Subarray из единиц занимает места 2..11.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>nums[i]</code> равно <code>0</code> или <code>1</code></li><li><code>0 ≤ k ≤ nums.length</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "longestOnes"}, Cases: []sets.TestCase{
						{Input: "[[1,1,1,0,0,0,1,1,1,1,0],2]", Expected: text("6")},
						{Input: "[[0,0,1,1,0,0,1,1,1,0,1,1,0,0,0,1,1,1,1],3]", Expected: text("10")},
						{Input: "[[0,0,0],0]", Expected: text("0")},
						{Input: "[[0,0,0],3]", Expected: text("3")},
						{Input: "[[1,0,1,0,1],1]", Expected: text("3")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/fruit-into-baskets/",
					Number:     number(904),
					Title:      "Fruit Into Baskets",
					Difficulty: "medium",
					Topics:     []string{"Array", "Hash Table", "Sliding Window"},
					Note:       "dict счётчиков видов окна; пока видов больше двух, l идёт вправо, ключ со счётчиком 0 удаляем. n = len(fruits). Время: ожидаемое O(n): r и l делают не больше n шагов каждый. Память: O(1) дополнительно, в dict не больше трёх ключей. Для [1, 2, 3, 2, 2] окно [2, 3, 2, 2] даёт ответ 4. Перебор начал с проходом вправо: O(n²), на 10⁵ деревьях двух видов это 5 000 050 000 шагов.",
					Statement: `<p>Вы пришли на ферму, где фруктовые деревья стоят в один ряд слева направо. Деревья заданы Array целых чисел <code>fruits</code>: <code>fruits[i]</code> - <strong>вид</strong> фрукта, который растёт на <code>i</code>-м дереве.</p><p>Вы хотите собрать как можно больше фруктов. Но у хозяина есть строгие правила, и их нужно выполнять:</p><ul><li>У вас только <strong>две</strong> корзины, и в каждой корзине могут лежать фрукты только <strong>одного вида</strong>. Число фруктов в одной корзине не ограничено.</li><li>Вы начинаете с любого дерева и идёте вправо. С <strong>каждого</strong> дерева, включая первое, нужно сорвать <strong>ровно один фрукт</strong>. Сорванный фрукт должен подходить к одной из ваших корзин.</li><li>Когда вы дошли до дерева, фрукт которого не подходит к вашим корзинам, нужно остановиться.</li></ul><p>Дан Array целых чисел <code>fruits</code>. Верните <em><strong>наибольшее</strong> число фруктов, которые можно собрать</em>.</p><p>Метод класса <code>Solution</code>: <code>def totalFruit(self, fruits: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> fruits = [1,2,1]
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Можно собрать фрукты со всех 3 деревьев.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> fruits = [0,1,2,2]
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Можно собрать фрукты с деревьев [1,2,2].
Если начать с первого дерева, получится собрать фрукты только с деревьев [0,1].</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> fruits = [1,2,3,2,2]
<strong>Выход:</strong> 4
<strong>Пояснение:</strong> Можно собрать фрукты с деревьев [2,3,2,2].
Если начать с первого дерева, получится собрать фрукты только с деревьев [1,2].</pre><h3>Ограничения</h3><ul><li><code>1 ≤ fruits.length ≤ 10<sup>5</sup></code></li><li><code>0 ≤ fruits[i] &lt; fruits.length</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "totalFruit"}, Cases: []sets.TestCase{
						{Input: "[[1,2,1]]", Expected: text("3")},
						{Input: "[[0,1,2,2]]", Expected: text("3")},
						{Input: "[[1,2,3,2,2]]", Expected: text("4")},
						{Input: "[[0]]", Expected: text("1")},
						{Input: "[[2,2,2,2]]", Expected: text("4")},
						{Input: "[[0,1,1,2,1]]", Expected: text("4")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1692/E",
					Title:      "Binary Deque",
					Difficulty: "medium",
					Topics:     []string{"Array", "Sliding Window"},
					Note:       "Codeforces, рейтинг 1200. Удаления с концов оставляют окно; ищем самое длинное окно с суммой не больше s. n - длина набора. Время: O(n) на набор, O(Σn) на весь вход. Память: O(1) дополнительно, вход O(n). Если сумма всех чисел меньше s, ответ −1. Для 0 1 0 1 1 1 0 0 1 и s = 3 самое длинное окно имеет длину 6, ответ 9 − 6 = 3. Перебор числа удалений слева и справа: O(n²).",
					Statement: `<p>У Славика есть Array длины <code>n</code>, в котором только нули и единицы. За одну операцию он удаляет первый или последний элемент Array.</p><p>Какое наименьшее число операций нужно сделать Славику, чтобы после всех операций сумма Array была равна <code>s</code>? Если сумму <code>s</code> нельзя получить ни при каком числе операций, выведите -1.</p><h3>Входные данные</h3><p>В первой строке записано целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>): количество наборов входных данных.</p><p>В первой строке каждого набора записаны два целых числа <code>n</code> и <code>s</code> (<code>1 ≤ n, s ≤ 2 · 10<sup>5</sup></code>): длина Array и нужная сумма элементов.</p><p>Во второй строке набора записаны <code>n</code> целых чисел <code>a<sub>i</sub></code> (<code>0 ≤ a<sub>i</sub> ≤ 1</code>): элементы Array.</p><p>Гарантируется, что сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите одно целое число: наименьшее число операций, после которых сумма Array равна <code>s</code>, или -1, если Array с суммой <code>s</code> получить нельзя.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>7
3 1
1 0 0
3 1
1 1 0
9 3
0 1 0 1 1 1 0 0 1
6 4
1 1 1 1 1 1
5 1
0 0 1 1 0
16 2
1 1 0 0 1 0 0 1 1 0 0 0 0 0 1 1
6 3
1 0 1 0 0 0</pre><p><strong>Выходные данные:</strong></p><pre>0
1
3
2
2
7
-1</pre><h3>Примечание</h3><p>В первом наборе сумма всего Array с самого начала равна 1, поэтому операции не нужны.</p><p>Во втором наборе сумма Array равна 2, а нужна сумма 1, поэтому нужно удалить первый элемент. Array станет <code>[1, 0]</code>, его сумма равна 1.</p><p>В третьем наборе сумма Array равна 5, а нужна сумма 3. Такую сумму можно получить, если удалить два первых элемента и последний элемент: всего три операции. Array станет <code>[0, 1, 1, 1, 0, 0]</code>, его сумма равна 3.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>1 ≤ n, s ≤ 2 · 10<sup>5</sup></code></li><li><code>0 ≤ a<sub>i</sub> ≤ 1</code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "7\n3 1\n1 0 0\n3 1\n1 1 0\n9 3\n0 1 0 1 1 1 0 0 1\n6 4\n1 1 1 1 1 1\n5 1\n0 0 1 1 0\n16 2\n1 1 0 0 1 0 0 1 1 0 0 0 0 0 1 1\n6 3\n1 0 1 0 0 0\n", Expected: text("0\n1\n3\n2\n2\n7\n-1\n")},
						{Input: "1\n1 1\n1\n", Expected: text("0\n")},
						{Input: "1\n5 1\n0 0 0 0 0\n", Expected: text("-1\n")},
						{Input: "1\n6 1\n1 0 0 0 0 1\n", Expected: text("1\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/minimum-window-substring/",
					Number:     number(76),
					Title:      "Minimum Window Substring",
					Difficulty: "hard",
					Topics:     []string{"Hash Table", "String", "Sliding Window"},
					Note:       "need считает недостающие символы t, missing - их общее число. Ответ обновляем внутри while. m = len(s), n = len(t). Время: ожидаемое O(m + n). Память: O(1) дополнительно для 52 букв, ответ O(длина окна). Для ADOBECODEBANC и ABC ответ BANC. Проверка всех окон: O(m²) окон.",
					Statement: `<p>Даны две String <code>s</code> и <code>t</code> длины <code>m</code> и <code>n</code>. Верните <em><strong>самое короткое окно</strong>: такую</em> <strong><em>подстроку</em></strong> <em>строки</em> <code>s</code><em>, в которой есть каждый символ строки</em> <code>t</code> <em>(<strong>с повторами</strong>)</em>. Если такой подстроки нет, верните <em>пустую строку</em> <code>""</code>.</p><p>Тесты составлены так, что ответ <strong>единственный</strong>.</p><p><em>Подстрока - непрерывная непустая часть строки.</em></p><p>Метод класса <code>Solution</code>: <code>def minWindow(self, s: str, t: str) -&gt; str</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> s = "ADOBECODEBANC", t = "ABC"
<strong>Выход:</strong> "BANC"
<strong>Пояснение:</strong> В самом коротком окне "BANC" есть 'A', 'B' и 'C' из строки t.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> s = "a", t = "a"
<strong>Выход:</strong> "a"
<strong>Пояснение:</strong> Вся строка s - самое короткое окно.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> s = "a", t = "aa"
<strong>Выход:</strong> ""
<strong>Пояснение:</strong> В окне должны быть обе буквы 'a' из t.
В самом длинном окне s только одна 'a', поэтому верните пустую строку.</pre><h3>Ограничения</h3><ul><li><code>m == s.length</code></li><li><code>n == t.length</code></li><li><code>1 ≤ m, n ≤ 10<sup>5</sup></code></li><li><code>s</code> и <code>t</code> состоят из заглавных и строчных английских букв</li></ul><p><strong>Дополнительный вопрос:</strong> можете ли вы найти алгоритм, который работает за <code>O(m + n)</code> времени?</p>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "minWindow"}, Cases: []sets.TestCase{
						{Input: `["ADOBECODEBANC","ABC"]`, Expected: text(`"BANC"`)},
						{Input: `["a","a"]`, Expected: text(`"a"`)},
						{Input: `["a","aa"]`, Expected: text(`""`)},
						{Input: `["bba","ab"]`, Expected: text(`"ba"`)},
						{Input: `["cabwefgewcwaefgcf","cae"]`, Expected: text(`"cwae"`)},
						{Input: `["aA","A"]`, Expected: text(`"A"`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:       "sw2-length",
					Type:     "code",
					Prompt:   "Код ищет наибольшую длину отрезка подряд идущих единиц в Array nums из 0 и 1 (ноль делает окно пустым, ставя l = r + 1). Что поставить вместо ___?",
					Language: "python",
					Code: `l = 0
zeros = 0
best = 0
for r in range(len(nums)):
    if nums[r] == 0:
        zeros += 1
    while zeros > 0:
        if nums[l] == 0:
            zeros -= 1
        l += 1
    best = max(best, ___)`,
					Options: []string{"r - l", "r - l + 1", "r - l - 1", "l - r + 1"},
					Answer:  1,
					Explain: "1. Окно [l, r] включает оба конца, поэтому между индексами l и r включительно ровно r − l + 1 элементов. 2. На примере nums = [1, 1] при l = 0, r = 1 длина равна 1 − 0 + 1 = 2. 3. Если встретился ноль (например, nums = [0]), цикл while ставит l = r + 1 = 1, и формула r − l + 1 даёт 0 − 1 + 1 = 0 для пустого окна.",
					OptionExplains: []string{
						"Разность r − l на единицу меньше длины: для окна [1, 1] (l = 0, r = 1) она даст 1 вместо 2, а для пустого окна с l = r + 1 даст −1.",
						"",
						"Выражение r − l − 1 на два меньше длины: окно из двух единиц даст 0, а пустое окно даст −2.",
						"Выражение l − r + 1 меняет знак разности: для [1, 1] оно даст 0 вместо 2, а для пустого окна при nums = [0] (l = 1, r = 0) вернёт 1 − 0 + 1 = 2 вместо 0.",
					},
				},
				{
					ID:       "sw2-if-vs-while",
					Type:     "code",
					Prompt:   `Код должен находить длину самой длинной подстроки без повторяющихся символов. Из-за ошибки вместо while написали if. Что вернёт этот код для s = "abccde"?`,
					Language: "python",
					Code: `def longest_unique(s):
    l = 0
    cnt = {}
    best = 0
    for r, c in enumerate(s):
        cnt[c] = cnt.get(c, 0) + 1
        if cnt[c] > 1:
            cnt[s[l]] -= 1
            l += 1
        best = max(best, r - l + 1)
    return best`,
					Options: []string{"3", "4", "5", "6"},
					Answer:  2,
					Explain: `1. На шагах r = 0, 1, 2 окно "abc" не имеет повторов, best = 3. 2. На шаге r = 3 приходит вторая "c" (cnt["c"] = 2): ветка if убирает слева только s[0] = "a" (l = 1), оставляя в окне "bcc" две буквы "c", потому что без while цикл не продолжает сжатие до выброса старой "c". 3. На шагах r = 4 ("d") и r = 5 ("e") оба новых счётчика равны 1, проверка if не срабатывает, и окно расширяется до "bccde" длины 5.`,
					OptionExplains: []string{
						`3 это верный ответ при использовании while (подстроки "abc" и "cde"). Но if на шаге r = 3 убирает только "a", оставляя повтор "c" в окне.`,
						`4 это длина окна "bccd" на предпоследнем шаге r = 4, но на r = 5 символ "e" не вызывает повтора и увеличивает окно ещё на 1.`,
						"",
						`6 получилось бы без сжатия вообще (вся строка "abccde"), но на шаге r = 3 условие if всё же один раз сдвинуло l на 1.`,
					},
				},
				{
					ID:     "sw2-while",
					Type:   "choice",
					Prompt: "В шаблоне Sliding Window переменной длины внутри цикла for r стоит цикл while, который увеличивает l. Почему всё решение работает за O(n) времени, а не за O(n²)?",
					Options: []string{
						"На каждом шаге r цикл while делает не больше одного сдвига l",
						"Длина хорошего окна никогда не превышает некоторого постоянного числа k",
						"Указатель l идёт только вправо и не выходит за n, поэтому все while вместе делают не больше n сдвигов",
						"После каждого сдвига l правый указатель r начинает движение заново от l",
					},
					Answer:  2,
					Explain: `1. За один отдельный шаг r цикл while действительно может сдвинуть l несколько раз (например, при поиске самой длинной подстроки без повторов в "abcdd" на второй "d" граница l проходит сразу 4 позиции, от 0 до 4). 2. Но указатель l стартует с 0, никогда не уменьшается и не превышает n. 3. Поэтому за весь проход цикла for все выполнения while суммарно делают не больше n сдвигов l, а r и l вместе делают не больше 2n шагов: O(n).`,
					OptionExplains: []string{
						"На одном шаге r цикл while может сдвинуть l сразу на много позиций, чтобы убрать старые элементы до восстановления условия.",
						"Длина хорошего окна может доходить до n (например, когда все элементы подходят), а не ограничена постоянным числом.",
						"",
						"Правый указатель r идёт строго слева направо по одному разу на индекс (for r in range(n)) и никогда не возвращается назад к l.",
					},
				},
				{
					ID:     "sw2-negative",
					Type:   "choice",
					Prompt: "Шаблон «расширять вправо и сжимать слева, пока сумма больше S = 2» ищет самое длинное окно в a = [5, −4, 1]. Он возвращает 2 (окно [−4, 1]), хотя у окна [5, −4, 1] сумма 2 ≤ 2 и длина 3. Почему шаблон ошибся?",
					Options: []string{
						"Плохое окно [5] стало хорошим после добавления −4 справа, когда начало 0 уже выбросили",
						"Из-за отрицательного числа −4 указатель l должен двигаться влево, а не вправо",
						"Отрицательные числа ломают обновление суммы за O(1), поэтому окно теряет элементы",
						"После числа −4 условие while выполняется бесконечно и очищает окно",
					},
					Answer:  0,
					Explain: "1. На шаге r = 0 окно [5] имеет сумму 5 > 2, поэтому цикл while выбрасывает число 5 (ставит l = 1) и больше никогда не возвращается к началу 0. 2. Шаблон корректен только тогда, когда любое плохое окно остаётся плохим при расширении вправо. 3. Здесь отрицательное число −4 уменьшило сумму с 5 до 1 ≤ 2: плохое окно [5] стало хорошим после расширения до [5, −4], и отброшенное начало 0 оказалось потеряно зря.",
					OptionExplains: []string{
						"",
						"Оба указателя в Sliding Window всегда идут только вправо; проблема не в направлении движения l, а в том, что удаление начала 0 нарушило инвариант поиска.",
						"Сумма окна по-прежнему обновляется за одно сложение и одно вычитание (O(1)) при любых целых числах, включая отрицательные.",
						"Когда сумма становится отрицательной (например, −4 ≤ 2), условие while total > 2 как раз ложно, и цикл сразу прекращается.",
					},
				},
				{
					ID:      "sw2-moves",
					Type:    "short",
					Prompt:  "Ищем длину самого длинного окна из Array nums = [1, 0, 1, 0, 0, 1], где не больше k = 1 нуля: на каждом шаге r добавляется nums[r], затем while zeros > k убирает nums[l] и делает l += 1. Сколько раз выполнится l += 1 за весь проход?",
					Answer:  "4",
					Explain: "1. На r = 0, 1, 2 окна [1], [1, 0] и [1, 0, 1] содержат не больше 1 нуля, поэтому l = 0 (0 сдвигов). 2. На r = 3 приходит второй ноль: while убирает nums[0] = 1 и nums[1] = 0, ставит l = 2 (2 сдвига). 3. На r = 4 приходит ещё ноль (в окне [1, 0, 0]): while убирает nums[2] = 1 и nums[3] = 0, ставит l = 4 (ещё 2 сдвига). 4. На r = 5 окно [0, 1] хорошее, итого 2 + 2 = 4 сдвига l.",
					CommonMistakes: map[string]string{
						"3": "3 это наибольшая длина хорошего окна ([1, 0, 1]) или общее число нулей в Array, а не количество сдвигов l += 1.",
						"2": "2 это количество шагов r (r = 3 и r = 4), на которых запускался цикл while, но в каждом из них l сдвинулся по два раза.",
						"5": "5 это лишний сдвиг, если убрать на один элемент больше нужного или сдвинуть l при одном нуле в окне.",
						"6": "6 это длина всего Array (столько шагов делает правый указатель r, а не левый указатель l).",
					},
					WrongHint: "Проследите за окном по шагам r = 0..5 и посчитайте, сколько всего элементов уберёт цикл while с левого края (это равно итоговому значению l).",
				},
				{
					ID:       "sw2-abba",
					Type:     "code",
					Prompt:   `Код пытается найти длину самой длинной подстроки без повторов, перепрыгивая сразу за старую позицию повтора. Верный ответ для s = "tmmzuxt" равен 5 ("mzuxt"). Что вернёт этот код?`,
					Language: "python",
					Code: `last = {}
l = 0
best = 0
for r, c in enumerate(s):
    if c in last:
        l = last[c] + 1
    last[c] = r
    best = max(best, r - l + 1)`,
					Options: []string{"4", "5", "6", "7"},
					Answer:  2,
					Explain: `1. На шаге r = 2 повтор "m" сдвигает l = 1 + 1 = 2 (окно "m"). 2. На шаге r = 5 окно занимает индексы 2..5 ("mzux", длина 4), и last["t"] = 0 лежит левее окна. 3. На шаге r = 6 приходит "t": код не проверяет, что last["t"] < l, и откатывает l с 2 назад на 0 + 1 = 1. 4. Окно [1, 6] = "mmzuxt" содержит повтор "m", а код возвращает 6 − 1 + 1 = 6 (нужно l = max(l, last[c] + 1)).`,
					OptionExplains: []string{
						`4 это лучшая длина перед последним шагом r = 6 (подстрока "mzux"), но на шаге r = 6 код увеличивает best до 6.`,
						"5 получилось бы при верном обновлении l = max(l, last[c] + 1), но без max указатель l прыгает назад.",
						"",
						"7 это длина всей строки s, которая получилась бы только без всякого сдвига l (на шаге r = 2 граница l сдвинулась на 2).",
					},
				},
				{
					ID:      "sw2-binary-deque",
					Type:    "short",
					Prompt:  "Дан Array a = [1, 0, 1, 0, 0, 1]. За одну операцию можно удалить первый или последний элемент Array. Сколько минимум операций нужно, чтобы сумма оставшихся элементов стала равна s = 2?",
					Answer:  "1",
					Explain: "1. После удалений с начала и конца остаётся один непрерывный отрезок: чем он длиннее, тем меньше элементов удалено. 2. Сумма всего Array равна 3 ≥ 2, поэтому у самого длинного окна с суммой не больше 2 сумма равна ровно 2. 3. Это окно [1, 0, 1, 0, 0] (индексы 0..4) или [0, 1, 0, 0, 1] (индексы 1..5), оба имеют длину 5. 4. Число удалений равно 6 − 5 = 1.",
					CommonMistakes: map[string]string{
						"5": "5 это длина самого длинного оставшегося окна с суммой 2, а в вопросе нужно число удалённых элементов (6 − 5 = 1).",
						"2": "2 получается, если удалить элементы с обоих концов сразу, или выбрать окно [1, 0, 1, 0] длины 4 вместо окна длины 5.",
						"3": "3 это общая сумма всех элементов Array, а не минимальное число удалений.",
						"0": "При 0 удалений сумма всего Array равна 3, а требуется сумма 2.",
					},
					WrongHint: "Найдите самое длинное непрерывное окно в a с суммой не больше s = 2 и вычтите его длину из длины Array (6).",
				},
				{
					ID:       "sw2-shortest",
					Type:     "code",
					Prompt:   "Код ищет длину самой короткой подстроки в s, которая содержит все символы строки t (с повторами). Переменная missing равна числу недостающих символов t в окне. Куда поставить обновление лучшей длины?",
					Language: "python",
					Code: `# Внутри цикла for r in range(len(s)):
# ... учли s[r] в need и missing ...
# (1)
while missing == 0:
    # (2)
    need[s[l]] += 1
    if need[s[l]] > 0:
        missing += 1
    l += 1
    # (3)
# (4)`,
					Options: []string{
						"В место (1) до while: сразу после добавления s[r]",
						"В место (2) внутри while: до удаления s[l] и сдвига l += 1",
						"В место (3) внутри while: сразу после сдвига l += 1",
						"В место (4) после while: как в задаче о самом длинном окне",
					},
					Answer:  1,
					Explain: "1. При поиске самого короткого окна хорошее окно остаётся хорошим при расширении, поэтому его нужно сжимать слева, пока условие выполнено (while missing == 0). 2. В точке (2) окно [l, r] гарантированно хорошее (missing == 0), а следующее сжатие может сделать его плохим. 3. Поэтому обновляя ответ в точке (2) до сдвига l, код проверяет каждое хорошее окно, заканчивающееся на r, вплоть до самого короткого.",
					OptionExplains: []string{
						"В точке (1) окно может быть ещё плохим (missing > 0), и код примет неполное окно; кроме того, даже при missing == 0 он пропустит более короткие окна внутри [l, r].",
						"",
						`В точке (3) элемент s[l] уже удалён и l сдвинут: например, для s = "ab", t = "ab" при r = 1 после l += 1 длина r − l + 1 станет равна 1 для уже неверного окна "b".`,
						"После завершения цикла while в точке (4) условие missing == 0 уже нарушено: окно [l, r] плохое, в нём не хватает символа из t.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Sliding Window: подстрока без повторов", URL: "https://habr.com/ru/articles/1007886/", Source: "Хабр"},
				{Title: "Sliding Window: самое короткое окно подстроки", URL: "https://sprintcode.pro/ru/blog/minimum-window-substring", Source: "SprintCode.pro"},
				{Title: "Sliding Window: общий шаблон для задач 76, 438 и 3", URL: "https://labuladong.online/en/algo/essential-technique/sliding-window-framework/", Source: "labuladong (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "sw2-template",
					Title: "Шаблон окна: nums = [1, 0, 1, 1, 0, 0, 1], k = 1",
					Frames: []sets.FigureFrame{
						{Caption: "r = 3: окно [1, 0, 1, 1] содержит один ноль. Длина 4, это лучший ответ.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 0, 1, 1, 0, 0, 1}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "l", Cell: 0}, {Name: "r", Cell: 3}}, Window: &[2]int{0, 3}},
							{Label: "нулей", Cells: []any{1}},
							{Label: "лучшая", Cells: []any{4}},
						}},
						{Caption: "r = 4: второй ноль. l убирает 1 и 0 и встаёт на номер 2. Окно [1, 1, 0], длина 3.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 0, 1, 1, 0, 0, 1}, Marked: []int{4}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "l", Cell: 2}, {Name: "r", Cell: 4}}, Window: &[2]int{2, 4}},
							{Label: "нулей", Cells: []any{1}},
							{Label: "лучшая", Cells: []any{4}},
						}},
						{Caption: "r = 5: снова два нуля. l делает 3 шага до номера 5. Окно [0], длина 1.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 0, 1, 1, 0, 0, 1}, Marked: []int{5}, Dimmed: []int{2, 3, 4}, Pointers: &sets.Pointers{{Name: "l", Cell: 5}, {Name: "r", Cell: 5}}, Window: &[2]int{5, 5}},
							{Label: "нулей", Cells: []any{1}},
							{Label: "лучшая", Cells: []any{4}},
						}},
						{Caption: "r = 6: окно [0, 1], длина 2. Ответ 4. За весь проход r сделал 7 шагов, l - 5.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 0, 1, 1, 0, 0, 1}, Marked: []int{6}, Pointers: &sets.Pointers{{Name: "l", Cell: 5}, {Name: "r", Cell: 6}}, Window: &[2]int{5, 6}},
							{Label: "нулей", Cells: []any{1}},
							{Label: "лучшая", Cells: []any{4}},
						}},
					},
				},
				{
					ID:    "sw2-negative",
					Title: "Отрицательные числа: a = [5, −4, 1], S = 2",
					Frames: []sets.FigureFrame{
						{Caption: "r = 0: сумма 5 > 2. Шаблон убирает 5, окно пустое, l = 1.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{5, -4, 1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "r", Cell: 0}}},
							{Label: "сумма", Cells: []any{0}},
							{Label: "лучшая", Cells: []any{0}},
						}},
						{Caption: "r = 1: окно [−4], сумма −4, длина 1.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{5, -4, 1}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 1}}, Window: &[2]int{1, 1}},
							{Label: "сумма", Cells: []any{-4}},
							{Label: "лучшая", Cells: []any{1}},
						}},
						{Caption: "r = 2: окно [−4, 1], сумма −3, длина 2. Шаблон отвечает 2.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{5, -4, 1}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 2}}, Window: &[2]int{1, 2}},
							{Label: "сумма", Cells: []any{-3}},
							{Label: "лучшая", Cells: []any{2}},
						}},
						{Caption: "Brute Force проверяет все 6 окон: окно [5, −4, 1] имеет сумму 2 ≤ S и длину 3. Шаблон ответил 2: начало 0 отброшено зря, после −4 сумма снова стала меньше.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{5, -4, 1}, Marked: []int{0, 1, 2}, Window: &[2]int{0, 2}},
							{Label: "сумма", Cells: []any{2}},
							{Label: "лучшая", Cells: []any{2}},
							{Label: "Brute Force", Cells: []any{3}},
						}},
					},
				},
				{
					ID:    "sw2-min",
					Title: "Самое короткое окно: s = \"bdab\", t = \"ab\"",
					Frames: []sets.FigureFrame{
						{Caption: "r = 2: в окне bda есть a и b. Окно хорошее, ответ bda, длина 3.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"b", "d", "a", "b"}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "l", Cell: 0}, {Name: "r", Cell: 2}}, Window: &[2]int{0, 2}},
							{Label: "не хватает", Cells: []any{0}},
							{Label: "лучшее", Cells: []any{"bda"}},
						}},
						{Caption: "Убрали b: теперь не хватает одного символа, l = 1.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"b", "d", "a", "b"}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 2}}, Window: &[2]int{1, 2}},
							{Label: "не хватает", Cells: []any{1}},
							{Label: "лучшее", Cells: []any{"bda"}},
						}},
						{Caption: "r = 3: окно dab снова хорошее. Длина 3 не лучше.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"b", "d", "a", "b"}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 3}}, Window: &[2]int{1, 3}},
							{Label: "не хватает", Cells: []any{0}},
							{Label: "лучшее", Cells: []any{"bda"}},
						}},
						{Caption: "Убрали d: окно ab всё ещё хорошее. Новый ответ ab, длина 2.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"b", "d", "a", "b"}, Dimmed: []int{1}, Pointers: &sets.Pointers{{Name: "l", Cell: 2}, {Name: "r", Cell: 3}}, Window: &[2]int{2, 3}},
							{Label: "не хватает", Cells: []any{0}},
							{Label: "лучшее", Cells: []any{"ab"}},
						}},
						{Caption: "Убрали a: не хватает одного символа, l = 3. Проход закончен, ответ ab.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"b", "d", "a", "b"}, Dimmed: []int{2}, Pointers: &sets.Pointers{{Name: "l", Cell: 3}, {Name: "r", Cell: 3}}, Window: &[2]int{3, 3}},
							{Label: "не хватает", Cells: []any{1}},
							{Label: "лучшее", Cells: []any{"ab"}},
						}},
					},
				},
			},
		},
		{
			Title:         "Подсчёт окон",
			Summary:       "Чтобы посчитать хорошие Subarray, не выписывайте их. Для каждой правой границы r хорошие начала образуют отрезок: прибавьте его длину. «Ровно K» считаем как «не больше K» минус «не больше K − 1».",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "two-pointers", Chapter: 4}, {Set: "sliding-window", Chapter: 1}},
			Lesson:        lesson3,
			Tasks: []sets.Task{
				{
					URL:        "https://codeforces.com/problemset/problem/1840/C",
					Title:      "Ski Resort",
					Difficulty: "easy",
					Topics:     []string{"Array", "Math", "Sliding Window"},
					Note:       "Codeforces, рейтинг 1000. Для каждого дня r прибавляем max(0, L − k + 1), где L - число подходящих дней подряд, которые кончаются на r. Время: O(n) на набор, O(Σn) на весь вход. Память: O(1) дополнительно. Ответ до n(n + 1)/2 = 20 000 100 000, больше 32-битного целого (2³¹ − 1); в Python число растёт само. Для 0 3 −2 5 −4 −4 при k = 1 и q = 3 блоки из 3 и 2 дней дают 6 + 3 = 9. Перебор всех отрезков: O(n²).",
					Statement: `<p>Дима Ватрушин - учитель математики в школе. За хорошую работу его отправили в отпуск на <code>n</code> дней. Дима давно мечтает поехать на горнолыжный курорт, поэтому он хочет выделить несколько дней подряд и покататься на лыжах. Отпуск требует хорошей подготовки, поэтому Дима поедет только на <code>k</code> дней или больше.</p><p>Дан Array <code>a</code> с прогнозом погоды на курорте: в <code>i</code>-й день температура будет <code>a<sub>i</sub></code> градусов.</p><p>Дима родился в Сибири, поэтому он может поехать в отпуск, только если температура во все дни отпуска не поднимается выше <code>q</code> градусов.</p><p>К сожалению, Дима так увлёкся абстрактной алгеброй, что забыл, как считать. Он просит вас помочь ему и посчитать число способов выбрать даты отпуска на курорте.</p><h3>Входные данные</h3><p>В первой строке записано целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>): количество наборов входных данных.</p><p>Дальше идут описания наборов.</p><p>В первой строке набора записаны три целых числа <code>n</code>, <code>k</code>, <code>q</code> (<code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>, <code>1 ≤ k ≤ n</code>, <code>−10<sup>9</sup> ≤ q ≤ 10<sup>9</sup></code>): длина Array <code>a</code>, наименьшее число дней на курорте и наибольшая удобная для Димы температура.</p><p>Во второй строке набора записаны <code>n</code> целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, a<sub>3</sub>, ..., a<sub>n</sub></code> (<code>−10<sup>9</sup> ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code>): температура на курорте.</p><p>Сумма всех значений <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Выведите <code>t</code> целых чисел. Каждое число - ответ для своего набора: число способов, которыми Дима может выбрать даты отпуска на курорте.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>7
3 1 15
-5 0 -10
5 3 -33
8 12 9 0 5
4 3 12
12 12 10 15
4 1 -5
0 -1 2 5
5 5 0
3 -1 4 -5 -3
1 1 5
5
6 1 3
0 3 -2 5 -4 -4</pre><p><strong>Выходные данные:</strong></p><pre>6
0
1
0
0
1
9</pre><h3>Примечание</h3><p>В первом наборе примера Дима может поехать в любой день, поэтому ему подходят даты [1], [2], [3], [1, 2], [2, 3], [1, 2, 3].</p><p>Во втором и четвёртом наборах примера Дима не может поехать ни в какой день из-за высокой температуры, поэтому подходящих дат нет.</p><p>В третьем наборе примера Диме подходят только даты [1, 2, 3].</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>1 ≤ k ≤ n ≤ 2 · 10<sup>5</sup></code></li><li><code>−10<sup>9</sup> ≤ q, a<sub>i</sub> ≤ 10<sup>9</sup></code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 1 секунда на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "7\n3 1 15\n-5 0 -10\n5 3 -33\n8 12 9 0 5\n4 3 12\n12 12 10 15\n4 1 -5\n0 -1 2 5\n5 5 0\n3 -1 4 -5 -3\n1 1 5\n5\n6 1 3\n0 3 -2 5 -4 -4\n", Expected: text("6\n0\n1\n0\n0\n1\n9\n")},
						{Input: "1\n1 1 0\n0\n", Expected: text("1\n")},
						{Input: "1\n4 2 5\n5 5 5 5\n", Expected: text("6\n")},
						{Input: "1\n5 2 0\n0 0 1 0 0\n", Expected: text("2\n")},
						{Input: "1\n6 1 -1\n-1 -1 -1 -1 -1 -1\n", Expected: text("21\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/subarray-product-less-than-k/",
					Number:     number(713),
					Title:      "Subarray Product Less Than K",
					Difficulty: "medium",
					Topics:     []string{"Array", "Sliding Window"},
					Note:       "Окно хранит произведение; при конце r прибавляем r − l + 1. n = len(nums). Время: O(n): n умножений, не больше n делений. Память: O(1) дополнительно. При k ≤ 1 ответ 0. Для [10, 5, 2, 6] и k = 100 вклады 1, 2, 2, 3, ответ 8. Перебор начал: O(n²).",
					Statement: `<p>Дан Array целых чисел <code>nums</code> и целое число <code>k</code>.</p><p>Верните число непрерывных Subarray, в которых <strong>произведение</strong> всех элементов <strong>Subarray</strong> <strong>строго меньше</strong> <code>k</code>.</p><p>Метод класса <code>Solution</code>: <code>def numSubarrayProductLessThanK(self, nums: list[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [10,5,2,6], k = 100
<strong>Выход:</strong> 8
<strong>Пояснение:</strong> Произведение меньше 100 у 8 Subarray:
[10], [5], [2], [6], [10, 5], [5, 2], [2, 6], [5, 2, 6]
Subarray [10, 5, 2] не подходит: его произведение 100 не строго меньше k.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,2,3], k = 0
<strong>Выход:</strong> 0</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 3 · 10<sup>4</sup></code></li><li><code>1 ≤ nums[i] ≤ 1000</code></li><li><code>0 ≤ k ≤ 10<sup>6</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "numSubarrayProductLessThanK"}, Cases: []sets.TestCase{
						{Input: "[[10,5,2,6],100]", Expected: text("8")},
						{Input: "[[1,2,3],0]", Expected: text("0")},
						{Input: "[[1,1,1],1]", Expected: text("0")},
						{Input: "[[1,1,1],2]", Expected: text("6")},
						{Input: "[[1000],1000]", Expected: text("0")},
						{Input: "[[2,5,3,10],30]", Expected: text("6")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/number-of-substrings-containing-all-three-characters/",
					Number:     number(1358),
					Title:      "Number of Substrings Containing All Three Characters",
					Difficulty: "medium",
					Topics:     []string{"Hash Table", "String", "Sliding Window"},
					Note:       "Сжимаем окно, пока в нём есть a, b и c; после while прибавляем l. n = len(s). Время: O(n). Память: O(1): три счётчика. Для abcabc вклады 0, 0, 1, 2, 3, 4, ответ 10. Перебор начал: O(n²).",
					Statement: `<p>Дана строка <code>s</code>, в которой есть только символы <em>a</em>, <em>b</em> и <em>c</em>.</p><p>Верните число подстрок, в которых <strong>хотя бы</strong> по одному разу есть каждый из символов <em>a</em>, <em>b</em> и <em>c</em>.</p><p>Метод класса <code>Solution</code>: <code>def numberOfSubstrings(self, s: str) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> s = "abcabc"
<strong>Выход:</strong> 10
<strong>Пояснение:</strong> Хотя бы по одному разу символы a, b и c есть в подстроках "abc", "abca", "abcab", "abcabc", "bca", "bcab", "bcabc", "cab", "cabc" и "abc" (<strong>ещё раз</strong>).</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> s = "aaacb"
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Хотя бы по одному разу символы a, b и c есть в подстроках "aaacb", "aacb" и "acb".</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> s = "abc"
<strong>Выход:</strong> 1</pre><h3>Ограничения</h3><ul><li><code>3 ≤ s.length ≤ 5 · 10<sup>4</sup></code></li><li><code>s</code> состоит только из символов <code>'a'</code>, <code>'b'</code> и <code>'c'</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "numberOfSubstrings"}, Cases: []sets.TestCase{
						{Input: `["abcabc"]`, Expected: text("10")},
						{Input: `["aaacb"]`, Expected: text("3")},
						{Input: `["abc"]`, Expected: text("1")},
						{Input: `["aaa"]`, Expected: text("0")},
						{Input: `["cccbbbaaa"]`, Expected: text("9")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1736/C1",
					Title:      "Good Subarrays (Easy Version)",
					Difficulty: "medium",
					Topics:     []string{"Array", "Sliding Window"},
					Note:       "Codeforces, рейтинг 1300. Задача сложнее других задач главы. Элемент a[r] запрещает начала левее r − a[r] + 1: l = max(l, r − a[r] + 1), прибавляем r − l + 1. Время: O(n) на набор, O(Σn) на весь вход. Память: O(1) дополнительно. Ответ до n(n + 1)/2. Для 2 1 4 3 вклады 1, 1, 2, 3, ответ 7. Перебор отрезков: O(n²).",
					Statement: `<p>Это простая версия задачи. В этой версии нет запросов, и во входе несколько наборов.</p><p>Array <code>b</code> длины <code>m</code> называется хорошим, если для всех <code>i</code> его <code>i</code>-й элемент не меньше <code>i</code>. Другими словами, <code>b</code> хороший тогда и только тогда, когда <code>b<sub>i</sub> ≥ i</code> для всех <code>i</code> (<code>1 ≤ i ≤ m</code>).</p><p>Дан Array <code>a</code> из <code>n</code> целых положительных чисел. Найдите число пар номеров <code>(l, r)</code>, где <code>1 ≤ l ≤ r ≤ n</code>, для которых Array <code>[a<sub>l</sub>, a<sub>l+1</sub>, ..., a<sub>r</sub>]</code> хороший.</p><h3>Входные данные</h3><p>Каждый тест содержит несколько наборов входных данных. В первой строке записано число наборов <code>t</code> (<code>1 ≤ t ≤ 2 · 10<sup>5</sup></code>). Дальше идут описания наборов.</p><p>В первой строке набора записано целое число <code>n</code> (<code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>): длина Array <code>a</code>.</p><p>Во второй строке набора записаны <code>n</code> целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> через пробел (<code>1 ≤ a<sub>i</sub> ≤ n</code>): Array <code>a</code>.</p><p>Гарантируется, что сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите число подходящих пар номеров.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3
3
1 2 3
3
1 1 1
4
2 1 4 3</pre><p><strong>Выходные данные:</strong></p><pre>6
3
7</pre><h3>Примечание</h3><p>В первом наборе все Subarray Array <code>a</code> хорошие, поэтому подходят все пары.</p><p>Во втором наборе подходят пары <code>(1, 1)</code>, <code>(2, 2)</code> и <code>(3, 3)</code>. Например, при <code>(l, r) = (1, 2)</code> Array <code>b = [1, 1]</code> не хороший, потому что <code>b<sub>2</sub> &lt; 2</code>.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 2 · 10<sup>5</sup></code></li><li><code>1 ≤ n ≤ 2 · 10<sup>5</sup></code></li><li><code>1 ≤ a<sub>i</sub> ≤ n</code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 1 секунда на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "3\n3\n1 2 3\n3\n1 1 1\n4\n2 1 4 3\n", Expected: text("6\n3\n7\n")},
						{Input: "1\n1\n1\n", Expected: text("1\n")},
						{Input: "1\n5\n5 5 5 5 5\n", Expected: text("15\n")},
						{Input: "1\n5\n1 2 1 2 3\n", Expected: text("9\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/subarrays-with-k-different-integers/",
					Number:     number(992),
					Title:      "Subarrays with K Different Integers",
					Difficulty: "hard",
					Topics:     []string{"Array", "Hash Table", "Sliding Window", "Counting"},
					Note:       "Ровно k = не больше k минус не больше k − 1; каждый проход прибавляет r − l + 1. n = len(nums). Время: в среднем O(n), два прохода. Память: O(min(n, k + 1)) ключей dict. Для [1, 2, 1, 2, 3] и k = 2 получаем 12 − 5 = 7. Перебор начал с set: O(n²).",
					Statement: `<p>Дан Array целых чисел <code>nums</code> и целое число <code>k</code>. Верните <em>число <strong>хороших Subarray</strong> Array</em> <code>nums</code>.</p><p><strong>Хороший Array</strong> - это Array, в котором ровно <code>k</code> разных целых чисел.</p><ul><li>Например, в <code>[1,2,3,1,2]</code> есть <code>3</code> разных целых числа: <code>1</code>, <code>2</code> и <code>3</code>.</li></ul><p><strong>Subarray</strong> - это <strong>непрерывная</strong> часть Array.</p><p>Метод класса <code>Solution</code>: <code>def subarraysWithKDistinct(self, nums: list[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,1,2,3], k = 2
<strong>Выход:</strong> 7
<strong>Пояснение:</strong> Ровно 2 разных целых числа есть в Subarray [1,2], [2,1], [1,2], [2,3], [1,2,1], [2,1,2], [1,2,1,2]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,2,1,3,4], k = 3
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Ровно 3 разных целых числа есть в Subarray [1,2,1,3], [2,1,3], [1,3,4].</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 2 · 10<sup>4</sup></code></li><li><code>1 ≤ nums[i], k ≤ nums.length</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "subarraysWithKDistinct"}, Cases: []sets.TestCase{
						{Input: "[[1,2,1,2,3],2]", Expected: text("7")},
						{Input: "[[1,2,1,3,4],3]", Expected: text("3")},
						{Input: "[[1],1]", Expected: text("1")},
						{Input: "[[1,1,1],1]", Expected: text("6")},
						{Input: "[[1,2,3],3]", Expected: text("1")},
						{Input: "[[1,2,1,2],3]", Expected: text("0")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:     "sw3-why",
					Type:   "choice",
					Prompt: "Пусть [l, r] это самое длинное хорошее окно с правым концом r, и любая часть хорошего окна тоже хорошая. Почему при подсчёте всех хороших Subarray на шаге r к ответу прибавляют r − l + 1?",
					Options: []string{
						"Хороши все окна [i, r] с началом i от l до r включительно, и их ровно r − l + 1",
						"Это длина самого длинного окна с концом r, а более короткие уже учтены раньше",
						"Столько хороших окон начинается в индексе l и тянется вправо от l до r",
						"На каждом шаге прибавляем размер окна, чтобы в итоге найти наибольшую длину",
					},
					Answer:  0,
					Explain: "1. Каждый Subarray имеет ровно один правый конец r, поэтому подсчёт по правому концу учитывает каждый хороший Subarray ровно один раз. 2. Так как любая часть хорошего окна [l, r] тоже хорошая, подходит каждое начало i от l до r включительно, а начала меньше l уже дали плохое окно. 3. По формуле числа целых значений от l до r включительно подходящих начал ровно r − l + 1.",
					OptionExplains: []string{
						"",
						"Окна с правым концом r не могли быть посчитаны на шагах r′ < r, потому что до индекса r эти окна ещё не заканчивались. На шаге r нужно посчитать все хорошие окна именно с концом r.",
						"Окна [l, j] при j от l до r имеют разные правые концы: если прибавлять их на каждом шаге r, старые окна вроде [0, 0] будут посчитаны по многу раз.",
						"Прибавление r − l + 1 к счётчику считает общее количество хороших Subarray, тогда как наибольшую длину ищут операцией max.",
					},
				},
				{
					ID:      "sw3-product",
					Type:    "short",
					Prompt:  "Дан Array nums = [3, 1, 2] из положительных целых чисел. Сколько непустых Subarray имеют произведение элементов строго меньше k = 6?",
					Answer:  "5",
					Explain: "1. На шаге r = 0 окно [3] имеет произведение 3 < 6 (l = 0): вклад 0 − 0 + 1 = 1 ([3]). 2. На шаге r = 1 окно [3, 1] имеет произведение 3 < 6 (l = 0): вклад 1 − 0 + 1 = 2 ([3, 1], [1]). 3. На шаге r = 2 произведение [3, 1, 2] равно 6 ≥ 6; убираем 3 (l = 1), окно [1, 2] имеет произведение 2 < 6: вклад 2 − 1 + 1 = 2 ([1, 2], [2]). 4. Сумма вкладов 1 + 2 + 2 = 5.",
					CommonMistakes: map[string]string{
						"6": "6 получается, если проверять условие ≤ k вместо строго < k: у всего Subarray [3, 1, 2] произведение равно ровно 6, и оно не строго меньше 6.",
						"3": "3 это только одноэлементные Subarray ([3], [1], [2]) или подсчёт по одному окну на каждый шаг r без учёта вложенных отрезков.",
						"4": "4 получается, если пропустить один из отрезков [3, 1] или [1, 2], либо на шаге r = 2 прибавить r − l = 1 вместо r − l + 1.",
						"2": "2 это вклад только последнего шага r = 2 ([1, 2] и [2]) без вкладов шагов r = 0 и r = 1.",
					},
					WrongHint: "Посчитайте вклад r − l + 1 для каждого правого конца r = 0, 1, 2 отдельно (или уберите из 6 всех Subarray те, у которых произведение ≥ 6).",
				},
				{
					ID:       "sw3-product-guard",
					Type:     "code",
					Prompt:   "При подсчёте Subarray с произведением меньше k в условии цикла while забыли проверку l <= r. Что сделает эта функция при вызове с nums = [10, 5, 2, 6] и k = 1?",
					Language: "python",
					Code: `def count_subarrays(nums, k):
    prod = 1
    l = 0
    res = 0
    for r in range(len(nums)):
        prod *= nums[r]
        while prod >= k:
            prod //= nums[l]
            l += 1
        res += r - l + 1
    return res`,
					Options: []string{
						"Вернёт верный ответ 0",
						"Упадёт с ошибкой IndexError, потому что l дойдёт до len(nums)",
						"Застрянет в бесконечном цикле while",
						"Вернёт неверный ответ 2, потому что prod обнулится и l уйдёт правее r",
					},
					Answer:  3,
					Explain: "1. На шаге r = 0 имеем prod = 10 ≥ 1: первый проход while делит 10 // 10 = 1 и ставит l = 1 > r. 2. Так как 1 ≥ 1 всё ещё верно, while срабатывает второй раз без защиты l ≤ r: целочисленное деление prod = 1 // nums[1] = 1 // 5 даёт 0, а l = 2. 3. Теперь prod = 0 < 1, цикл while останавливается (и остаётся prod = 0 на всех шагах r = 1, 2, 3), поэтому res накапливает (0 − 2 + 1) + (1 − 2 + 1) + (2 − 2 + 1) + (3 − 2 + 1) = −1 + 0 + 1 + 2 = 2 вместо 0.",
					OptionExplains: []string{
						"Верный ответ 0 получается только при наличии проверки l <= r, которая не даёт l уйти дальше r + 1.",
						"На [10, 5, 2, 6] при k = 1 ошибка IndexError не успевает возникнуть: деление 1 // 5 обнуляет prod на l = 1 и останавливает while (а вот при k = 0 условие 0 >= 0 действительно привело бы к IndexError).",
						"Указатель l растёт на каждом шаге while, а при k = 1 после деления 1 // 5 значение prod становится 0 < 1 и прерывает цикл.",
						"",
					},
				},
				{
					ID:      "sw3-ski",
					Type:    "short",
					Prompt:  "Дан Array температур a = [1, 2, 3, 9, 1, 1]. Нужно выбрать непрерывный отрезок из не менее чем k = 2 дней, где температура каждого дня ≤ q = 3. Сколько существует таких отрезков?",
					Answer:  "4",
					Explain: "1. Подходящие дни (≤ 3) образуют два блока: [1, 2, 3] длины 3 и [1, 1] длины 2. 2. Если серия подходящих дней до индекса r имеет длину L, то для отпуска длины не меньше k подходят L − k + 1 начал при L ≥ k и 0 при L < k, то есть max(0, L − k + 1). 3. Первый блок даёт при L = 1, 2, 3 вклады 0 + 1 + 2 = 3 ([1, 2], [1, 2, 3], [2, 3]). 4. Второй блок при L = 1, 2 даёт 0 + 1 = 1 ([1, 1]). Всего 3 + 1 = 4.",
					CommonMistakes: map[string]string{
						"9": "9 получается, если не учитывать условие «не менее k = 2 дней»: тогда к 4 длинным отрезкам прибавляются 5 отрезков из одного дня.",
						"3": "3 это число подходящих отрезков только в первом блоке [1, 2, 3], без отрезка [1, 1] во втором блоке.",
						"2": "2 это число блоков подходящих дней ([1, 2, 3] и [1, 1]), но внутри первого блока сразу 3 разных отрезка длины ≥ 2.",
						"5": "5 это количество всех отдельных подходящих дней в Array, а не отрезков длины не меньше 2.",
					},
					WrongHint: "Разбейте дни с a[r] ≤ 3 на непрерывные блоки и на каждом дне прибавьте max(0, L − k + 1), где L это текущая длина серии подходящих дней.",
				},
				{
					ID:       "sw3-bound",
					Type:     "code",
					Prompt:   "Subarray из положительных чисел называют хорошим, если каждый его элемент на месте i (места в Subarray считаются с 1) не меньше i. Что поставить вместо ___ для подсчёта всех хороших Subarray?",
					Language: "python",
					Code: `l = 0
res = 0
for r in range(len(a)):
    l = max(l, ___)
    res += r - l + 1`,
					Options: []string{"r - a[r] + 1", "r - a[r]", "r - a[r] + 2", "a[r] - r"},
					Answer:  0,
					Explain: "1. В окне [l, r] элемент a[r] стоит на месте с номером r − l + 1 (считая от 1). 2. Условие a[r] ≥ r − l + 1 переносим как l ≥ r − a[r] + 1. 3. Поскольку это условие должно выполняться для всех элементов окна, левая граница должна быть не меньше максимума границ: l = max(l, r - a[r] + 1). 4. Проверка на a = [1, 1]: при r = 1 граница l = max(0, 1 − 1 + 1) = 1, запрещая плохое окно [1, 1].",
					OptionExplains: []string{
						"",
						"Граница r − a[r] сдвинута на 1 влево: на a = [1, 1] при r = 1 она даст 1 − 1 = 0, оставит l = 0 и ошибочно засчитает плохое окно [1, 1] (второй элемент 1 < 2).",
						"Граница r − a[r] + 2 сдвинута на 1 вправо и запрещает даже верные окна: на a = [2, 2] при r = 1 она поставит l = 1 − 2 + 2 = 1 и пропустит хорошее окно [2, 2].",
						"Выражение a[r] − r перепутало знаки: на a = [1, 1] при r = 0 оно даст 1 − 0 = 1, поставив l = 1 > r = 0, и пропустит окно [1].",
					},
				},
				{
					ID:       "sw3-at-least",
					Type:     "code",
					Prompt:   `Код считает количество подстрок в строке s из букв "a", "b", "c", в которых есть хотя бы по одной букве каждого вида. Что поставить вместо ___?`,
					Language: "python",
					Code: `cnt = {"a": 0, "b": 0, "c": 0}
l = 0
res = 0
for r, ch in enumerate(s):
    cnt[ch] += 1
    while cnt["a"] > 0 and cnt["b"] > 0 and cnt["c"] > 0:
        cnt[s[l]] -= 1
        l += 1
    res += ___`,
					Options: []string{"r - l + 1", "l", "l + 1", "r - l"},
					Answer:  1,
					Explain: `1. Цикл while сжимает окно, пока в нём есть все три буквы; после остановки while окно [l, r] уже плохое (не хватает хотя бы одной буквы). 2. Все начала i правее l − 1 (от l до r) дают части плохого окна [l, r] и тоже плохие. 3. Напротив, индекс l − 1 был убран из хорошего окна, значит [l − 1, r] и каждое расширяющее его окно [i, r] с началом i от 0 до l − 1 содержат все три буквы. 4. Начал от 0 до l − 1 включительно ровно (l − 1) − 0 + 1 = l (для s = "abc" на шаге r = 2 имеем l = 1, ответ 1).`,
					OptionExplains: []string{
						`После while окно [l, r] плохое, поэтому r − l + 1 считает плохие окна вместо хороших: для s = "abc" получится 1 + 2 + 2 = 5 вместо 1.`,
						"",
						`Выражение l + 1 добавляет лишнее несуществующее начало (уже на шагах r = 0 и r = 1 при l = 0 оно прибавит по 1 и даст 4 на "abc").`,
						`Разность r − l на шаге r = 1 для s = "abc" при l = 0 прибавит 1 − 0 = 1 для плохой подстроки "ab" и вернёт 2 вместо 1.`,
					},
				},
				{
					ID:     "sw3-part",
					Type:   "choice",
					Prompt: "Для nums = [1, 2, 1] и K = 2 окно [0, 2] содержит ровно 2 разных числа, а его часть [2, 2] (только число 1) содержит 1 разное число. Почему здесь нельзя за один проход прибавлять r − l + 1, а считают atMost(K) − atMost(K − 1)?",
					Options: []string{
						"Часть окна с «ровно K» может иметь меньше K чисел, а окна «не больше K» делятся на «ровно K» и «не больше K − 1»",
						"При сдвиге r вправо окно [1, 2] тоже теряет уникальные числа и становится плохим",
						"Формула r − l + 1 верна только для суммы и произведения, а для словаря dict не работает",
						"Один проход при len(cnt) > K пропускает все окна с повторяющимися числами",
					},
					Answer:  0,
					Explain: "1. Прямое прибавление r − l + 1 требует, чтобы любая часть хорошего окна [l, r] тоже была хорошей; для «ровно K» это ложно, так как часть [2, 2] = [1] содержит меньше K разных чисел. 2. Зато условие «не больше m разных чисел» сохраняется для любой части, поэтому atMost(m) верно считает такие окна через r − l + 1. 3. Каждое окно с не больше чем K разными числами имеет либо ровно K разных чисел, либо не больше K − 1, и никогда оба сразу: exact(K) = atMost(K) − atMost(K − 1).",
					OptionExplains: []string{
						"",
						"Окно [1, 2] = [2, 1] содержит ровно 2 разных числа, оно как раз хорошее; нарушает условие лишь короткая часть [1].",
						"Функция atMost(K) как раз использует словарь dict и прибавляет r − l + 1 на каждом шаге; проблема не в dict, а в условии «ровно K».",
						"Один проход со сжатием при len(cnt) > K не пропускает окна, а наоборот считает лишние окна с менее чем K разными числами (6 вместо 3 для [1, 2, 1]).",
					},
				},
				{
					ID:      "sw3-exact",
					Type:    "short",
					Prompt:  "Дан Array nums = [1, 2, 2, 1]. Сколько в нём непустых Subarray, которые содержат ровно K = 2 разных числа?",
					Answer:  "5",
					Explain: "1. Всего в Array длины 4 ровно 4 · 5 / 2 = 10 непустых Subarray, и в каждом из них 1 или 2 разных числа, поэтому atMost(2) = 10. 2. Посчитаем окна, где не больше 1 разного числа (atMost(1)): это [1], [2], [2], [2, 2] и [1], всего 5 окон. 3. Вычтем: exact(2) = atMost(2) − atMost(1) = 10 − 5 = 5 (это [1, 2], [1, 2, 2], [1, 2, 2, 1], [2, 1] и [2, 2, 1]).",
					CommonMistakes: map[string]string{
						"10": "10 это только результат первого прохода atMost(2) (все непустые Subarray), из него забыли вычесть atMost(1) = 5.",
						"6":  "6 получается, если в atMost(1) посчитать только 4 одиночных элемента и забыть отрезок [2, 2]: 10 − 4 = 6.",
						"4":  "4 получается, если потерять один из пяти подходящих отрезков (например, всё окно [1, 2, 2, 1]).",
						"2":  "2 это только соседние пары [1, 2] и [2, 1] длины 2, но условие «ровно 2 разных числа» разрешает повторы внутри окна.",
					},
					WrongHint: "Посчитайте число окон с не больше 2 разными числами (atMost(2)) и вычтите число окон с не больше 1 разным числом (atMost(1)).",
				},
			},
			Links: []sets.Link{
				{Title: "Подсчёт окон: Subarray с произведением меньше k", URL: "https://www.geeksforgeeks.org/dsa/number-subarrays-product-less-k/", Source: "GeeksforGeeks (англ.)"},
				{Title: "Ровно K разных: разность двух подсчётов", URL: "https://www.geeksforgeeks.org/dsa/count-of-subarrays-having-exactly-k-distinct-elements/", Source: "GeeksforGeeks (англ.)"},
				{Title: "Subarrays with K Different Integers", URL: "https://takeuforward.org/blogs/data-structure-and-algorithm/subarrays-with-k-different-integers", Source: "takeUforward (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "sw3-count",
					Title: "Окна с концом r: nums = [10, 5, 2, 6], k = 100",
					Frames: []sets.FigureFrame{
						{Caption: "r = 0: окно [10], произведение 10 < 100. Прибавили 1.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{10, 5, 2, 6}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "l", Cell: 0}, {Name: "r", Cell: 0}}, Window: &[2]int{0, 0}},
							{Label: "произведение", Cells: []any{10}},
							{Label: "прибавили", Cells: []any{1}},
							{Label: "ответ", Cells: []any{1}},
						}},
						{Caption: "r = 1: произведение 50. Хорошие окна [5] и [10, 5]: прибавили 2.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{10, 5, 2, 6}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "l", Cell: 0}, {Name: "r", Cell: 1}}, Window: &[2]int{0, 1}},
							{Label: "произведение", Cells: []any{50}},
							{Label: "прибавили", Cells: []any{2}},
							{Label: "ответ", Cells: []any{3}},
						}},
						{Caption: "r = 2: произведение 100 не меньше k. Убрали 10, l = 1. Окна [2] и [5, 2]: прибавили 2.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{10, 5, 2, 6}, Marked: []int{2}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 2}}, Window: &[2]int{1, 2}},
							{Label: "произведение", Cells: []any{10}},
							{Label: "прибавили", Cells: []any{2}},
							{Label: "ответ", Cells: []any{5}},
						}},
						{Caption: "r = 3: произведение 60. Окна [6], [2, 6], [5, 2, 6]: прибавили 3. Ответ 8.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{10, 5, 2, 6}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 3}}, Window: &[2]int{1, 3}},
							{Label: "произведение", Cells: []any{60}},
							{Label: "прибавили", Cells: []any{3}},
							{Label: "ответ", Cells: []any{8}},
						}},
					},
				},
				{
					ID:    "sw3-at-least",
					Title: "Хотя бы по одной букве: s = \"abcabc\"",
					Frames: []sets.FigureFrame{
						{Caption: "r = 2: окно abc хорошее, while убирает a, l = 1. Хорошее начало одно: 0. Прибавили 1.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"a", "b", "c", "a", "b", "c"}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 2}}, Window: &[2]int{1, 2}},
							{Label: "a b c", Cells: []any{0, 1, 1}},
							{Label: "прибавили", Cells: []any{1}},
							{Label: "ответ", Cells: []any{1}},
						}},
						{Caption: "r = 3: while убирает b, l = 2. Хорошие начала 0 и 1. Прибавили 2.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"a", "b", "c", "a", "b", "c"}, Marked: []int{0, 1}, Pointers: &sets.Pointers{{Name: "l", Cell: 2}, {Name: "r", Cell: 3}}, Window: &[2]int{2, 3}},
							{Label: "a b c", Cells: []any{1, 0, 1}},
							{Label: "прибавили", Cells: []any{2}},
							{Label: "ответ", Cells: []any{3}},
						}},
						{Caption: "r = 4: while убирает c, l = 3. Хорошие начала 0, 1, 2. Прибавили 3.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"a", "b", "c", "a", "b", "c"}, Marked: []int{0, 1, 2}, Pointers: &sets.Pointers{{Name: "l", Cell: 3}, {Name: "r", Cell: 4}}, Window: &[2]int{3, 4}},
							{Label: "a b c", Cells: []any{1, 1, 0}},
							{Label: "прибавили", Cells: []any{3}},
							{Label: "ответ", Cells: []any{6}},
						}},
						{Caption: "r = 5: while убирает a, l = 4. Прибавили 4. Ответ 1 + 2 + 3 + 4 = 10.", Rows: []sets.FigureRow{
							{Label: "s", Cells: []any{"a", "b", "c", "a", "b", "c"}, Marked: []int{0, 1, 2, 3}, Pointers: &sets.Pointers{{Name: "l", Cell: 4}, {Name: "r", Cell: 5}}, Window: &[2]int{4, 5}},
							{Label: "a b c", Cells: []any{0, 1, 1}},
							{Label: "прибавили", Cells: []any{4}},
							{Label: "ответ", Cells: []any{10}},
						}},
					},
				},
				{
					ID:    "sw3-exact",
					Title: "Ровно 2 разных: nums = [1, 2, 1, 2, 3]",
					Frames: []sets.FigureFrame{
						{Caption: "r = 0: оба окна [1]. Прибавили 1 и 1, разность 0.", Rows: []sets.FigureRow{
							{Label: "не больше 2", Cells: []any{1, 2, 1, 2, 3}, Marked: []int{0}, Window: &[2]int{0, 0}},
							{Label: "не больше 1", Cells: []any{1, 2, 1, 2, 3}, Marked: []int{0}, Window: &[2]int{0, 0}},
							{Label: "суммы", Cells: []any{1, 1}},
							{Label: "ровно 2", Cells: []any{0}},
						}},
						{Caption: "r = 1: окно [1, 2] даёт 2, окно [2] даёт 1. Разность сумм 3 − 2 = 1.", Rows: []sets.FigureRow{
							{Label: "не больше 2", Cells: []any{1, 2, 1, 2, 3}, Marked: []int{1}, Window: &[2]int{0, 1}},
							{Label: "не больше 1", Cells: []any{1, 2, 1, 2, 3}, Marked: []int{1}, Dimmed: []int{0}, Window: &[2]int{1, 1}},
							{Label: "суммы", Cells: []any{3, 2}},
							{Label: "ровно 2", Cells: []any{1}},
						}},
						{Caption: "r = 2: прибавили 3 и 1. Суммы 6 и 3.", Rows: []sets.FigureRow{
							{Label: "не больше 2", Cells: []any{1, 2, 1, 2, 3}, Marked: []int{2}, Window: &[2]int{0, 2}},
							{Label: "не больше 1", Cells: []any{1, 2, 1, 2, 3}, Marked: []int{2}, Dimmed: []int{1}, Window: &[2]int{2, 2}},
							{Label: "суммы", Cells: []any{6, 3}},
							{Label: "ровно 2", Cells: []any{3}},
						}},
						{Caption: "r = 3: прибавили 4 и 1. Суммы 10 и 4.", Rows: []sets.FigureRow{
							{Label: "не больше 2", Cells: []any{1, 2, 1, 2, 3}, Marked: []int{3}, Window: &[2]int{0, 3}},
							{Label: "не больше 1", Cells: []any{1, 2, 1, 2, 3}, Marked: []int{3}, Dimmed: []int{2}, Window: &[2]int{3, 3}},
							{Label: "суммы", Cells: []any{10, 4}},
							{Label: "ровно 2", Cells: []any{6}},
						}},
						{Caption: "r = 4: число 3 даёт третье разное значение, первое окно сжимается до номера 3. Прибавили 2 и 1. Ответ 12 − 5 = 7.", Rows: []sets.FigureRow{
							{Label: "не больше 2", Cells: []any{1, 2, 1, 2, 3}, Marked: []int{4}, Dimmed: []int{0, 1, 2}, Window: &[2]int{3, 4}},
							{Label: "не больше 1", Cells: []any{1, 2, 1, 2, 3}, Marked: []int{4}, Dimmed: []int{3}, Window: &[2]int{4, 4}},
							{Label: "суммы", Cells: []any{12, 5}},
							{Label: "ровно 2", Cells: []any{7}},
						}},
					},
				},
			},
		},
	},
}
