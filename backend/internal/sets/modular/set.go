// Package modular is the learning set "Modular Arithmetic".
package modular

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

//go:embed chapter4.html
var lesson4 string

func number(value int64) *int64 { return &value }

func text(value string) *string { return &value }

// Set is the content of the learning set.
var Set = sets.LearningSet{
	Slug:    "modular-arithmetic",
	Title:   "Modular Arithmetic",
	Group:   "Остатки",
	Summary: "Остаток от деления помогает работать с огромными числами. Вы считаете суммы и произведения по модулю, возводите в степень через Binary Exponentiation, делите через обратный элемент и считаете Combinations по модулю через Pascal's Triangle, таблицы Factorial и Stars and Bars. Для каждого решения считаете операции и дополнительную память.",
	Topics:  []string{"Math", "Number Theory", "Hash Table", "Prefix Sum", "Combinatorics"},
	Chapters: []sets.Chapter{
		{
			Title:         "Остатки и классы остатков",
			Summary:       "Python % с отрицательными числами, остаток суммы и произведения, последние цифры. Числа с равным остатком образуют класс: по классам считаем пары и Subarray с суммой, кратной k.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "prefix-sums", Chapter: 1}, {Set: "prefix-sums", Chapter: 2}},
			Lesson:        lesson1,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/binary-prefix-divisible-by-5/",
					Number:     number(1018),
					Title:      "Binary Prefix Divisible By 5",
					Difficulty: "easy",
					Topics:     []string{"Array", "Bit Manipulation", "Math"},
					Note:       "Храните только r = x % 5: новый бит даёт r = (2r + bit) % 5. n - длина nums. Время: O(n), один проход, все числа меньше 10. Память: O(1) дополнительной, ответ - n значений bool, O(n). Для [1, 0, 1, 0]: r = 1, 2, 0, 0. Полное число x растёт до n двоичных цифр: каждый шаг тогда стоит O(n) работы с цифрами, всего O(n²).",
					Statement: `<p>Дан Array <code>nums</code> из нулей и единиц. Номера элементов в нём <strong>начинаются с 0</strong>.</p><p>Обозначим через <code>x<sub>i</sub></code> число, двоичная запись которого - Subarray <code>nums[0..i]</code> (старший бит слева, младший справа).</p><ul><li>Например, если <code>nums = [1,0,1]</code>, то <code>x<sub>0</sub> = 1</code>, <code>x<sub>1</sub> = 2</code> и <code>x<sub>2</sub> = 5</code>.</li></ul><p>Верните Array значений bool <code>answer</code>, где <code>answer[i]</code> равно <code>True</code>, если <code>x<sub>i</sub></code> делится на <code>5</code>.</p><p>Метод класса <code>Solution</code>: <code>def prefixesDivBy5(self, nums: list[int]) -&gt; list[bool]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [0,1,1]
<strong>Выход:</strong> [True,False,False]
<strong>Пояснение:</strong> двоичные записи входных чисел 0, 01 и 011, в десятичной записи это 0, 1 и 3.
Только первое число делится на 5, поэтому только answer[0] равно True.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,1,1]
<strong>Выход:</strong> [False,False,False]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>nums[i]</code> равно <code>0</code> или <code>1</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "prefixesDivBy5"}, Cases: []sets.TestCase{
						{Input: "[[0,1,1]]", Expected: text("[True,False,False]")},
						{Input: "[[1,1,1]]", Expected: text("[False,False,False]")},
						{Input: "[[1,0,1,0]]", Expected: text("[False,False,True,True]")},
						{Input: "[[0]]", Expected: text("[True]")},
						{Input: "[[1,1,1,1,0,1,1,1,1,0]]", Expected: text("[False,False,False,True,True,False,False,False,True,True]")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1490/B",
					Title:      "Balanced Remainders",
					Difficulty: "easy",
					Topics:     []string{"Math", "Counting", "Greedy"},
					Note:       "Codeforces, рейтинг 1000. Ход +1 переводит число в следующий класс остатков: 0 → 1 → 2 → 0. Посчитайте c0, c1, c2 и переносите излишек класса в следующий класс, пока все счётчики не станут n/3. Излишек extra = c_r − n/3 обязан уйти из класса r, и перенос на один шаг в следующий класс никогда не проигрывает длинному обходу по кругу. n - длина набора. Время: O(n) на подсчёт и O(1) на переносы. Память: O(1) дополнительной, три счётчика. Для [0, 0, 0]: c = (3, 0, 0), два числа переходят в класс 1, одно из них дальше в класс 2, ответ 2 + 1 = 3. Simulation по одному ходу с пересчётом всех остатков стоит O(n) на ход и до O(n²) всего.",
					Statement: `<p>Дано число <code>n</code>, которое делится на <code>3</code>, и Array <code>a[1..n]</code>. За один ход можно увеличить любой элемент Array на единицу. Точнее: вы выбираете номер <code>i</code> (<code>1 ≤ i ≤ n</code>) и заменяете <code>a<sub>i</sub></code> на <code>a<sub>i</sub> + 1</code>. Один и тот же номер <code>i</code> можно выбирать в разных ходах несколько раз.</p><p>Обозначим через <code>c<sub>0</sub></code>, <code>c<sub>1</sub></code> и <code>c<sub>2</sub></code> количество чисел Array <code>a</code>, которые дают остаток <code>0</code>, <code>1</code> и <code>2</code> при делении на <code>3</code>. Скажем, что у Array <code>a</code> <strong>сбалансированные остатки</strong>, если числа <code>c<sub>0</sub></code>, <code>c<sub>1</sub></code> и <code>c<sub>2</sub></code> равны.</p><p>Например, если <code>n = 6</code> и <code>a = [0, 2, 5, 5, 4, 8]</code>, возможны такие ходы:</p><ul><li>сначала <code>c<sub>0</sub> = 1</code>, <code>c<sub>1</sub> = 1</code> и <code>c<sub>2</sub> = 4</code>, эти числа не равны. Увеличим <code>a<sub>3</sub></code>, теперь <code>a = [0, 2, 6, 5, 4, 8]</code>;</li><li><code>c<sub>0</sub> = 2</code>, <code>c<sub>1</sub> = 1</code> и <code>c<sub>2</sub> = 3</code>, эти числа не равны. Увеличим <code>a<sub>6</sub></code>, теперь <code>a = [0, 2, 6, 5, 4, 9]</code>;</li><li><code>c<sub>0</sub> = 3</code>, <code>c<sub>1</sub> = 1</code> и <code>c<sub>2</sub> = 2</code>, эти числа не равны. Увеличим <code>a<sub>1</sub></code>, теперь <code>a = [1, 2, 6, 5, 4, 9]</code>;</li><li><code>c<sub>0</sub> = 2</code>, <code>c<sub>1</sub> = 2</code> и <code>c<sub>2</sub> = 2</code>, эти числа равны. Значит, у Array <code>a</code> сбалансированные остатки.</li></ul><p>Найдите наименьшее число ходов, после которых у Array <code>a</code> будут сбалансированные остатки.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>). Дальше идут <code>t</code> наборов входных данных.</p><p>В первой строке набора записано одно целое число <code>n</code> (<code>3 ≤ n ≤ 3 · 10<sup>4</sup></code>): длина Array <code>a</code>. Гарантируется, что <code>n</code> делится на <code>3</code>.</p><p>В следующей строке записаны <code>n</code> целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> (<code>0 ≤ a<sub>i</sub> ≤ 100</code>).</p><p>Гарантируется, что сумма <code>n</code> по всем наборам не больше <code>150 000</code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите одно целое число: наименьшее число ходов, после которых у Array <code>a</code> будут сбалансированные остатки.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>4
6
0 2 5 5 4 8
6
2 0 2 1 0 0
9
7 1 3 4 2 10 3 9 6
6
0 1 2 3 4 5</pre><p><strong>Выходные данные:</strong></p><pre>3
1
3
0</pre><h3>Примечание</h3><p>Первый набор разобран в условии.</p><p>Во втором наборе нужен один ход для <code>i = 2</code>.</p><p>В третьем наборе нужны три хода:</p><ul><li>первый ход: <code>i = 9</code>;</li><li>второй ход: <code>i = 9</code>;</li><li>третий ход: <code>i = 2</code>.</li></ul><p>В четвёртом наборе числа <code>c<sub>0</sub></code>, <code>c<sub>1</sub></code> и <code>c<sub>2</sub></code> равны с самого начала, поэтому у Array <code>a</code> уже сбалансированные остатки.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>3 ≤ n ≤ 3 · 10<sup>4</sup></code>, <code>n</code> делится на 3</li><li><code>0 ≤ a<sub>i</sub> ≤ 100</code></li><li>сумма <code>n</code> по всем наборам не больше <code>150 000</code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `4
6
0 2 5 5 4 8
6
2 0 2 1 0 0
9
7 1 3 4 2 10 3 9 6
6
0 1 2 3 4 5
`, Expected: text(`3
1
3
0
`)},
						{Input: `2
3
0 0 0
3
2 2 2
`, Expected: text(`3
3
`)},
						{Input: `1
6
1 1 1 1 1 1
`, Expected: text(`6
`)},
						{Input: `1
6
0 3 6 2 5 8
`, Expected: text(`3
`)},
						{Input: `1
3
100 100 99
`, Expected: text(`1
`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/check-if-array-pairs-are-divisible-by-k/",
					Number:     number(1497),
					Title:      "Check If Array Pairs Are Divisible by k",
					Difficulty: "medium",
					Topics:     []string{"Array", "Hash Table", "Counting", "Math"},
					Note:       "Число с остатком r нужно соединить с числом с остатком (k − r) % k. Нужны равные cnt[r] и cnt[k − r], чётный cnt[0], а при чётном k ещё чётный cnt[k/2]: это и необходимо (каждый класс соединяется только со своим парным, а 0 и k/2 внутри себя), и достаточно (соединяем классы в любом порядке). Проверка: для [1, 3, 2, 2, 4, 8], k = 4 счётчики [2, 1, 2, 1], ответ True. n - длина arr. Время: O(n + k): создание cnt и один проход. Память: O(k) для счётчиков, ответ O(1). Python даёт −1 % 3 = 2, поэтому отрицательные числа сразу попадают в нужный класс. Поиск пары для каждого числа по остальным стоит O(n²).",
					Statement: `<p>Дан Array целых чисел <code>arr</code> чётной длины <code>n</code> и целое число <code>k</code>.</p><p>Нужно разбить Array ровно на <code>n / 2</code> пар так, чтобы сумма каждой пары делилась на <code>k</code>.</p><p>Верните <code>True</code>, если это можно сделать, иначе верните <code>False</code>.</p><p>Метод класса <code>Solution</code>: <code>def canArrange(self, arr: list[int], k: int) -&gt; bool</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> arr = [1,2,3,4,5,10,6,7,8,9], k = 5
<strong>Выход:</strong> True
<strong>Пояснение:</strong> пары (1,9), (2,8), (3,7), (4,6) и (5,10).</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> arr = [1,2,3,4,5,6], k = 7
<strong>Выход:</strong> True
<strong>Пояснение:</strong> пары (1,6), (2,5) и (3,4).</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> arr = [1,2,3,4,5,6], k = 10
<strong>Выход:</strong> False
<strong>Пояснение:</strong> проверка всех возможных пар показывает, что arr нельзя разбить на 3 пары с суммой, кратной 10.</pre><h3>Ограничения</h3><ul><li><code>arr.length == n</code></li><li><code>1 ≤ n ≤ 10<sup>5</sup></code></li><li><code>n</code> чётное</li><li><code>-10<sup>9</sup> ≤ arr[i] ≤ 10<sup>9</sup></code></li><li><code>1 ≤ k ≤ 10<sup>5</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "canArrange"}, Cases: []sets.TestCase{
						{Input: "[[1,2,3,4,5,10,6,7,8,9],5]", Expected: text("True")},
						{Input: "[[1,2,3,4,5,6],7]", Expected: text("True")},
						{Input: "[[1,2,3,4,5,6],10]", Expected: text("False")},
						{Input: "[[-1,4,-2,-4],3]", Expected: text("True")},
						{Input: "[[4,2,1,3],4]", Expected: text("False")},
						{Input: "[[-1000000000,999999999],1]", Expected: text("True")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/subarray-sums-divisible-by-k/",
					Number:     number(974),
					Title:      "Subarray Sums Divisible by K",
					Difficulty: "medium",
					Topics:     []string{"Array", "Hash Table", "Prefix Sum", "Math"},
					Note:       "Сумма nums[l..r] делится на k, если префиксы p[l] и p[r + 1] имеют равные остатки. Считайте остатки префиксов в Array длины k и начните с cnt[0] = 1 для пустого префикса p[0] = 0. n - длина nums. Время: O(n + k). Память: O(k) для счётчиков, ответ O(1). Для [−2, 5, 1, −4, 3], k = 3 остатки префиксов 0, 1, 0, 1, 0, 0, ответ 6 + 1 = 7. Brute Force проверяет n(n + 1)/2 Subarray: при n = 30 000 это 450 015 000.",
					Statement: `<p>Дан Array целых чисел <code>nums</code> и целое число <code>k</code>. Верните число непустых <strong>Subarray</strong>, сумма которых делится на <code>k</code>.</p><p><strong>Subarray</strong> - это часть Array, элементы которой идут <strong>подряд</strong>.</p><p>Метод класса <code>Solution</code>: <code>def subarraysDivByK(self, nums: list[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [4,5,0,-2,-3,1], k = 5
<strong>Выход:</strong> 7
<strong>Пояснение:</strong> сумму, кратную k = 5, имеют 7 Subarray:
[4, 5, 0, -2, -3, 1], [5], [5, 0], [5, 0, -2, -3], [0], [0, -2, -3], [-2, -3]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [5], k = 9
<strong>Выход:</strong> 0</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 3 · 10<sup>4</sup></code></li><li><code>-10<sup>4</sup> ≤ nums[i] ≤ 10<sup>4</sup></code></li><li><code>2 ≤ k ≤ 10<sup>4</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "subarraysDivByK"}, Cases: []sets.TestCase{
						{Input: "[[4,5,0,-2,-3,1],5]", Expected: text("7")},
						{Input: "[[5],9]", Expected: text("0")},
						{Input: "[[0,0,0],2]", Expected: text("6")},
						{Input: "[[-1,2,9],2]", Expected: text("2")},
						{Input: "[[2,-2,2,-2,2],4]", Expected: text("6")},
						{Input: "[[-10000,-10000],10000]", Expected: text("3")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1931/D",
					Title:      "Divisible Pairs",
					Difficulty: "medium",
					Topics:     []string{"Hash Table", "Math", "Number Theory", "Combinatorics"},
					Note:       "Codeforces, рейтинг 1300. Эта задача сложнее других задач главы. Пара подходит, если a_i % x = (−a_j) % x и a_i % y = a_j % y. Идите слева направо и храните в Hash Table число встреч ключа (a % x, a % y). n - длина набора. Время: O(n) в среднем при O(1) операциях Hash Table. Память: O(n) ключей. Проверка всех пар: n(n − 1)/2, при n = 200 000 это 19 999 900 000.",
					Statement: `<p>У Поликарпа есть два любимых целых числа <code>x</code> и <code>y</code> (они могут быть равны). Ещё он нашёл Array <code>a</code> длины <code>n</code>.</p><p>Поликарп называет пару номеров <code>(i, j)</code> (<code>1 ≤ i &lt; j ≤ n</code>) красивой, если:</p><ul><li><code>a<sub>i</sub> + a<sub>j</sub></code> делится на <code>x</code>;</li><li><code>a<sub>i</sub> - a<sub>j</sub></code> делится на <code>y</code>.</li></ul><p>Например, если <code>x = 5</code>, <code>y = 2</code>, <code>n = 6</code> и <code>a = [1, 2, 7, 4, 9, 6]</code>, то красивых пар только две:</p><ul><li><code>(1, 5)</code>: <code>a<sub>1</sub> + a<sub>5</sub> = 1 + 9 = 10</code> (10 делится на 5) и <code>a<sub>1</sub> - a<sub>5</sub> = 1 - 9 = -8</code> (−8 делится на 2);</li><li><code>(4, 6)</code>: <code>a<sub>4</sub> + a<sub>6</sub> = 4 + 6 = 10</code> (10 делится на 5) и <code>a<sub>4</sub> - a<sub>6</sub> = 4 - 6 = -2</code> (−2 делится на 2).</li></ul><p>Найдите число красивых пар в Array <code>a</code>.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>): количество наборов входных данных. Дальше идут описания наборов.</p><p>В первой строке набора записаны три целых числа <code>n</code>, <code>x</code> и <code>y</code> (<code>2 ≤ n ≤ 2 · 10<sup>5</sup></code>, <code>1 ≤ x, y ≤ 10<sup>9</sup></code>): размер Array и любимые числа Поликарпа.</p><p>Во второй строке набора записаны <code>n</code> целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> (<code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code>): элементы Array.</p><p>Гарантируется, что сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите одно целое число: количество красивых пар в Array <code>a</code>.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>7
6 5 2
1 2 7 4 9 6
7 9 5
1 10 15 3 8 12 15
9 4 10
14 10 2 2 11 11 13 5 6
9 5 6
10 7 6 7 9 7 7 10 10
9 6 2
4 9 7 1 2 2 13 3 15
9 2 3
14 6 1 15 12 15 8 2 15
10 5 7
13 3 3 2 12 11 3 7 13 14</pre><p><strong>Выходные данные:</strong></p><pre>2
0
1
3
5
7
0</pre><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>2 ≤ n ≤ 2 · 10<sup>5</sup></code></li><li><code>1 ≤ x, y ≤ 10<sup>9</sup></code></li><li><code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `7
6 5 2
1 2 7 4 9 6
7 9 5
1 10 15 3 8 12 15
9 4 10
14 10 2 2 11 11 13 5 6
9 5 6
10 7 6 7 9 7 7 10 10
9 6 2
4 9 7 1 2 2 13 3 15
9 2 3
14 6 1 15 12 15 8 2 15
10 5 7
13 3 3 2 12 11 3 7 13 14
`, Expected: text(`2
0
1
3
5
7
0
`)},
						{Input: `1
2 1 1
1 1
`, Expected: text(`1
`)},
						{Input: `1
4 2 3
5 5 5 5
`, Expected: text(`6
`)},
						{Input: `1
3 1000000000 1000000000
1000000000 1000000000 1
`, Expected: text(`1
`)},
						{Input: `1
3 3 1
3 6 9
`, Expected: text(`3
`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:       "ma1-neg-mod",
					Type:     "code",
					Prompt:   "В кольцевом буфере из 7 ячеек (индексы от 0 до 6) указатель сдвигают от ячейки 1 на 10 шагов назад. Программист проверяет частное и остаток в Python. Что выведет этот код?",
					Language: "python",
					Code: `shift = 1 - 10
print(shift % 7, shift // 7)`,
					Options: []string{"-2 -1", "5 -2", "2 -1", "2 -2"},
					Answer:  1,
					Explain: "1. Сначала вычисляется сдвиг: shift = 1 − 10 = −9. 2. В Python целочисленное деление // округляет частное вниз к меньшему целому: −9 / 7 ≈ −1,29, поэтому −9 // 7 = −2. 3. Остаток вычисляется как r = a − m · q = −9 − 7 · (−2) = 5 и всегда лежит от 0 до 6. 4. Проверка циклом: от индекса 1 на 7 шагов назад снова индекс 1, ещё на 3 шага назад - индексы 0, 6, 5. Программа выведет 5 -2.",
					OptionExplains: []string{
						"Так считают C++ и Java: там частное округляется к нулю (−9 / 7 → −1), откуда остаток −9 − 7 · (−1) = −2. В Python при делении на положительное m остаток никогда не бывает отрицательным.",
						"",
						"Здесь взят остаток положительного числа 9 % 7 = 2 вместо (−9) % 7, а частное округлено к нулю. Проверка формулой даёт 7 · (−1) + 2 = −5 ≠ −9, и отбрасывать минус нельзя: (−9) % 7 = 5, а 9 % 7 = 2.",
						"Частное −9 // 7 = −2 найдено верно, но остаток взят как для положительного числа: 9 % 7 = 2. Проверка формулой даёт 7 · (−2) + 2 = −12 ≠ −9.",
					},
				},
				{
					ID:      "ma1-last-digit",
					Type:    "short",
					Prompt:  "Для быстрой проверки контрольной цифры программа вычисляет последнюю цифру произведения кодов партии [27, 48, 59, 67], беря % 10 после каждого умножения, чтобы числа оставались маленькими. Какую цифру вернёт программа?",
					Answer:  "8",
					Explain: "1. Последняя цифра числа равна его остатку от деления на 10, и по правилу произведения (a · b) % 10 = ((a % 10) · (b % 10)) % 10 на каждом шаге достаточно хранить только текущую последнюю цифру r. 2. После 27: r = 27 % 10 = 7. 3. После 48: 7 · 8 = 56, берём % 10 и получаем r = 6. 4. После 59: 6 · 9 = 54, получаем r = 4. 5. После 67: 4 · 7 = 28, итоговая последняя цифра r = 8 (полное произведение 5 123 088 тоже кончается на 8).",
					CommonMistakes: map[string]string{
						"1": "1 получается, если сложить последние цифры вместо умножения: (7 + 8 + 9 + 7) % 10 = 31 % 10 = 1. В задаче нужно произведение, а не сумма.",
						"7": "7 - это последняя цифра только первого (27) или последнего (67) числа. Остальные множители тоже меняют последнюю цифру произведения.",
						"4": "4 - это остаток после первых трёх чисел (27 · 48 · 59 кончается на 4). Вы забыли умножить результат на последнее число 67.",
						"6": "6 - это остаток после умножения только первых двух чисел (7 · 8 = 56 → 6). Проход нужно довести до конца списка.",
					},
					WrongHint: "Начните с r = 1 и на каждом числе умножайте r на его последнюю цифру, сразу оставляя остаток от деления на 10: 7, затем (7 · 8) % 10 и так далее.",
				},
				{
					ID:       "ma1-binary-code",
					Type:     "code",
					Prompt:   "Сетевой фильтр читает поток битов (0 и 1) слева направо и на каждом шаге проверяет, делится ли уже прочитанное двоичное число x на 5 (LeetCode 1018), храня только остаток r = x % 5. Что должно стоять на месте ___?",
					Language: "python",
					Code: `r = 0
out = []
for bit in nums:
    r = ___
    out.append(r == 0)`,
					Options: []string{"(r + bit) % 5", "2 * r + bit % 5", "2 * (r + bit) % 5", "(2 * r + bit) % 5"},
					Answer:  3,
					Explain: "1. Приписывание нового бита справа сдвигает старые биты на один разряд влево, то есть умножает прежнее число x на 2 и прибавляет новый бит: x_new = 2 · x + bit (например, 10₂ = 2 превращается в 101₂ = 2 · 2 + 1 = 5). 2. По правилам суммы и произведения остатков (2 · x + bit) % 5 = (2 · (x % 5) + bit) % 5 = (2 · r + bit) % 5. 3. С таким пересчётом r всегда остаётся от 0 до 4, алгоритм работает за O(n) времени и O(1) дополнительной памяти (кроме самого ответа out).",
					OptionExplains: []string{
						"Без умножения на 2 код просто складывает единичные биты вместо сдвига двоичных разрядов. Для потока [1, 0] он выдаст r = 1 вместо 2 (10₂ = 2).",
						"Операция % имеет более высокий приоритет, чем +, и без скобок применяется только к bit: 2 * r + (bit % 5). Переменная r не берётся по модулю 5 и растёт без границы.",
						"Скобки ошибочно удваивают и только что пришедший младший бит: 2 * r + 2 * bit. Уже для одного бита [1] программа получит r = 2 вместо 1.",
						"",
					},
				},
				{
					ID:      "ma1-pair-need",
					Type:    "choice",
					Prompt:  "Служба сверки объединяет транзакции в пары так, чтобы сумма пары делилась на 6 (контрольное окно кратно 6). Из лога пришло значение x = −8. Какой остаток от деления на 6 должен быть у второго числа пары?",
					Options: []string{"2", "4", "-2", "8"},
					Answer:  0,
					Explain: "1. Найдём класс остатков числа x = −8 по модулю 6: −8 = 6 · (−2) + 4, значит в Python −8 % 6 = 4. 2. Чтобы сумма x + y делилась на 6, по правилу класса остатков нужен остаток y % 6 = (−x) % 6 = 8 % 6 = 2 (или (6 − 4) % 6 = 2). 3. Проверка: −8 + 2 = −6 делится на 6, а −8 + 14 = 6 тоже делится на 6.",
					OptionExplains: []string{
						"",
						"4 - это остаток самого числа −8 по модулю 6 (−8 = 6 · (−2) + 4). Если сложить два числа с остатком 4, сумма даст остаток (4 + 4) % 6 = 2, а не 0: например, −8 + 4 = −4.",
						"В Python остаток при делении на 6 лежит от 0 до 5, поэтому остатка −2 в таблице счётчиков нет. Да и с числом из класса −2 (то есть 4) сумма −8 + 4 = −4 не делится на 6.",
						"Вы убрали минус у −8, но забыли взять % 6. Остаток по модулю 6 обязан быть меньше 6: для 8 это 8 % 6 = 2.",
					},
				},
				{
					ID:      "ma1-half-class",
					Type:    "choice",
					Prompt:  "На складе лежат 5 коробок с количеством деталей [3, 9, 5, 15, 7]. Нужно выбрать пару коробок (i < j), чтобы вместе в них оказалось число деталей, кратное 6. Сколько таких пар существует?",
					Options: []string{"1", "4", "7", "11"},
					Answer:  1,
					Explain: "1. Найдём остатки чисел при делении на 6: 3 → 3, 9 → 3, 5 → 5, 15 → 3, 7 → 1. 2. Число с остатком r соединяется с остатком (6 − r) % 6: классы 5 и 1 дают 1 · 1 = 1 пару (5 + 7 = 12). 3. Для половинного класса k / 2 = 3 парный остаток равен самому себе: (−3) % 6 = 3. Три числа этого класса (3, 9, 15) образуют 3 · 2 / 2 = 3 пары (3 + 9, 3 + 15, 9 + 15). 4. Сложим: 1 + 3 = 4 пары.",
					OptionExplains: []string{
						"Потеряны все 3 пары внутри класса 3 (3 + 9, 3 + 15, 9 + 15). Когда код соединяет только разные остатки r и k − r, он пропускает особые классы 0 и k / 2, которые соединяются сами с собой.",
						"",
						"Такой ответ получается при частой ошибке в цикле: если сначала увеличить cnt[x % 6] += 1, а потом прибавить cnt[-x % 6], то каждое число класса 3 засчитает пару с самим собой (1 + 2 + 3 = 6 в классе 3 плюс 1 пара (5, 7) дают 7).",
						"Столько даст сумма произведений cnt[r] * cnt[(6 - r) % 6] по всем классам (1 · 1 + 3 · 3 + 1 · 1 = 11): здесь каждая пара (i, j) посчитана дважды, и включены недопустимые пары коробки с самой собой.",
					},
				},
				{
					ID:      "ma1-prefix-classes",
					Type:    "short",
					Prompt:  "Трекер активности сохранил изменения нагрузки за 6 часов: delta = [1, 4, 3, 1, 1, 3]. Непрерывный отрезок delta[l..r] считается полным циклом, если его сумма кратна 4. Сколько всего таких непустых Subarray в этой записи?",
					Answer:  "7",
					Explain: "1. Вычислим префиксные суммы от пустого префикса p[0] = 0: p = [0, 1, 5, 8, 9, 10, 13]. 2. Возьмём остатки от деления на 4: 0, 1, 1, 0, 1, 2, 1. 3. Сумма Subarray delta[l..r] = p[r + 1] − p[l] делится на 4 тогда и только тогда, когда p[l] % 4 == p[r + 1] % 4. 4. Класс 0 содержит 2 префикса (p[0] и p[3]), что даёт 2 · 1 / 2 = 1 Subarray [1, 4, 3]. Класс 1 содержит 4 префикса (p[1], p[2], p[4], p[6]), что даёт 4 · 3 / 2 = 6 Subarray. Класс 2 содержит 1 префикс (0 пар). Итого 1 + 6 = 7 Subarray.",
					CommonMistakes: map[string]string{
						"6": "Потерян Subarray [1, 4, 3], начинающийся с индекса 0. Так бывает, если забыть положить пустой префикс p[0] = 0 в счётчик (cnt = {0: 1}) перед началом цикла.",
						"4": "4 - это максимальный размер класса (число префиксов с остатком 1), а не количество пар между ними. Из 4 префиксов одного класса выбирают 4 · 3 / 2 = 6 Subarray, плюс 1 Subarray из класса 0.",
						"2": "2 - это число префиксов с остатком 0 (p[0] = 0 и p[3] = 8). Подсчёт только сумм от начала теряет Subarray внутри Array, у которых равные ненулевые остатки префиксов (класс 1).",
						"8": "К 6 Subarray из класса 1 прибавлено количество элементов класса 0 (2) вместо числа пар в нём (2 · 1 / 2 = 1).",
					},
					WrongHint: "Запишите префиксы с p[0] = 0, замените каждый остатком от деления на 4 и для каждого класса из c префиксов посчитайте c · (c − 1) / 2.",
				},
				{
					ID:      "ma1-cpp-rem",
					Type:    "short",
					Prompt:  "Программист перенёс решение Subarray Sums Divisible by K на C++, где % даёт остаток со знаком (например, −2 % 3 = −2), и забыл нормализовать остаток. Для k = 3 и входного Array nums = [−2, 3, −1] сколько Subarray вернёт этот ошибочный код вместо верного ответа 2?",
					Answer:  "1",
					Explain: "1. Префиксы с учётом p[0] = 0: p = [0, −2, 1, 0] (тот же результат даёт шаг r = (r + x) % 3 в C++: 0 → −2 → 1 → 0). 2. В Python остатки 0, 1, 1, 0: префиксы p[1] = −2 и p[2] = 1 попадают в один класс 1 и находят [3], а p[0] и p[3] дают весь Array, всего 2. 3. В C++ без поправки ((r % 3) + 3) % 3 префиксы попадают в классы 0, −2, 1, 0: префиксы −2 и 1 оказались в разных ключах словаря, поэтому [3] потерялся. 4. Совпали только p[0] = 0 и p[3] = 0, и код вернёт 1.",
					CommonMistakes: map[string]string{
						"2": "2 - это верный ответ задачи (Subarray [3] и [-2, 3, -1]), который даёт Python. Но в C++ префиксные остатки −2 и 1 не склеиваются, поэтому [3] выпадает.",
						"0": "Даже с ошибкой знака последний префикс p[3] = −2 + 3 − 1 = 0 совпадает с пустым префиксом p[0] = 0, поэтому весь Array [-2, 3, -1] код всё же находит.",
						"3": "3 - это длина Array, а не число подходящих Subarray в C++.",
					},
					WrongHint: "Выпишите префиксные суммы от p[0] = 0 и возьмите остаток от деления на 3 так, как это делает C++ (оставляя минус у отрицательного остатка): посчитайте, сколько пар префиксов совпало.",
				},
				{
					ID:      "ma1-two-keys",
					Type:    "choice",
					Prompt:  "Планировщик ищет среди уже обработанных задач пару к новой задаче a = 13 (как в Codeforces 1931D): суммарная длительность (b + a) должна делиться на x = 5, а разница (b − a) на y = 3. Прошлые задачи лежат в Hash Table по ключу-tuple (b % 5, b % 3). Какой ключ ищем для a = 13?",
					Options: []string{"(3, 1)", "(2, 2)", "(2, 1)", "(3, 2)"},
					Answer:  2,
					Explain: "1. Сумма b + 13 делится на 5 тогда и только тогда, когда b % 5 = (−13) % 5 = 2 (проверка: 13 % 5 = 3, 3 + 2 = 5). 2. Разность b − 13 делится на 3 тогда и только тогда, когда остатки по модулю 3 равны: b % 3 = 13 % 3 = 1. 3. Нужный ключ в Hash Table - (2, 1): например, подходит b = 7, так как 7 + 13 = 20 делится на 5 и 7 − 13 = −6 делится на 3.",
					OptionExplains: []string{
						"Это остатки самого нового числа (13 % 5, 13 % 3) = (3, 1). Например, для b = 28 с ключом (3, 1) сумма 28 + 13 = 41 не делится на 5: для суммы нужен дополняющий остаток (−13) % 5 = 2.",
						"Второй элемент ключа взят с минусом (−13) % 3 = 2 вместо 13 % 3 = 1. Например, для b = 2 с ключом (2, 2) сумма 2 + 13 = 15 делится на 5, но разность 2 − 13 = −11 не делится на 3.",
						"",
						"Перепутаны условия для суммы и разности: первый остаток должен дополнять 13 до кратного 5 ((−13) % 5 = 2), а второй - совпадать с 13 % 3 = 1. Например, для b = 8 с ключом (3, 2) не выполняется ни одно условие: 8 + 13 = 21 и 8 − 13 = −5.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Деление с остатком", URL: "https://ru.wikipedia.org/wiki/Деление_с_остатком", Source: "Википедия"},
				{Title: "Сравнение по модулю и классы остатков", URL: "https://ru.wikipedia.org/wiki/Сравнение_по_модулю", Source: "Википедия"},
				{Title: "Операции по модулю", URL: "https://brestprog.by/topics/modulo/", Source: "brestprog"},
				{Title: "Prefix Sum и Hash Table", URL: "https://redlamp.me/leetcode/sets/prefix-sums/2", Source: "Лекции"},
				{Title: "Операторы % и // в Python", URL: "https://docs.python.org/3/reference/expressions.html#binary-arithmetic-operations", Source: "Python docs (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "ma1-binary",
					Title: "Остаток растущего двоичного числа",
					Frames: []sets.FigureFrame{
						{Caption: "Бит 1: x = 1, r = (2 · 0 + 1) % 5 = 1. Не делится на 5.", Rows: []sets.FigureRow{
							{Label: "бит", Cells: []any{1, 0, 1, 0}, Marked: []int{0}},
							{Label: "x", Cells: []any{1, "", "", ""}},
							{Label: "r = x % 5", Cells: []any{1, "", "", ""}, Marked: []int{0}},
							{Label: "ответ", Cells: []any{"False", "", "", ""}},
						}},
						{Caption: "Бит 0: x = 2, r = (2 · 1 + 0) % 5 = 2. Не делится.", Rows: []sets.FigureRow{
							{Label: "бит", Cells: []any{1, 0, 1, 0}, Marked: []int{1}},
							{Label: "x", Cells: []any{1, 2, "", ""}},
							{Label: "r = x % 5", Cells: []any{1, 2, "", ""}, Marked: []int{1}},
							{Label: "ответ", Cells: []any{"False", "False", "", ""}},
						}},
						{Caption: "Бит 1: x = 5, r = (2 · 2 + 1) % 5 = 0. Делится: True.", Rows: []sets.FigureRow{
							{Label: "бит", Cells: []any{1, 0, 1, 0}, Marked: []int{2}},
							{Label: "x", Cells: []any{1, 2, 5, ""}},
							{Label: "r = x % 5", Cells: []any{1, 2, 0, ""}, Marked: []int{2}},
							{Label: "ответ", Cells: []any{"False", "False", "True", ""}},
						}},
						{Caption: "Бит 0: x = 10, r = (2 · 0 + 0) % 5 = 0. Код хранит только r меньше 5, а x растёт на один бит за шаг.", Rows: []sets.FigureRow{
							{Label: "бит", Cells: []any{1, 0, 1, 0}, Marked: []int{3}},
							{Label: "x", Cells: []any{1, 2, 5, 10}},
							{Label: "r = x % 5", Cells: []any{1, 2, 0, 0}, Marked: []int{3}},
							{Label: "ответ", Cells: []any{"False", "False", "True", "True"}},
						}},
					},
				},
				{
					ID:    "ma1-pairs",
					Title: "Пары с суммой, кратной 4: один проход",
					Frames: []sets.FigureFrame{
						{Caption: "x = 4, остаток 0. Второму числу пары нужен остаток (−4) % 4 = 0, cnt[0] = 0. Затем cnt[0] = 1.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{4, 7, 6, 1, 8, -3, 2}, Marked: []int{0}},
							{Label: "a % 4", Cells: []any{0, "", "", "", "", "", ""}},
							{Label: "cnt до шага", Cells: []any{0, 0, 0, 0}, Marked: []int{0}},
							{Label: "пар", Cells: []any{0}},
						}},
						{Caption: "x = 7, остаток 3. Нужен остаток 1, таких чисел нет. Затем cnt[3] = 1.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{4, 7, 6, 1, 8, -3, 2}, Marked: []int{1}},
							{Label: "a % 4", Cells: []any{0, 3, "", "", "", "", ""}},
							{Label: "cnt до шага", Cells: []any{1, 0, 0, 0}, Marked: []int{1}},
							{Label: "пар", Cells: []any{0}},
						}},
						{Caption: "x = 6, остаток 2. Нужен остаток 2, таких чисел нет. Затем cnt[2] = 1.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{4, 7, 6, 1, 8, -3, 2}, Marked: []int{2}},
							{Label: "a % 4", Cells: []any{0, 3, 2, "", "", "", ""}},
							{Label: "cnt до шага", Cells: []any{1, 0, 0, 1}, Marked: []int{2}},
							{Label: "пар", Cells: []any{0}},
						}},
						{Caption: "x = 1, остаток 1. Нужен остаток 3: пара 7 + 1 = 8. Пар 1.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{4, 7, 6, 1, 8, -3, 2}, Marked: []int{3}},
							{Label: "a % 4", Cells: []any{0, 3, 2, 1, "", "", ""}},
							{Label: "cnt до шага", Cells: []any{1, 0, 1, 1}, Marked: []int{3}},
							{Label: "пар", Cells: []any{1}},
						}},
						{Caption: "x = 8, остаток 0. Нужен остаток 0: пара 4 + 8 = 12. Пар 2.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{4, 7, 6, 1, 8, -3, 2}, Marked: []int{4}},
							{Label: "a % 4", Cells: []any{0, 3, 2, 1, 0, "", ""}},
							{Label: "cnt до шага", Cells: []any{1, 1, 1, 1}, Marked: []int{0}},
							{Label: "пар", Cells: []any{2}},
						}},
						{Caption: "x = −3, остаток 1: −3 = 4 · (−1) + 1. Нужен остаток 3: пара 7 + (−3) = 4. Пар 3.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{4, 7, 6, 1, 8, -3, 2}, Marked: []int{5}},
							{Label: "a % 4", Cells: []any{0, 3, 2, 1, 0, 1, ""}},
							{Label: "cnt до шага", Cells: []any{2, 1, 1, 1}, Marked: []int{3}},
							{Label: "пар", Cells: []any{3}},
						}},
						{Caption: "x = 2, остаток 2. Нужен остаток 2: пара 6 + 2 = 8. Пар 4: 7 шагов вместо 21 проверки, в конце cnt = [2, 2, 2, 1].", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{4, 7, 6, 1, 8, -3, 2}, Marked: []int{6}},
							{Label: "a % 4", Cells: []any{0, 3, 2, 1, 0, 1, 2}},
							{Label: "cnt до шага", Cells: []any{2, 2, 1, 1}, Marked: []int{2}},
							{Label: "пар", Cells: []any{4}},
						}},
					},
				},
				{
					ID:    "ma1-prefix",
					Title: "Остатки префиксов: Subarray с суммой, кратной 3",
					Frames: []sets.FigureFrame{
						{Caption: "Пустой префикс p[0] = 0 с остатком 0 записан до прохода.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{-2, 5, 1, -4, 3}},
							{Label: "p", Cells: []any{0, "", "", "", "", ""}},
							{Label: "p % 3", Cells: []any{0, "", "", "", "", ""}, Marked: []int{0}},
							{Label: "cnt после шага", Cells: []any{1, 0, 0}, Marked: []int{0}},
							{Label: "ответ", Cells: []any{0}},
						}},
						{Caption: "x = −2: p[1] = −2, остаток 1. Раньше остатка 1 не было: ответ 0.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{-2, 5, 1, -4, 3}, Marked: []int{0}},
							{Label: "p", Cells: []any{0, -2, "", "", "", ""}},
							{Label: "p % 3", Cells: []any{0, 1, "", "", "", ""}, Marked: []int{1}},
							{Label: "cnt после шага", Cells: []any{1, 1, 0}, Marked: []int{1}},
							{Label: "ответ", Cells: []any{0}},
						}},
						{Caption: "x = 5: p[2] = 3, остаток 0, как у p[0]. Subarray [−2, 5] с суммой 3. Ответ 1.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{-2, 5, 1, -4, 3}, Marked: []int{1}},
							{Label: "p", Cells: []any{0, -2, 3, "", "", ""}},
							{Label: "p % 3", Cells: []any{0, 1, 0, "", "", ""}, Marked: []int{2}},
							{Label: "cnt после шага", Cells: []any{2, 1, 0}, Marked: []int{0}},
							{Label: "ответ", Cells: []any{1}},
						}},
						{Caption: "x = 1: p[3] = 4, остаток 1, как у p[1] = −2. Subarray [5, 1] с суммой 6. Ответ 2.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{-2, 5, 1, -4, 3}, Marked: []int{2}},
							{Label: "p", Cells: []any{0, -2, 3, 4, "", ""}},
							{Label: "p % 3", Cells: []any{0, 1, 0, 1, "", ""}, Marked: []int{3}},
							{Label: "cnt после шага", Cells: []any{2, 2, 0}, Marked: []int{1}},
							{Label: "ответ", Cells: []any{2}},
						}},
						{Caption: "x = −4: p[4] = 0, остаток 0. Два прежних префикса с остатком 0: ответ 4.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{-2, 5, 1, -4, 3}, Marked: []int{3}},
							{Label: "p", Cells: []any{0, -2, 3, 4, 0, ""}},
							{Label: "p % 3", Cells: []any{0, 1, 0, 1, 0, ""}, Marked: []int{4}},
							{Label: "cnt после шага", Cells: []any{3, 2, 0}, Marked: []int{0}},
							{Label: "ответ", Cells: []any{4}},
						}},
						{Caption: "x = 3: p[5] = 3, остаток 0. Три прежних префикса: ответ 7. Класс 0 из 4 префиксов дал 6 Subarray, класс 1 из 2 префиксов дал 1.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{-2, 5, 1, -4, 3}, Marked: []int{4}},
							{Label: "p", Cells: []any{0, -2, 3, 4, 0, 3}},
							{Label: "p % 3", Cells: []any{0, 1, 0, 1, 0, 0}, Marked: []int{5}},
							{Label: "cnt после шага", Cells: []any{4, 2, 0}, Marked: []int{0}},
							{Label: "ответ", Cells: []any{7}},
						}},
					},
				},
			},
		},
		{
			Title:         "Binary Exponentiation",
			Summary:       "Степень по модулю за O(log b) умножений вместо b. Разбираем шаги цикла, встроенную pow(a, b, m), циклы последних цифр и показатель, записанный цифрами.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 1}},
			Lesson:        lesson2,
			Tasks: []sets.Task{
				{
					URL:        "https://codeforces.com/problemset/problem/1594/B",
					Title:      "Special Numbers",
					Difficulty: "easy",
					Topics:     []string{"Math", "Bit Manipulation"},
					Note:       "Codeforces, рейтинг 1100. Особые числа соответствуют двоичной записи k: единица в разряде i добавляет n в степени i. Порядок совпадает с двоичным, так как при n ≥ 2 равенство (n − 1)(n^(j−1) + ... + 1) = n^j − 1 даёт n^j > n^(j−1) + ... + 1. Идите по битам k, как в Binary Exponentiation, и храните p = n в степени i по модулю 10⁹ + 7. Время: O(log k) на набор, до 30 шагов при k ≤ 10⁹. Память: O(1). Для n = 3, k = 4 (двоичная запись 100) ответ 3² = 9. Brute Force по особым числам по порядку до k-го делает до 10⁹ шагов на набор.",
					Statement: `<p>Теофанис очень любит последовательности целых положительных чисел, поэтому его учитель (Yeltsa Kcir) дал ему задачу о последовательности, которая состоит только из особых чисел.</p><p>Назовём положительное число <strong>особым</strong>, если его можно записать как сумму различных неотрицательных степеней числа <code>n</code>. Например, для <code>n = 4</code> число <code>17</code> особое, потому что его можно записать как <code>4<sup>0</sup> + 4<sup>2</sup> = 1 + 16 = 17</code>, а число <code>9</code> не особое.</p><p>Теофанис просит вас помочь ему найти <code>k</code>-е особое число, если все особые числа выписаны по возрастанию. Это число может быть очень большим, поэтому выведите его остаток от деления на <code>10<sup>9</sup> + 7</code>.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>): количество наборов входных данных.</p><p>Единственная строка каждого набора содержит два целых числа <code>n</code> и <code>k</code> (<code>2 ≤ n ≤ 10<sup>9</sup></code>; <code>1 ≤ k ≤ 10<sup>9</sup></code>).</p><h3>Выходные данные</h3><p>Для каждого набора выведите одно целое число: <code>k</code>-е по возрастанию особое число по модулю <code>10<sup>9</sup> + 7</code>.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3
3 4
2 12
105 564</pre><p><strong>Выходные данные:</strong></p><pre>9
12
3595374</pre><h3>Примечание</h3><p>Для <code>n = 3</code> последовательность особых чисел начинается так: <code>[1, 3, 4, 9, ...]</code>.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>2 ≤ n ≤ 10<sup>9</sup></code></li><li><code>1 ≤ k ≤ 10<sup>9</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `3
3 4
2 12
105 564
`, Expected: text(`9
12
3595374
`)},
						{Input: `1
2 1
`, Expected: text(`1
`)},
						{Input: `1
2 1000000000
`, Expected: text(`1000000000
`)},
						{Input: `2
10 7
10 8
`, Expected: text(`111
1000
`)},
						{Input: `1
1000000000 1000000000
`, Expected: text(`165493999
`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/double-modular-exponentiation/",
					Number:     number(2961),
					Title:      "Double Modular Exponentiation",
					Difficulty: "medium",
					Topics:     []string{"Array", "Math", "Simulation"},
					Note:       "Для каждой четвёрки сначала x = pow(a, b, 10), затем pow(x, c, m). q - длина variables, B - наибольший показатель. Время: O(q log B) умножений чисел не больше 1000. Память: O(1) дополнительной, ответ до q номеров. Для [2, 3, 3, 10]: 2³ % 10 = 8, 8³ % 10 = 2. Запись a ** b строит число до 3001 цифры; при этих ограничениях это ещё быстро, но время и память растут вместе с b.",
					Statement: `<p>Дан двумерный Array <code>variables</code>, номера в нём <strong>начинаются с 0</strong>: <code>variables[i] = [a<sub>i</sub>, b<sub>i</sub>, c<sub>i</sub>, m<sub>i</sub>]</code>. Дано также целое число <code>target</code>.</p><p>Номер <code>i</code> называется <strong>хорошим</strong>, если выполнены условия:</p><ul><li><code>0 ≤ i &lt; variables.length</code></li><li><code>((a<sub>i</sub><sup>b<sub>i</sub></sup> % 10)<sup>c<sub>i</sub></sup>) % m<sub>i</sub> == target</code></li></ul><p>Верните Array из <strong>хороших</strong> номеров <strong>в любом порядке</strong>.</p><p>Метод класса <code>Solution</code>: <code>def getGoodIndices(self, variables: list[list[int]], target: int) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> variables = [[2,3,3,10],[3,3,3,1],[6,1,1,4]], target = 2
<strong>Выход:</strong> [0,2]
<strong>Пояснение:</strong> для каждого номера i в Array variables:
1) для номера 0, variables[0] = [2,3,3,10], (2<sup>3</sup> % 10)<sup>3</sup> % 10 = 2.
2) для номера 1, variables[1] = [3,3,3,1], (3<sup>3</sup> % 10)<sup>3</sup> % 1 = 0.
3) для номера 2, variables[2] = [6,1,1,4], (6<sup>1</sup> % 10)<sup>1</sup> % 4 = 2.
Поэтому ответ [0,2].</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> variables = [[39,3,1000,1000]], target = 17
<strong>Выход:</strong> []
<strong>Пояснение:</strong> для каждого номера i в Array variables:
1) для номера 0, variables[0] = [39,3,1000,1000], (39<sup>3</sup> % 10)<sup>1000</sup> % 1000 = 1.
Поэтому ответ [].</pre><h3>Ограничения</h3><ul><li><code>1 ≤ variables.length ≤ 100</code></li><li><code>variables[i] == [a<sub>i</sub>, b<sub>i</sub>, c<sub>i</sub>, m<sub>i</sub>]</code></li><li><code>1 ≤ a<sub>i</sub>, b<sub>i</sub>, c<sub>i</sub>, m<sub>i</sub> ≤ 10<sup>3</sup></code></li><li><code>0 ≤ target ≤ 10<sup>3</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "getGoodIndices", Order: "any"}, Cases: []sets.TestCase{
						{Input: "[[[2,3,3,10],[3,3,3,1],[6,1,1,4]],2]", Expected: text("[0,2]")},
						{Input: "[[[39,3,1000,1000]],17]", Expected: text("[]")},
						{Input: "[[[5,5,5,1],[7,1,1,1]],0]", Expected: text("[0,1]")},
						{Input: "[[[1000,1000,1000,1000]],0]", Expected: text("[0]")},
						{Input: "[[[7,1000,1000,13],[3,999,1000,7]],1]", Expected: text("[0]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/count-good-numbers/",
					Number:     number(1922),
					Title:      "Count Good Numbers",
					Difficulty: "medium",
					Topics:     []string{"Math", "Product Rule"},
					Note:       "На чётную позицию подходят 5 чётных цифр, на нечётную 4 простые цифры. Разобьём позиции 0..n − 1 на пары (чётная, нечётная): чётных позиций (n + 1) // 2, нечётных n // 2 (для n = 3: (0, 1) и 2; для n = 4: (0, 1), (2, 3)). Product Rule: pow(5, (n + 1) // 2, M) · pow(4, n // 2, M) % M, M = 10⁹ + 7. Время: O(log n) умножений, около 50 шагов на степень при n = 10¹⁵. Память: O(1). Для n = 3: 5 · 4 · 5 = 100. Цикл из n умножений при n = 10¹⁵ не закончится за 3 с.",
					Statement: `<p>String из цифр называется <strong>хорошей</strong>, если цифры на <strong>чётных</strong> позициях (номера позиций <strong>начинаются с 0</strong>) <strong>чётные</strong>, а цифры на <strong>нечётных</strong> позициях <strong>простые</strong> (<code>2</code>, <code>3</code>, <code>5</code> или <code>7</code>).</p><ul><li>Например, <code>"2582"</code> хорошая: цифры <code>2</code> и <code>8</code> на чётных позициях чётные, а цифры <code>5</code> и <code>2</code> на нечётных позициях простые. А <code>"3245"</code> <strong>не</strong> хорошая: цифра <code>3</code> стоит на чётной позиции, но не чётная.</li></ul><p>Дано целое число <code>n</code>. Верните <strong>общее</strong> число хороших String из цифр длины <code>n</code>. Ответ может быть большим, поэтому <strong>верните его остаток от деления на</strong> <code>10<sup>9</sup> + 7</code>.</p><p><strong>String из цифр</strong> состоит из цифр от <code>0</code> до <code>9</code> и может начинаться с нулей.</p><p>Метод класса <code>Solution</code>: <code>def countGoodNumbers(self, n: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 1
<strong>Выход:</strong> 5
<strong>Пояснение:</strong> хорошие String длины 1: "0", "2", "4", "6", "8".</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 4
<strong>Выход:</strong> 400</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> n = 50
<strong>Выход:</strong> 564908303</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 10<sup>15</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "countGoodNumbers"}, Cases: []sets.TestCase{
						{Input: "[1]", Expected: text("5")},
						{Input: "[4]", Expected: text("400")},
						{Input: "[50]", Expected: text("564908303")},
						{Input: "[2]", Expected: text("20")},
						{Input: "[3]", Expected: text("100")},
						{Input: "[1000000000000000]", Expected: text("711414395")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/super-pow/",
					Number:     number(372),
					Title:      "Super Pow",
					Difficulty: "medium",
					Topics:     []string{"Math", "Divide and Conquer"},
					Note:       "Показатель записан цифрами: если b = 10x + d, то a в степени b равно (a в степени x) в степени 10, умноженному на a в степени d. Идите по цифрам слева направо: r = pow(r, 10, 1337) · pow(a, d, 1337) % 1337. L - длина b. Время: O(L), на цифру до 8 шагов Binary Exponentiation. Память: O(1). Для a = 2, b = [1, 0]: r = 2, затем 2¹⁰ = 1024. Перевод b в одно число Python и pow тоже работает: это около 6644 двоичных цифр показателя.",
					Statement: `<p>Вычислите <code>a<sup>b</sup> % 1337</code>, где <code>a</code> - положительное целое число, а <code>b</code> - очень большое положительное целое число, записанное как Array цифр.</p><p>Метод класса <code>Solution</code>: <code>def superPow(self, a: int, b: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> a = 2, b = [3]
<strong>Выход:</strong> 8
<strong>Пояснение:</strong> Array b = [3] задаёт показатель 3. Поэтому a<sup>3</sup> = 2<sup>3</sup> = 8, и ответ 8.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> a = 2, b = [1,0]
<strong>Выход:</strong> 1024
<strong>Пояснение:</strong> Array b = [1, 0] задаёт показатель 10. Поэтому a<sup>10</sup> = 2<sup>10</sup> = 1024, и ответ 1024.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> a = 1, b = [4,3,3,8,5,2]
<strong>Выход:</strong> 1
<strong>Пояснение:</strong> Array b = [4, 3, 3, 8, 5, 2] задаёт положительный показатель. Так как a = 1, любая положительная степень 1 равна 1. Поэтому ответ 1.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ a ≤ 2<sup>31</sup> - 1</code></li><li><code>1 ≤ b.length ≤ 2000</code></li><li><code>0 ≤ b[i] ≤ 9</code></li><li>в <code>b</code> нет ведущих нулей</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "superPow"}, Cases: []sets.TestCase{
						{Input: "[2,[3]]", Expected: text("8")},
						{Input: "[2,[1,0]]", Expected: text("1024")},
						{Input: "[1,[4,3,3,8,5,2]]", Expected: text("1")},
						{Input: "[1337,[1]]", Expected: text("0")},
						{Input: "[2147483647,[2,0,0]]", Expected: text("1198")},
						{Input: "[2,[1,0,0,0]]", Expected: text("345")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1236/B",
					Title:      "Alice and the List of Presents",
					Difficulty: "medium",
					Topics:     []string{"Math", "Combinatorics", "Product Rule"},
					Note:       "Codeforces, рейтинг 1500. Эта задача сложнее других задач главы. Каждый вид подарка выбирает непустой набор коробок: 2ᵐ − 1 вариантов. По Product Rule ответ (2ᵐ − 1)ⁿ. Время: две pow, O(log n + log m) умножений, около 60 шагов. Память: O(1). Для n = 2, m = 2: 3² = 9. Вычитание по модулю: (pow(2, m, M) − 1) % M. Цикл из n или m умножений делает до 10⁹ шагов и не уложится в 3 с.",
					Statement:  `<p>В последние дни Алиса получила много подарков. Она решила упаковать их в коробки и отправить друзьям.</p><p>Есть <code>n</code> видов подарков. Подарки одного вида одинаковые (два подарка одного вида нельзя различить). Подарки разных видов различны (два подарка разных видов можно различить). Подарков каждого вида у Алисы очень много, поэтому можно считать, что у неё бесконечно много подарков каждого вида.</p><p>Также есть <code>m</code> коробок. Все они для разных людей, поэтому все коробки различны (считайте, что на коробках написаны имена <code>m</code> друзей). Например, такие два способа различны: подарок первого вида лежит в первой коробке, но не во второй; подарок первого вида лежит во второй коробке, но не в первой.</p><p>Алиса хочет упаковать подарки по таким правилам:</p><ul><li>в одну коробку она не положит больше одного подарка каждого вида, поэтому в каждой коробке подарки разных видов (каждая коробка содержит Subset из <code>n</code> видов, пустые коробки разрешены);</li><li>подарок каждого вида должен лежать хотя бы в одной коробке.</li></ul><p>Теперь Алиса хочет знать, сколько существует разных способов упаковать подарки. Помогите ей посчитать это число. Ответ может быть очень большим, поэтому выведите его по модулю <code>10<sup>9</sup> + 7</code>.</p><p>Смотрите примеры и пояснения к ним.</p><h3>Входные данные</h3><p>В первой строке записаны два целых числа <code>n</code> и <code>m</code> через пробел (<code>1 ≤ n, m ≤ 10<sup>9</sup></code>): число видов подарков и число коробок у Алисы.</p><h3>Выходные данные</h3><p>Выведите одно целое число: число способов упаковать подарки по правилам Алисы, по модулю <code>10<sup>9</sup> + 7</code>.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>1 3</pre><p><strong>Выходные данные:</strong></p><pre>7</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>2 2</pre><p><strong>Выходные данные:</strong></p><pre>9</pre><h3>Примечание</h3><p>В первом примере семь способов упаковать подарки:</p><ul><li><code>{1}{}{}</code></li><li><code>{}{1}{}</code></li><li><code>{}{}{1}</code></li><li><code>{1}{1}{}</code></li><li><code>{}{1}{1}</code></li><li><code>{1}{}{1}</code></li><li><code>{1}{1}{1}</code></li></ul><p>Во втором примере девять способов упаковать подарки:</p><ul><li><code>{}{1,2}</code></li><li><code>{1}{2}</code></li><li><code>{1}{1,2}</code></li><li><code>{2}{1}</code></li><li><code>{2}{1,2}</code></li><li><code>{1,2}{}</code></li><li><code>{1,2}{1}</code></li><li><code>{1,2}{2}</code></li><li><code>{1,2}{1,2}</code></li></ul><p>Например, способ <code>{2}{2}</code> неверный: подарок первого вида должен лежать хотя бы в одной коробке.</p><h3>Ограничения</h3><ul><li><code>1 ≤ n, m ≤ 10<sup>9</sup></code></li><li>Ограничение по времени: 1 секунда на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `1 3
`, Expected: text(`7
`)},
						{Input: `2 2
`, Expected: text(`9
`)},
						{Input: `1 1
`, Expected: text(`1
`)},
						{Input: `5 2
`, Expected: text(`243
`)},
						{Input: `1000000000 1000000000
`, Expected: text(`751201557
`)},
						{Input: `1 500000003
`, Expected: text(`0
`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:     "ma2-loop-cost",
					Type:   "choice",
					Prompt: "При обмене ключами по схеме Диффи-Хеллмана вычисляют gᵇ % p для показателя b = 10¹² и простого p. Сколько времени будет работать простой цикл for _ in range(b): r = r * g % p на сервере с Python (около 10⁷ простых шагов в секунду)?",
					Options: []string{
						"около 0,1 с - цикл легко уложится в лимит 3 с",
						"около 40 шагов (меньше 0,001 с) - цикл проходит за длину записи b",
						"около 10⁵ с (больше суток) - цикл нужно заменить на Binary Exponentiation",
						"около 10¹² с - длинное умножение замедляет шаг до 1 операции в секунду",
					},
					Answer:  2,
					Explain: "1. Простой цикл выполняет ровно b = 10¹² итераций. 2. При скорости 10⁷ шагов в секунду это займёт 10¹² / 10⁷ = 10⁵ секунд. 3. В сутках 86 400 секунд, поэтому 10⁵ с - больше суток, что полностью неприемлемо даже для одного запроса. 4. Binary Exponentiation (или pow(g, b, p)) использует 40 двоичных цифр числа 10¹² и решает задачу максимум за 80 умножений (доли миллисекунды).",
					OptionExplains: []string{
						"0,1 с получилось бы для b = 10⁶ (10⁶ / 10⁷ = 0,1), но здесь показатель b = 10¹² в миллион раз больше.",
						"40 - это число двоичных цифр у 10¹² (шагов цикла Binary Exponentiation), а не итераций простого цикла for _ in range(b).",
						"",
						"Поскольку % p берётся после каждого умножения, все промежуточные числа остаются меньше p, и один шаг выполняется за O(1), а не за секунду. Тем не менее 10¹² таких шагов всё равно занимают 10⁵ секунд.",
					},
				},
				{
					ID:      "ma2-steps",
					Type:    "short",
					Prompt:  "В функции Binary Exponentiation цикл while b > 0: на каждом шаге проверяет чётность b, возводит основание в квадрат по модулю и выполняет целочисленное деление b //= 2. Сколько раз выполнится тело цикла while при b = 100?",
					Answer:  "7",
					Explain: "1. На каждом шаге цикла b уменьшается как b //= 2, пока b > 0. 2. Проследим значения b в начале каждой итерации: 100, 50, 25, 12, 6, 3, 1 (после 1 станет 0, и цикл завершится). 3. Всего 7 значений - ровно столько же, сколько бит в двоичной записи 100 = 1100100₂ (или ⌊log₂ 100⌋ + 1 = 6 + 1 = 7).",
					CommonMistakes: map[string]string{
						"6":   "6 - это число делений ⌊log₂ 100⌋ = 6 до единицы, но не число шагов цикла: при b = 1 условие b > 0 всё ещё истинно, и на этом последнем шаге результат умножается на старшую степень основания.",
						"8":   "Лишняя итерация: при b = 1 деление 1 // 2 даёт 0, после чего цикл while b > 0 не запускается. Считать b = 0 как шаг не нужно.",
						"3":   "3 - это число единиц в двоичной записи 100 = 1100100₂ (столько раз умножается накопитель r), но цикл while работает и при чётных значениях b.",
						"100": "100 шагов делает простой цикл O(b), а Binary Exponentiation уменьшает показатель вдвое на каждом шаге за O(log b).",
					},
					WrongHint: "Выпишите значения b на входе в цикл while (100, 50, 25, ...) вплоть до 1 включительно и посчитайте длину этой последовательности.",
				},
				{
					ID:      "ma2-mults",
					Type:    "short",
					Prompt:  "При вычислении степени a⁷⁵ % m методом Binary Exponentiation (while b > 0:) накопитель результата r = r * a % m обновляется только тогда, когда текущее b нечётно (b % 2 == 1), после чего b //= 2. Сколько раз выполнится строка r = r * a % m при b = 75?",
					Answer:  "4",
					Explain: "1. Строка r = r * a % m срабатывает ровно в те шаги, когда текущее b нечётно, то есть в двоичной записи b на этом месте стоит 1. 2. Проследим b при делении на 2: 75 (неч), 37 (неч), 18 (чёт), 9 (неч), 4 (чёт), 2 (чёт), 1 (неч). 3. Нечётных значений четыре (75, 37, 9, 1), что совпадает с числом единиц в двоичной записи 75 = 1001011₂ (64 + 8 + 2 + 1).",
					CommonMistakes: map[string]string{
						"7":  "7 - это общее число шагов цикла while (число всех бит в 1001011₂). На чётных шагах (18, 4, 2) возводится в квадрат только a, а r не меняется.",
						"3":  "Вероятно, вы остановились перед b = 1 или пропустили один нечётный шаг. Значение b = 1 нечётное: именно на нём в r добавляется старшая степень a⁶⁴.",
						"11": "11 - это сумма всех умножений в цикле: 4 умножения r и 7 возведений a в квадрат. Вопрос спрашивает только про обновления r.",
						"75": "75 умножений делает обычный цикл O(b), но здесь показатель 75 разложен по степеням двойки.",
					},
					WrongHint: "Выпишите цепочку b = 75, 37, 18, ... до 1 и посчитайте только нечётные числа в ней (или единицы в двоичной записи 75).",
				},
				{
					ID:      "ma2-trace",
					Type:    "choice",
					Prompt:  "Вычисляем последнюю цифру 2¹¹ % 10 через Binary Exponentiation: в начале r = 1, a = 2, b = 11. На каждом шаге цикла при нечётном b делают r = r * a % 10, затем a = a * a % 10 и b //= 2. Какое значение будет у r сразу после второго шага цикла?",
					Options: []string{"2", "4", "6", "8"},
					Answer:  3,
					Explain: "1. Начало: r = 1, a = 2, b = 11. 2. Шаг 1: b = 11 нечётное, поэтому r = 1 · 2 % 10 = 2; затем a = 2 · 2 % 10 = 4 и b = 11 // 2 = 5. 3. Шаг 2: b = 5 нечётное, поэтому r = 2 · 4 % 10 = 8; затем a = 4 · 4 % 10 = 6 и b = 5 // 2 = 2. 4. Сразу после второго шага переменная r равна 8 (и она уже не изменится до конца: 2¹¹ = 2048).",
					OptionExplains: []string{
						"2 - это значение r после первого шага. На втором шаге b = 5 тоже нечётное, поэтому r ещё раз умножается на текущее a = 4.",
						"4 - это значение основания a после первого шага (или результат ошибочного порядка, где a возвели в квадрат раньше умножения r на первом шаге).",
						"6 - это новое основание a = 4 · 4 % 10 = 6 после второго шага, а не накопитель результата r.",
						"",
					},
				},
				{
					ID:       "ma2-code",
					Type:     "code",
					Prompt:   "Функция вычисляет (aᵇ) % m за O(log b) умножений (так работает, например, вычисление секретных ключей по большому модулю). Какое условие должно стоять на месте ___?",
					Language: "python",
					Code: `def power(a, b, m):
    r = 1
    a %= m
    while b > 0:
        if ___:
            r = r * a % m
        a = a * a % m
        b //= 2
    return r`,
					Options: []string{"b % 2 == 1", "a % 2 == 1", "r % 2 == 1", "b % 2 == 0"},
					Answer:  0,
					Explain: "1. В начале каждого шага переменная a хранит очередную степень двойки исходного основания (a₀¹, a₀², a₀⁴, ...) по модулю m. 2. Этот множитель должен войти в произведение только тогда, когда текущий младший бит показателя b равен 1, то есть b % 2 == 1. 3. Инвариант r · aᵇ % m сохраняется: при b = 2q + 1 выносим один множитель a в r, оставляя (a²) в степени q.",
					OptionExplains: []string{
						"",
						"Проверка чётности основания a не связана с двоичной записью показателя b. Например, при a = 3, b = 2, m = 7 код умножит r на 3 на первом шаге (где b чётное), а на втором пропустит, вернув 3 вместо 2.",
						"Переменная r - это текущий остаток произведения по модулю m, её чётность ничего не говорит о битах показателя b. Например, вызов power(2, 2, 7) вернёт 2 вместо 4.",
						"Это инвертированное условие: r умножается на нулевые биты b вместо единичных. Уже при b = 1 цикл не умножит r на a и вернёт 1 вместо a % m.",
					},
				},
				{
					ID:      "ma2-last-digit",
					Type:    "short",
					Prompt:  "Сверхбольшое число операций в системе задаётся степенью 3²⁰³⁵, а контроллер сохраняет только его последнюю цифру (3²⁰³⁵ % 10). Какую цифру запишет контроллер?",
					Answer:  "7",
					Explain: "1. Выпишем последние цифры степеней тройки, начиная с 3¹: 3¹ → 3, 3² → 9, 3³ → 7, 3⁴ → 1, 3⁵ → 3... Они повторяются с периодом 4. 2. Показатель можно уменьшать по модулю длины цикла (4), но не по модулю 10: поделим 2035 на 4 и найдём 2035 = 4 · 508 + 3. 3. Остаток 3 означает 3-ю степень в цикле [3, 9, 7, 1]: это 3³ % 10 = 27 % 10 = 7.",
					CommonMistakes: map[string]string{
						"3": "Вероятно, вы заменили показатель 2035 его последней цифрой (2035 % 10 = 5) и получили 3⁵ % 10 = 3. Показатель нельзя брать по модулю m = 10: его уменьшают только по модулю длины цикла степеней, то есть по модулю 4.",
						"1": "Частая ошибка индексации с нуля: остаток 2035 % 4 = 3 означает третью степень в цикле (3³ = 27 → 7), а не элемент с индексом 3 в списке [3, 9, 7, 1].",
						"9": "9 получается у 3², то есть при остатке 2 от деления на 4, но 2035 = 4 · 508 + 3 даёт остаток 3.",
						"5": "5 - это (3 · 2035) % 10, если умножить основание на показатель вместо возведения в степень.",
					},
					WrongHint: "Выпишите цикл последних цифр 3¹, 3², 3³, 3⁴ (длина цикла 4) и замените показатель 2035 на его остаток от деления на 4.",
				},
				{
					ID:      "ma2-subtract",
					Type:    "choice",
					Prompt:  "При подсчёте допустимых конфигураций в программе уже вычислены x = pow(3, n, M) и y = pow(2, n, M). Какое выражение в Python всегда даёт остаток (3ⁿ − 2ⁿ) % M в пределах от 0 до M − 1?",
					Options: []string{"x - y", "abs(x - y)", "(x - y) % M", "x % M - y % M"},
					Answer:  2,
					Explain: "1. Хотя 3ⁿ ≥ 2ⁿ, их остатки по модулю M могут идти в обратном порядке: например, при M = 7 и n = 2 имеем x = 3² % 7 = 2, а y = 2² % 7 = 4, откуда x − y = −2. 2. В Python операция % с положительным M переводит отрицательную разность в верный положительный остаток: (−2) % 7 = 5, что совпадает с (9 − 4) % 7 = 5. 3. Поэтому после вычитания остатков нужно снова взять % M: (x - y) % M.",
					OptionExplains: []string{
						"Если x < y (например, при M = 7, n = 2 получаем x = 2 и y = 4), разность x − y = −2 будет отрицательной и не попадёт в отрезок от 0 до M − 1.",
						"Модуль числа меняет знак неправильно: при M = 7 и n = 2 вместо 9 − 4 = 5 выражение abs(2 − 4) вернёт 2, хотя 5 ≢ 2 (mod 7).",
						"",
						"x и y уже лежат от 0 до M − 1, поэтому x % M - y % M равно просто x - y и без общего % M после вычитания всё так же может стать отрицательным.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Бинарное возведение в степень", URL: "https://ru.algorithmica.org/cs/algebra/binpow/", Source: "Алгоритмика"},
				{Title: "Быстрое возведение в степень", URL: "https://neerc.ifmo.ru/wiki/index.php?title=Быстрое_возведение_в_степень", Source: "Викиконспекты ИТМО"},
				{Title: "Алгоритмы быстрого возведения в степень", URL: "https://ru.wikipedia.org/wiki/Алгоритмы_быстрого_возведения_в_степень", Source: "Википедия"},
				{Title: "Функция pow", URL: "https://docs.python.org/3/builtins/functions.html#pow", Source: "Python docs (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "ma2-binpow",
					Title: "3¹³ по модулю 7: Binary Exponentiation",
					Frames: []sets.FigureFrame{
						{Caption: "Шаг 1: b = 13 нечётно, r = 1 · 3 = 3. Затем a = 3 · 3 % 7 = 2, b = 6.", Rows: []sets.FigureRow{
							{Label: "b", Cells: []any{13, "", "", ""}, Marked: []int{0}},
							{Label: "b % 2", Cells: []any{1, "", "", ""}, Marked: []int{0}},
							{Label: "a в начале шага", Cells: []any{3, "", "", ""}, Marked: []int{0}},
							{Label: "r после шага", Cells: []any{3, "", "", ""}, Marked: []int{0}},
						}},
						{Caption: "Шаг 2: b = 6 чётно, r не меняется. a = 2 · 2 % 7 = 4, b = 3.", Rows: []sets.FigureRow{
							{Label: "b", Cells: []any{13, 6, "", ""}, Marked: []int{1}},
							{Label: "b % 2", Cells: []any{1, 0, "", ""}, Marked: []int{1}},
							{Label: "a в начале шага", Cells: []any{3, 2, "", ""}, Marked: []int{1}},
							{Label: "r после шага", Cells: []any{3, 3, "", ""}, Marked: []int{1}},
						}},
						{Caption: "Шаг 3: b = 3 нечётно, r = 3 · 4 % 7 = 5. Затем a = 4 · 4 % 7 = 2, b = 1.", Rows: []sets.FigureRow{
							{Label: "b", Cells: []any{13, 6, 3, ""}, Marked: []int{2}},
							{Label: "b % 2", Cells: []any{1, 0, 1, ""}, Marked: []int{2}},
							{Label: "a в начале шага", Cells: []any{3, 2, 4, ""}, Marked: []int{2}},
							{Label: "r после шага", Cells: []any{3, 3, 5, ""}, Marked: []int{2}},
						}},
						{Caption: "Шаг 4: b = 1 нечётно, r = 5 · 2 % 7 = 3, затем b = 0. Ответ 3. 4 возведения в квадрат и 3 умножения r вместо 13 умножений.", Rows: []sets.FigureRow{
							{Label: "b", Cells: []any{13, 6, 3, 1}, Marked: []int{3}},
							{Label: "b % 2", Cells: []any{1, 0, 1, 1}, Marked: []int{3}},
							{Label: "a в начале шага", Cells: []any{3, 2, 4, 2}, Marked: []int{3}},
							{Label: "r после шага", Cells: []any{3, 3, 5, 3}, Marked: []int{3}},
						}},
					},
				},
				{
					ID:    "ma2-cycle",
					Title: "Последние цифры степеней 7",
					Frames: []sets.FigureFrame{
						{Caption: "n от 1 до 4: цифры 7, 9, 3, 1. Следующая цифра - остаток (цифра · 7) % 10.", Rows: []sets.FigureRow{
							{Label: "n", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8}},
							{Label: "7ⁿ", Cells: []any{7, 49, 343, 2401, 16807, 117649, 823543, 5764801}},
							{Label: "последняя цифра", Cells: []any{7, 9, 3, 1, 7, 9, 3, 1}, Marked: []int{0, 1, 2, 3}, Window: &[2]int{0, 3}},
						}},
						{Caption: "n от 5 до 8: те же цифры, период 4. Для 7²⁰²⁶: 2026 = 4 · 506 + 2, цифра 9.", Rows: []sets.FigureRow{
							{Label: "n", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8}},
							{Label: "7ⁿ", Cells: []any{7, 49, 343, 2401, 16807, 117649, 823543, 5764801}},
							{Label: "последняя цифра", Cells: []any{7, 9, 3, 1, 7, 9, 3, 1}, Marked: []int{4, 5, 6, 7}, Window: &[2]int{4, 7}},
						}},
					},
				},
			},
		},
		{
			Title:         "Деление по модулю",
			Summary:       "Деление заменяем умножением на обратный элемент. Малая теорема Ферма даёт его через pow(b, p − 2, p), и одна pow считает ответ-дробь P/Q. Таблицы Factorial и обратных Factorial делят на k! и считают число разных порядков букв.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 1}, {Set: "modular-arithmetic", Chapter: 1}},
			Lesson:        lesson3,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/prime-arrangements/",
					Number:     number(1175),
					Title:      "Prime Arrangements",
					Difficulty: "easy",
					Topics:     []string{"Math", "Factorial", "Permutations"},
					Note:       "Пусть k - число простых чисел от 1 до n. Проверять делители достаточно до √x: если x = d · e и d ≤ e, то d² ≤ x и d ≤ √x. Простые стоят на k простых номерах в любом порядке, остальные n − k чисел на остальных номерах. Ответ k! · (n − k)! по модулю 10⁹ + 7. Время: O(n√n) для проверки простоты делителями и O(n) умножений. Память: O(1). Для n = 5: простые 2, 3, 5, ответ 3! · 2! = 12. Factorial считайте с % после каждого умножения: 100! без модуля имеет 158 цифр.",
					Statement: `<p>Верните число Permutations чисел от <code>1</code> до <code>n</code>, в которых простые числа стоят на простых номерах (номера начинаются с 1).</p><p><em>(Напомним: целое число простое, если оно больше 1 и его нельзя записать как произведение двух целых положительных чисел, каждое из которых меньше него.)</em></p><p>Ответ может быть большим, поэтому <strong>верните его остаток от деления на <code>10<sup>9</sup> + 7</code></strong>.</p><p>Метод класса <code>Solution</code>: <code>def numPrimeArrangements(self, n: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 5
<strong>Выход:</strong> 12
<strong>Пояснение:</strong> например, [1,2,5,4,3] подходит, а [5,2,3,4,1] не подходит: простое число 5 стоит на номере 1.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 100
<strong>Выход:</strong> 682289015</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 100</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "numPrimeArrangements"}, Cases: []sets.TestCase{
						{Input: "[5]", Expected: text("12")},
						{Input: "[100]", Expected: text("682289015")},
						{Input: "[1]", Expected: text("1")},
						{Input: "[2]", Expected: text("1")},
						{Input: "[3]", Expected: text("2")},
						{Input: "[10]", Expected: text("17280")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/2008/F",
					Title:      "Sakurako's Box",
					Difficulty: "medium",
					Topics:     []string{"Math", "Number Theory", "Probability and Statistics"},
					Note:       "Codeforces, рейтинг 1400. Эта задача сложнее других задач главы, кроме Codeforces 1569C. Пусть S - сумма чисел набора. Раскрытие (a_1 + ... + a_n)² даёт сумму квадратов плюс удвоенную сумму произведений пар (каждая пара входит дважды), поэтому сумма произведений равна (S² − сумма квадратов) / 2, а пар n(n − 1) / 2. Значит, ответ (S² − сумма квадратов) / (n(n − 1)): умножьте на pow(n(n − 1) % M, M − 2, M), M = 10⁹ + 7. Время: O(n + log M) на набор. Память: O(1) дополнительной при чтении по одному числу. Для [1, 1, 2]: (16 − 6) / 2 = 5, 5/3 даёт 666666673. Проверка всех пар делает n(n − 1)/2 умножений: при n = 200 000 почти 2 · 10¹⁰.",
					Statement: `<p>У Сакурако есть коробка с <code>n</code> шарами. У каждого шара есть значение. Она хочет поспорить с подругой: если подруга случайно вытащит из коробки два шара (это два разных шара, но их значения могут быть равны), то произведение их значений будет равно числу, которое загадала Сакурако.</p><p>У Сакурако учёная степень по теории вероятностей. Она решила загадать математическое ожидание произведения. Но она забыла, как его считать. Помогите Сакурако: найдите математическое ожидание произведения двух элементов Array.</p><p>Можно показать, что математическое ожидание имеет вид <code>P/Q</code>, где <code>P</code> и <code>Q</code> - целые неотрицательные числа и <code>Q ≠ 0</code>. Выведите <code>P · Q<sup>−1</sup></code> по модулю <code>10<sup>9</sup> + 7</code>, где <code>Q<sup>−1</sup></code> - обратный элемент <code>Q</code>.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>): количество наборов входных данных.</p><p>В первой строке каждого набора записано одно целое число <code>n</code> (<code>2 ≤ n ≤ 2 · 10<sup>5</sup></code>): число элементов Array.</p><p>Во второй строке набора записаны <code>n</code> целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> (<code>0 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code>): элементы Array.</p><p>Гарантируется, что сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите значение <code>P · Q<sup>−1</sup></code> по модулю <code>10<sup>9</sup> + 7</code>.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3
3
3 2 3
4
2 2 2 4
5
1 2 3 4 5</pre><p><strong>Выходные данные:</strong></p><pre>7
6
500000012</pre><h3>Примечание</h3><p>В первом наборе подруга Сакурако может вытащить такие пары шаров: <code>(a<sub>1</sub>, a<sub>2</sub>)</code>, <code>(a<sub>1</sub>, a<sub>3</sub>)</code>, <code>(a<sub>2</sub>, a<sub>3</sub>)</code>. Их произведения равны <code>3 · 2 = 6</code>, <code>3 · 3 = 9</code>, <code>3 · 2 = 6</code>, поэтому математическое ожидание равно <code>(6 + 9 + 6) / 3 = 7</code>.</p><p>Во втором наборе подруга Сакурако может вытащить такие пары шаров: <code>(a<sub>1</sub>, a<sub>2</sub>)</code>, <code>(a<sub>1</sub>, a<sub>3</sub>)</code>, <code>(a<sub>1</sub>, a<sub>4</sub>)</code>, <code>(a<sub>2</sub>, a<sub>3</sub>)</code>, <code>(a<sub>2</sub>, a<sub>4</sub>)</code>, <code>(a<sub>3</sub>, a<sub>4</sub>)</code>. Их произведения равны <code>2 · 2 = 4</code>, <code>2 · 2 = 4</code>, <code>2 · 4 = 8</code>, <code>2 · 2 = 4</code>, <code>2 · 4 = 8</code>, <code>2 · 4 = 8</code>, поэтому математическое ожидание равно <code>(4 + 4 + 8 + 4 + 8 + 8) / 6 = 36 / 6 = 6</code>.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>2 ≤ n ≤ 2 · 10<sup>5</sup></code></li><li><code>0 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `3
3
3 2 3
4
2 2 2 4
5
1 2 3 4 5
`, Expected: text(`7
6
500000012
`)},
						{Input: `1
2
0 0
`, Expected: text(`0
`)},
						{Input: `1
2
1000000000 1000000000
`, Expected: text(`49
`)},
						{Input: `1
3
1 1 2
`, Expected: text(`666666673
`)},
						{Input: `1
4
0 1000000000 0 1000000000
`, Expected: text(`166666676
`)},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1569/C",
					Title:      "Jury Meeting",
					Difficulty: "medium",
					Topics:     []string{"Math", "Combinatorics", "Factorial", "Permutations"},
					Note:       "Codeforces, рейтинг 1500. Эта задача сложнее других задач главы. Если максимум встречается хотя бы два раза, подходят все n! порядков: до конца раундов другой обладатель максимума разделяет две подряд идущие задачи одного члена. Иначе пусть k - число членов жюри со значением максимум − 1. Порядок плохой, если обладатель максимума идёт после всех этих k членов: по симметрии среди k + 1 таких человек каждый попадает на последнее место в 1/(k + 1) доле от всех n! порядков, то есть плохих n!/(k + 1). Ответ n! − n!/(k + 1) по модулю M = 998244353: деление заменяют умножением на обратный элемент k + 1. Время: O(n + log M) на набор. Память: O(n) для чисел набора. Для [2, 2, 3]: 3! − 3!/3 = 4. Остаток n! % M нельзя делить на k + 1 оператором //: для n = 13 и k = 3 получится неверный ответ.",
					Statement: `<p><code>n</code> человек собрались на заседание жюри будущего соревнования. <code>i</code>-й член жюри придумал <code>a<sub>i</sub></code> задач, и члены жюри хотят рассказать их друг другу.</p><p>Сначала жюри выбирает порядок, в котором члены жюри будут рассказывать задачи. Пусть это Permutation <code>p</code> чисел от <code>1</code> до <code>n</code> (Array длины <code>n</code>, в котором каждое целое число от <code>1</code> до <code>n</code> встречается ровно один раз).</p><p>Затем обсуждение идёт так:</p><ul><li>если у члена жюри <code>p<sub>1</sub></code> остались задачи, он рассказывает остальным одну задачу. Иначе его пропускают;</li><li>если у члена жюри <code>p<sub>2</sub></code> остались задачи, он рассказывает остальным одну задачу. Иначе его пропускают;</li><li>...;</li><li>если у члена жюри <code>p<sub>n</sub></code> остались задачи, он рассказывает остальным одну задачу. Иначе его пропускают;</li><li>если у кого-то ещё остались задачи, всё повторяется с начала. Иначе обсуждение заканчивается.</li></ul><p>Permutation <code>p</code> называется <strong>хорошей</strong>, если ни один член жюри не рассказывает две или больше своих задач подряд.</p><p>Посчитайте число хороших Permutations. Ответ может быть очень большим, поэтому выведите его по модулю <code>998 244 353</code>.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>): количество наборов входных данных.</p><p>В первой строке набора записано одно целое число <code>n</code> (<code>2 ≤ n ≤ 2 · 10<sup>5</sup></code>): число членов жюри.</p><p>Во второй строке набора записаны <code>n</code> целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> (<code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code>): <code>a<sub>i</sub></code> - число задач, которые придумал <code>i</code>-й член жюри.</p><p>Сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите одно целое число: число хороших Permutations по модулю <code>998 244 353</code>.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>4
2
1 2
3
5 5 5
4
1 3 3 7
6
3 4 2 1 3 3</pre><p><strong>Выходные данные:</strong></p><pre>1
6
0
540</pre><h3>Примечание</h3><p>Разберём первый набор примера. Есть две Permutations: <code>p = [1, 2]</code> и <code>p = [2, 1]</code>. Для <code>p = [1, 2]</code> обсуждение идёт так:</p><ol><li>первый член жюри рассказывает задачу;</li><li>второй член жюри рассказывает задачу;</li><li>у первого члена жюри задач не осталось, его пропускают;</li><li>второй член жюри рассказывает задачу.</li></ol><p>Второй член жюри рассказал две задачи подряд, поэтому эта Permutation не хорошая.</p><p>Для <code>p = [2, 1]</code> обсуждение идёт так:</p><ol><li>второй член жюри рассказывает задачу;</li><li>первый член жюри рассказывает задачу;</li><li>второй член жюри рассказывает задачу.</li></ol><p>Эта Permutation хорошая.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>2 ≤ n ≤ 2 · 10<sup>5</sup></code></li><li><code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `4
2
1 2
3
5 5 5
4
1 3 3 7
6
3 4 2 1 3 3
`, Expected: text(`1
6
0
540
`)},
						{Input: `1
2
7 7
`, Expected: text(`2
`)},
						{Input: `1
3
1 1 3
`, Expected: text(`0
`)},
						{Input: `1
3
2 2 3
`, Expected: text(`4
`)},
						{Input: `1
5
1000000000 999999999 1 1 1
`, Expected: text(`60
`)},
						{Input: `1
13
5 4 4 4 1 1 1 1 1 1 1 1 1
`, Expected: text(`677288188
`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/count-anagrams/",
					Number:     number(2514),
					Title:      "Count Anagrams",
					Difficulty: "hard",
					Topics:     []string{"Hash Table", "Math", "String", "Combinatorics", "Counting", "Factorial"},
					Note:       "Для слова длины L с частотами букв c1, c2, … число разных порядков букв равно L! / (c1! · c2! · …), потому что при нумерации одинаковых букв каждое слово повторяется c1! · c2! · ... раз. Перемножьте ответы слов. Деление замените умножением на inv_fact из таблицы. n - длина s, M = 10⁹ + 7. Время: O(n + log M): таблицы и один проход. Память: O(n) для двух таблиц. Для \"too hot\": 3!/2! = 3 и 3! = 6, ответ 18. Точные Factorial при n = 10⁵ имеют сотни тысяч цифр: это медленнее и требует больше памяти.",
					Statement: `<p>Дана String <code>s</code> из одного или нескольких слов. Соседние слова разделены одним пробелом <code>' '</code>.</p><p>String <code>t</code> называется <strong>анаграммой</strong> String <code>s</code>, если <code>i</code>-е слово <code>t</code> - это Permutation букв <code>i</code>-го слова <code>s</code>.</p><ul><li>Например, <code>"acb dfe"</code> - анаграмма <code>"abc def"</code>, а <code>"def cab"</code> и <code>"adc bef"</code> - нет.</li></ul><p>Верните число <strong>разных анаграмм</strong> <code>s</code>. Ответ может быть очень большим, поэтому верните его <strong>по модулю</strong> <code>10<sup>9</sup> + 7</code>.</p><p>Метод класса <code>Solution</code>: <code>def countAnagrams(self, s: str) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> s = "too hot"
<strong>Выход:</strong> 18
<strong>Пояснение:</strong> вот некоторые анаграммы данной String: "too hot", "oot hot", "oto toh", "too toh" и "too oht".</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> s = "aa"
<strong>Выход:</strong> 1
<strong>Пояснение:</strong> у данной String только одна анаграмма.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ s.length ≤ 10<sup>5</sup></code></li><li><code>s</code> состоит из строчных английских букв и пробелов <code>' '</code></li><li>между соседними словами ровно один пробел</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "countAnagrams"}, Cases: []sets.TestCase{
						{Input: "[\"too hot\"]", Expected: text("18")},
						{Input: "[\"aa\"]", Expected: text("1")},
						{Input: "[\"a\"]", Expected: text("1")},
						{Input: "[\"abc def\"]", Expected: text("36")},
						{Input: "[\"aab bba ccc\"]", Expected: text("9")},
						{Input: "[\"aaaaaaaaaaaaaaabbbbbbbbbbbbbbb\"]", Expected: text("155117520")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:     "ma3-divide-rem",
					Type:   "choice",
					Prompt: "В задаче ответ равен точному частному 18 / 6 = 3, и его нужно вывести по модулю 7 (верно: 3 % 7 = 3). Ученик заменяет оба числа остатками и считает (18 % 7) // (6 % 7). Что получится и почему этот способ неверен?",
					Options: []string{
						"3 - деление, как умножение, переносится на остатки",
						"0 - потому что 4 // 6 = 0: остатки нельзя делить через //, нужно умножить 4 на обратный элемент к 6",
						"0 - потому что 18 не делится на 7 нацело, и ответ по модулю 7 всегда равен 0",
						"4 - потому что 18 % 7 = 4, а деление на 6 остаток не меняет",
					},
					Answer:  1,
					Explain: "1. Вычислим ошибочное выражение: 18 % 7 = 4, 6 % 7 = 6, и целочисленное деление 4 // 6 даёт 0 вместо 3. 2. В отличие от сложения, вычитания и умножения, деление на остатки не переносится. 3. Правильно заменить деление на 6 умножением на его обратный элемент по модулю 7: это 6, так как 6 · 6 = 36 = 5 · 7 + 1. Тогда 4 · 6 % 7 = 24 % 7 = 3.",
					OptionExplains: []string{
						"Остатки 18 % 7 = 4 и 6 % 7 = 6 приводят к 4 // 6 = 0, а не к 3. Деление на b по модулю заменяют умножением на обратный элемент к b.",
						"",
						"Остаток 18 % 7 тут ни при чём: число 18 кратно 6, и остаток дроби 18 / 6 по модулю 7 равен 3. Ошибка возникла именно из-за использования // на остатках вместо обратного элемента.",
						"4 - это остаток числителя 18 % 7, без учёта деления на 6. Умножение 4 на обратный элемент 6⁻¹ ≡ 6 (mod 7) даёт верный ответ 24 % 7 = 3.",
					},
				},
				{
					ID:      "ma3-inverse",
					Type:    "short",
					Prompt:  "Чтобы заменить деление на 3 в задачах с простым модулем 13, нужен обратный элемент числа 3 по модулю 13: такое целое x от 1 до 12, для которого (3 · x) % 13 == 1. Чему равен x?",
					Answer:  "9",
					Explain: "1. Нам нужно решить сравнение 3 · x ≡ 1 (mod 13) для x от 1 до 12. 2. Проверим малые кратные 13, прибавляя 1: 13 + 1 = 14 не делится на 3, а 2 · 13 + 1 = 27 делится, и 27 / 3 = 9. 3. Проверка: 3 · 9 = 27 = 13 · 2 + 1, остаток равен 1. Тот же результат даёт малая теорема Ферма: pow(3, 13 − 2, 13) = 3¹¹ % 13 = 177 147 % 13 = 9.",
					CommonMistakes: map[string]string{
						"1":  "1 даёт вызов pow(3, 12, 13), но показатель p − 1 = 12 по малой теореме Ферма всегда возвращает 1. Для обратного элемента нужен показатель p − 2 = 11, а 3 · 1 = 3 ≠ 1.",
						"4":  "4 = 13 // 3 - это целочисленное деление модуля на число: 3 · 4 = 12 ≡ −1 ≢ 1 (mod 13).",
						"11": "11 = 13 − 2 - это показатель степени в формуле pow(3, p − 2, p), а не сам обратный элемент: нужно ещё возвести 3 в степень 11 по модулю 13.",
						"10": "10 = 13 − 3 - это дополнение до 0 (3 + 10 = 13 ≡ 0), а для обратного элемента произведение должно давать 1 (3 · 10 = 30 ≡ 4 ≠ 1).",
					},
					WrongHint: "Перебирайте кратные 13 вида 13 · t + 1 (14, 27, ...), пока число не разделится на 3, или вычислите pow(3, 11, 13).",
				},
				{
					ID:      "ma3-fermat-exp",
					Type:    "choice",
					Prompt:  "В олимпиадных задачах при простом модуле M = 998244353 деление на число b (не кратное M) заменяют умножением на обратный элемент. Какой вызов в Python находит его за O(log M)?",
					Options: []string{"pow(b, M - 1, M)", "pow(b, M - 2, M)", "pow(b, M, M)", "pow(b, M - 2, M - 1)"},
					Answer:  1,
					Explain: "1. По малой теореме Ферма для простого M и числа b, не кратного M, верно b^(M − 1) ≡ 1 (mod M). 2. Выделим один множитель b: b · b^(M − 2) ≡ 1 (mod M). 3. По определению число b^(M − 2) % M и есть обратный элемент к b, а встроенная pow(b, M - 2, M) вычисляет его методом Binary Exponentiation примерно за 60 умножений (O(log M)).",
					OptionExplains: []string{
						"По малой теореме Ферма pow(b, M - 1, M) всегда возвращает 1, а не обратный элемент: ведь для b ≢ 1 (mod M) произведение b · 1 = b ≢ 1.",
						"",
						"Умножая b^(M − 1) ≡ 1 на b, получаем b^M ≡ b (mod M): этот вызов вернёт само b % M, а не обратный элемент.",
						"Модуль в третьем аргументе обязан оставаться M = 998244353, а не M − 1. В итоге остаток берётся по совсем другому (даже чётному) модулю.",
					},
				},
				{
					ID:      "ma3-no-inverse",
					Type:    "choice",
					Prompt:  "Обратный элемент к числу b по модулю m существует не всегда, и это зависит не только от простоты m. По какому из этих модулей у числа b = 4 НЕТ обратного элемента?",
					Options: []string{"7", "9", "10", "15"},
					Answer:  2,
					Explain: "1. Обратный элемент к b по модулю m существует тогда и только тогда, когда у b и m нет общего делителя больше 1. 2. Если общий делитель d > 1 есть, то любое число вида 4 · x − m · q кратно d и не может равняться 1. 3. Из вариантов 7, 9, 10, 15 общий делитель больше 1 с числом 4 имеет только 10 (общий делитель 2): 4 · x всегда чётное и при делении на 10 даёт только чётные остатки 0, 2, 4, 6, 8, никогда не 1.",
					OptionExplains: []string{
						"7 - простое число и не делит 4: обратный элемент есть, это 2 (4 · 2 = 8 = 7 + 1).",
						"Хотя 9 составное, у 4 и 9 нет общих делителей больше 1, поэтому обратный элемент существует и равен 7 (4 · 7 = 28 = 3 · 9 + 1). Правда, искать его нужно иначе: формула pow(4, 9 − 2, 9) здесь уже не работает.",
						"",
						"Хотя 15 составное, у 4 и 15 нет общего делителя больше 1: обратный элемент равен самому 4 (4 · 4 = 16 = 15 + 1).",
					},
				},
				{
					ID:      "ma3-half",
					Type:    "short",
					Prompt:  "При подсчёте математического ожидания в задаче (как в Codeforces 2008F) точный ответ оказался равен дроби 1/2. Какое целое число от 0 до 10 нужно вывести по простому модулю M = 11?",
					Answer:  "6",
					Explain: "1. Дробь P/Q по простому модулю M определяется как (P % M) · Q⁻¹ % M, здесь 1 · 2⁻¹ % 11. 2. Нам нужен такой остаток x от 1 до 10, что 2 · x ≡ 1 (mod 11). 3. Так как 11 + 1 = 12 делится на 2, получаем x = 12 / 2 = 6 (проверка по малой теореме Ферма: pow(2, 9, 11) = 512 % 11 = 6; по модулю 10⁹ + 7 так же получают 500000004).",
					CommonMistakes: map[string]string{
						"0": "0 даёт целочисленное деление 1 // 2, но остатки нельзя делить через //: проверка 2 · 0 = 0 ≢ 1 (mod 11).",
						"5": "5 = 11 // 2 не подходит: 2 · 5 = 10 ≡ −1 ≢ 1 (mod 11). Чтобы получить 12 = 11 + 1, делят пополам (11 + 1) / 2 = 6.",
						"2": "2 - это сам знаменатель Q, а умножать нужно на его обратный элемент: 1 · 2 = 2, но 2 · 2 = 4 ≢ 1 (mod 11).",
						"9": "9 = 11 − 2 - это показатель в формуле pow(2, 11 - 2, 11), а не её результат 2⁹ % 11 = 6.",
					},
					WrongHint: "Подберите x так, чтобы 2 · x давало остаток 1 при делении на 11, то есть решите 2 · x = 11 + 1.",
				},
				{
					ID:       "ma3-inv-code",
					Type:     "code",
					Prompt:   "Чтобы не вызывать pow много раз, таблицу обратных Factorial inv_fact[0..N] строят одним проходом назад от inv_fact[N] по простому модулю M > N. Что должно стоять на месте ___?",
					Language: "python",
					Code: `inv_fact[N] = pow(fact[N], M - 2, M)
for i in range(N, 0, -1):
    inv_fact[i - 1] = ___`,
					Options: []string{"inv_fact[i] * (i - 1) % M", "inv_fact[i] // i", "inv_fact[i] * i % M", "inv_fact[i] * (i + 1) % M"},
					Answer:  2,
					Explain: "1. По определению inv_fact[i] ≡ 1 / i! (mod M). 2. Чтобы получить 1 / (i − 1)!, нужно умножить 1 / i! на i: ведь i / i! = 1 / (i − 1)! (на первом шаге при i = N получаем inv_fact[N − 1] = inv_fact[N] * N % M). 3. Проверка по модулю 7: 6! = 720 ≡ 6, inv_fact[6] = 6, тогда inv_fact[5] = 6 · 6 % 7 = 1 (и правда, 5! = 120 ≡ 1).",
					OptionExplains: []string{
						"С множителем (i − 1) вычисляется не (i − 1)!⁻¹, а на последнем шаге цикла (при i = 1) получится inv_fact[0] = inv_fact[1] · 0 = 0 вместо 1, что испортит все формулы с 0!.",
						"Целочисленное деление остатков // даёт неверный результат: например, при M = 7 и i = 6 выражение inv_fact[6] // 6 = 6 // 6 = 1 вернётся случайно, а уже на следующем шаге 1 // 5 = 0 вместо 5.",
						"",
						"На шаге с индексом i обратный элемент inv_fact[i] равен 1 / i!, поэтому для перехода к 1 / (i − 1)! нужно умножать на i, а не на i + 1. Иначе при N = 6, M = 7 на первом же шаге получится inv_fact[5] = 6 · 7 % 7 = 0, и обнулится вся таблица.",
					},
				},
				{
					ID:     "ma3-table-cost",
					Type:   "choice",
					Prompt: "В программе задано N = 2 · 10⁵ и M = 10⁹ + 7. Сколько примерно умножений по модулю потребуется, если вычислять каждый элемент inv_fact[i] отдельным вызовом pow(fact[i], M − 2, M) вместо обратного прохода?",
					Options: []string{
						"около 45 умножений - O(log M), ведь показатель M − 2 один и тот же",
						"около 2 · 10⁵ умножений - O(N), столько же, сколько при обратном проходе",
						"около 10⁷ умножений - O(N log M), примерно в 45 раз больше обратного прохода",
						"около 2 · 10¹⁴ умножений - O(N · M), как при Brute Force обратных элементов",
					},
					Answer:  2,
					Explain: "1. Показатель M − 2 = 1 000 000 005 состоит из 30 двоичных цифр, среди которых 15 единиц: каждый вызов pow делает 30 возведений в квадрат и 15 умножений результата, всего 45 умножений по модулю. 2. Для N = 2 · 10⁵ элементов суммарно выходит 2 · 10⁵ · 45 = 9 · 10⁶ ≈ 10⁷ умножений (O(N log M)). 3. Обратный проход делает одну pow (45 умножений) и N = 2 · 10⁵ умножений, то есть в 45 раз меньше (около 2 · 10⁵).",
					OptionExplains: []string{
						"45 умножений стоит только один вызов pow, но для каждого i от 1 до N основание fact[i] новое, поэтому цикл вызывает pow ровно N = 2 · 10⁵ раз.",
						"2 · 10⁵ умножений делает как раз обратный проход с одной pow в конце. Отдельные pow на каждый индекс тратят ещё по ~45 умножений на элемент.",
						"",
						"2 · 10¹⁴ получилось бы при Brute Force кандидатов x от 1 до M − 1 для каждого элемента (O(N · M)). Здесь используется Binary Exponentiation за O(log M) на вызов.",
					},
				},
				{
					ID:      "ma3-level",
					Type:    "short",
					Prompt:  "Генератор паролей перебирает все уникальные анаграммы слова \"level\", используя все его 5 букв ровно с теми же частотами (как в задаче LeetCode 2514). Сколько разных String получится?",
					Answer:  "30",
					Explain: "1. В слове \"level\" ровно L = 5 букв: 'l' встречается 2 раза, 'e' - 2 раза, 'v' - 1 раз. 2. Если бы все 5 букв были разными (например, l₁e₁ve₂l₂), вышло бы 5! = 120 порядков. 3. Но внутри каждого слова две 'l' можно поменять 2! = 2 способами и независимо две 'e' - ещё 2! = 2 способами, поэтому каждое уникальное слово посчитано 2! · 2! = 4 раза. 4. По правилу Product Rule делим: 5! / (2! · 2! · 1!) = 120 / 4 = 30 (в модульном коде умножают fact[5] на inv_fact[2] дважды).",
					CommonMistakes: map[string]string{
						"120": "120 = 5! - это число всех порядков при условии, что все буквы различны. Одинаковые 'l' и 'e' при смене мест не меняют итоговую String, поэтому каждое слово посчитано 2! · 2! = 4 раза.",
						"60":  "60 = 120 / 2 получается, если разделить на 2! только для одной повторяющейся буквы и забыть про вторую: в слове \"level\" повторяются и 'l' (2 раза), и 'e' (2 раза).",
						"24":  "24 получается при делении 120 на длину слова 5 или при вычитании, но число дубликатов каждого слова равно произведению Factorial частот: 2! · 2! = 4.",
						"15":  "15 = 120 / 8 возникает при ошибочном возведении 2 в степень 3 или лишнем делении ещё на 2.",
					},
					WrongHint: "Возьмите 5! = 120 и разделите на Factorial числа повторов каждой буквы: 2! за две 'l' и ещё 2! за две 'e'.",
				},
			},
			Links: []sets.Link{
				{Title: "Деление по модулю", URL: "https://ru.algorithmica.org/cs/modular/reciprocal/", Source: "Алгоритмика"},
				{Title: "Малая теорема Ферма", URL: "https://ru.wikipedia.org/wiki/Малая_теорема_Ферма", Source: "Википедия"},
				{Title: "Обратный элемент по модулю", URL: "https://cp-algorithms.com/algebra/module-inverse.html", Source: "cp-algorithms (англ.)"},
				{Title: "Factorial и обратные Factorial", URL: "https://usaco.guide/gold/combo", Source: "USACO Guide (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "ma3-fermat",
					Title: "Степени по модулю 7",
					Frames: []sets.FigureFrame{
						{Caption: "3⁶ = 729 = 7 · 104 + 1. Остаток 1, как говорит малая теорема Ферма при p = 7.", Rows: []sets.FigureRow{
							{Label: "k", Cells: []any{1, 2, 3, 4, 5, 6}},
							{Label: "3ᵏ % 7", Cells: []any{3, 2, 6, 4, 5, 1}, Marked: []int{5}},
						}},
						{Caption: "3⁵ % 7 = 5, и 3 · 5 = 15 даёт остаток 1. Значит, 5 - обратный элемент 3: pow(3, 5, 7) = 5.", Rows: []sets.FigureRow{
							{Label: "k", Cells: []any{1, 2, 3, 4, 5, 6}},
							{Label: "3ᵏ % 7", Cells: []any{3, 2, 6, 4, 5, 1}, Marked: []int{4}},
						}},
						{Caption: "У 2 остаток 1 появляется уже при k = 3, и 2⁶ % 7 тоже 1. Обратный элемент 2 равен 2⁵ % 7 = 4: 2 · 4 = 8.", Rows: []sets.FigureRow{
							{Label: "k", Cells: []any{1, 2, 3, 4, 5, 6}},
							{Label: "3ᵏ % 7", Cells: []any{3, 2, 6, 4, 5, 1}},
							{Label: "2ᵏ % 7", Cells: []any{2, 4, 1, 2, 4, 1}, Marked: []int{4}},
						}},
					},
				},
				{
					ID:    "ma3-tables",
					Title: "Таблицы fact и inv_fact по модулю 7",
					Frames: []sets.FigureFrame{
						{Caption: "fact[i] = fact[i − 1] · i % 7, всего 6 умножений. 4! = 24 даёт остаток 3, 5! = 120 даёт остаток 1, 6! = 720 даёт остаток 6.", Rows: []sets.FigureRow{
							{Label: "i", Cells: []any{0, 1, 2, 3, 4, 5, 6}},
							{Label: "fact", Cells: []any{1, 1, 2, 6, 3, 1, 6}, Marked: []int{4, 5, 6}},
							{Label: "inv_fact", Cells: []any{"", "", "", "", "", "", ""}},
						}},
						{Caption: "Одна pow: inv_fact[6] = 6⁵ % 7 = 6. Проверка: 6 · 6 = 36 = 5 · 7 + 1.", Rows: []sets.FigureRow{
							{Label: "i", Cells: []any{0, 1, 2, 3, 4, 5, 6}},
							{Label: "fact", Cells: []any{1, 1, 2, 6, 3, 1, 6}},
							{Label: "inv_fact", Cells: []any{"", "", "", "", "", "", 6}, Marked: []int{6}},
						}},
						{Caption: "Назад: inv_fact[5] = 6 · 6 % 7 = 1, inv_fact[4] = 1 · 5 = 5.", Rows: []sets.FigureRow{
							{Label: "i", Cells: []any{0, 1, 2, 3, 4, 5, 6}},
							{Label: "fact", Cells: []any{1, 1, 2, 6, 3, 1, 6}},
							{Label: "inv_fact", Cells: []any{"", "", "", "", 5, 1, 6}, Marked: []int{4, 5}},
						}},
						{Caption: "inv_fact[3] = 5 · 4 % 7 = 6, inv_fact[2] = 6 · 3 % 7 = 4, inv_fact[1] = 4 · 2 % 7 = 1, inv_fact[0] = 1.", Rows: []sets.FigureRow{
							{Label: "i", Cells: []any{0, 1, 2, 3, 4, 5, 6}},
							{Label: "fact", Cells: []any{1, 1, 2, 6, 3, 1, 6}},
							{Label: "inv_fact", Cells: []any{1, 1, 4, 6, 5, 1, 6}, Marked: []int{0, 1, 2, 3}},
						}},
						{Caption: "fact[i] · inv_fact[i] даёт остаток 1 для каждого i. Всего 12 умножений и одна pow вместо 7 вызовов pow.", Rows: []sets.FigureRow{
							{Label: "i", Cells: []any{0, 1, 2, 3, 4, 5, 6}},
							{Label: "fact", Cells: []any{1, 1, 2, 6, 3, 1, 6}},
							{Label: "inv_fact", Cells: []any{1, 1, 4, 6, 5, 1, 6}},
							{Label: "fact · inv_fact % 7", Cells: []any{1, 1, 1, 1, 1, 1, 1}, Marked: []int{0, 1, 2, 3, 4, 5, 6}},
						}},
					},
				},
			},
		},
		{
			Title:   "Combinations по модулю",
			Summary: "Pascal's Triangle по модулю, C(n, k) через таблицы Factorial, Stars and Bars, пути на прямой и раскраски. Ответы по модулю 10⁹ + 7 и 998244353, стоимость таблиц и запросов.",
			Prerequisites: []sets.Prerequisite{
				{Set: "complexity", Chapter: 1},
				{Set: "complexity", Chapter: 2},
				{Set: "permutations-and-combinations", Chapter: 1},
				{Set: "permutations-and-combinations", Chapter: 4},
				{Set: "prefix-sums", Chapter: 1},
				{Set: "modular-arithmetic", Chapter: 1},
				{Set: "modular-arithmetic", Chapter: 2},
			},
			Lesson: lesson4,
			Tasks: []sets.Task{
				{
					URL:        "https://codeforces.com/problemset/problem/2025/B",
					Title:      "Binomial Coefficients, Kind Of",
					Difficulty: "easy",
					Topics:     []string{"Math", "Combinatorics", "Dynamic Programming"},
					Note:       "Codeforces, рейтинг 1100. По неверной формуле C[n][0] = 1 = 2⁰. При переходе от строки 4 ([1, 2, 4, 8, 1]) к строке 5 для k = 1..4 складываются сосед слева и число сверху из столбцов 0..3 (1 + 1 = 2, 2 + 2 = 4, 4 + 4 = 8, 8 + 8 = 16), не трогая C[4][4] = 1. Если в строке n при 0 ≤ j < n стоит C[n][j] = 2ʲ, то в строке n + 1 при 1 ≤ k < n + 1 сумма равна 2^(k−1) + 2^(k−1) = 2ᵏ. Заранее посчитайте p[k] = 2ᵏ % (10⁹ + 7) для k до 10⁵. t - число пар, K - наибольшее k. Время: O(K + t). Память: O(K) для степеней. Таблица по формуле до n = 10⁵ содержит около 5 · 10⁹ чисел.",
					Statement: `<p>Недавно akshiM встретил задачу, для решения которой нужны были числа Combinations C[n][k]. Он написал код, который пишет обычно. Код выглядел так (запись на Python):</p><pre>for n in range(N):
    C[n][0] = 1
    C[n][n] = 1
    for k in range(1, n):
        C[n][k] = C[n][k - 1] + C[n - 1][k - 1]</pre><p>К сожалению, он ошибся, потому что правильная формула такая:</p><pre>C[n][k] = C[n - 1][k] + C[n - 1][k - 1]</pre><p>Но его товарищу по команде keblidA интересны значения, которые получаются по неверной формуле. Помогите ему посчитать эти числа для <code>t</code> разных пар <code>(n<sub>i</sub>, k<sub>i</sub>)</code>. Обратите внимание: считать их нужно по первой (неверной) формуле.</p><p>Значения <code>C[n<sub>i</sub>][k<sub>i</sub>]</code> могут быть очень большими, поэтому выведите их по модулю <code>10<sup>9</sup> + 7</code>.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>5</sup></code>): количество пар. Дальше <code>t</code> пар записаны в двух строках.</p><p>Во второй строке записаны <code>t</code> целых чисел <code>n<sub>1</sub>, n<sub>2</sub>, ..., n<sub>t</sub></code> (<code>2 ≤ n<sub>i</sub> ≤ 10<sup>5</sup></code>).</p><p>В третьей строке записаны <code>t</code> целых чисел <code>k<sub>1</sub>, k<sub>2</sub>, ..., k<sub>t</sub></code> (<code>1 ≤ k<sub>i</sub> &lt; n<sub>i</sub></code>).</p><h3>Выходные данные</h3><p>Выведите <code>t</code> целых чисел <code>C[n<sub>i</sub>][k<sub>i</sub>]</code> по модулю <code>10<sup>9</sup> + 7</code>.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>7
2 5 5 100000 100000 100000 100000
1 2 3 1 33333 66666 99999</pre><p><strong>Выходные данные:</strong></p><pre>2
4
8
2
326186014
984426998
303861760</pre><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>5</sup></code></li><li><code>2 ≤ n<sub>i</sub> ≤ 10<sup>5</sup></code></li><li><code>1 ≤ k<sub>i</sub> &lt; n<sub>i</sub></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 512 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `7
2 5 5 100000 100000 100000 100000
1 2 3 1 33333 66666 99999
`, Expected: text(`2
4
8
2
326186014
984426998
303861760
`)},
						{Input: `1
2
1
`, Expected: text(`2
`)},
						{Input: `3
3 4 4
2 1 3
`, Expected: text(`4
2
8
`)},
						{Input: `2
31 31
30 29
`, Expected: text(`73741817
536870912
`)},
						{Input: `3
6 6 6
3 4 5
`, Expected: text(`8
16
32
`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/find-the-n-th-value-after-k-seconds/",
					Number:     number(3179),
					Title:      "Find the N-th Value After K Seconds",
					Difficulty: "medium",
					Topics:     []string{"Array", "Math", "Simulation", "Combinatorics", "Prefix Sum"},
					Note:       "На секунде s ячейка a_s[i] = a_s[i − 1] + a_{s−1}[i] (слева плюс сверху, как пути в сетке от (0, 0) до (s, i)), при s = 0 и i = 0 стоят 1 = C(i, 0) = C(s, s). Поэтому a_s[i] = C(i + s, s) (при s = 2: [1, 3, 6, 10] = C(2, 2)..C(5, 2)), ответ C(n + k − 1, k) % (10⁹ + 7). Время: O(n + k + log M) для таблиц и O(1) на ответ; Simulation делает (n − 1) · k сложений. Память: O(n + k) для таблиц, Simulation хранит n чисел. Для n = 4, k = 5: C(8, 5) = 56. При n, k ≤ 1000 Simulation с % тоже успевает: 999 000 сложений.",
					Statement: `<p>Даны два целых числа <code>n</code> и <code>k</code>.</p><p>Сначала есть Array <code>a</code> из <code>n</code> целых чисел, в котором <code>a[i] = 1</code> для всех <code>0 ≤ i ≤ n - 1</code>. Каждую секунду все элементы обновляются одновременно: каждый элемент становится равен сумме всех элементов перед ним плюс сам элемент. Например, через одну секунду <code>a[0]</code> остаётся прежним, <code>a[1]</code> становится равен <code>a[0] + a[1]</code>, <code>a[2]</code> становится равен <code>a[0] + a[1] + a[2]</code>, и так далее.</p><p>Верните <strong>значение</strong> <code>a[n - 1]</code> через <code>k</code> секунд.</p><p>Ответ может быть очень большим, поэтому верните его <strong>по модулю</strong> <code>10<sup>9</sup> + 7</code>.</p><p>Метод класса <code>Solution</code>: <code>def valueAfterKSeconds(self, n: int, k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 4, k = 5
<strong>Выход:</strong> 56
<strong>Пояснение:</strong> состояние Array после каждой секунды:</pre><table><thead><tr><th>Секунда</th><th>Состояние после</th></tr></thead><tbody><tr><td>0</td><td>[1,1,1,1]</td></tr><tr><td>1</td><td>[1,2,3,4]</td></tr><tr><td>2</td><td>[1,3,6,10]</td></tr><tr><td>3</td><td>[1,4,10,20]</td></tr><tr><td>4</td><td>[1,5,15,35]</td></tr><tr><td>5</td><td>[1,6,21,56]</td></tr></tbody></table><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 5, k = 3
<strong>Выход:</strong> 35
<strong>Пояснение:</strong> состояние Array после каждой секунды:</pre><table><thead><tr><th>Секунда</th><th>Состояние после</th></tr></thead><tbody><tr><td>0</td><td>[1,1,1,1,1]</td></tr><tr><td>1</td><td>[1,2,3,4,5]</td></tr><tr><td>2</td><td>[1,3,6,10,15]</td></tr><tr><td>3</td><td>[1,4,10,20,35]</td></tr></tbody></table><h3>Ограничения</h3><ul><li><code>1 ≤ n, k ≤ 1000</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "valueAfterKSeconds"}, Cases: []sets.TestCase{
						{Input: "[4,5]", Expected: text("56")},
						{Input: "[5,3]", Expected: text("35")},
						{Input: "[1,1000]", Expected: text("1")},
						{Input: "[1000,1]", Expected: text("1000")},
						{Input: "[2,2]", Expected: text("3")},
						{Input: "[1000,1000]", Expected: text("36237869")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/number-of-ways-to-reach-a-position-after-exactly-k-steps/",
					Number:     number(2400),
					Title:      "Number of Ways to Reach a Position After Exactly k Steps",
					Difficulty: "medium",
					Topics:     []string{"Math", "Dynamic Programming", "Combinatorics", "Combinations"},
					Note:       "Пусть d = |endPos − startPos|. Нужно r шагов в сторону конца и k − r обратно: r − (k − r) = d, r = (k + d)/2. Если d > k или k − d нечётно, ответ 0. Иначе C(k, r) % (10⁹ + 7). Время: O(k + log M) для таблиц. Память: O(k). Для 1 → 2 за 3 шага: d = 1, r = 2, C(3, 2) = 3. Dynamic Programming по шагам и позициям стоит O(k²) времени и O(k) памяти. Brute Force проверяет 2ᵏ путей.",
					Statement: `<p>Даны два <strong>положительных</strong> целых числа <code>startPos</code> и <code>endPos</code>. Сначала вы стоите в позиции <code>startPos</code> на <strong>бесконечной</strong> числовой прямой. За один шаг можно сдвинуться на одну позицию влево или на одну позицию вправо.</p><p>Дано положительное целое число <code>k</code>. Верните <em>число <strong>разных</strong> способов попасть из позиции </em><code>startPos</code><em> в позицию </em><code>endPos</code><em>, если сделать <strong>ровно</strong> </em><code>k</code><em> шагов</em>. Ответ может быть очень большим, поэтому верните его <strong>по модулю</strong> <code>10<sup>9</sup> + 7</code>.</p><p>Два способа разные, если порядок шагов в них не совпадает полностью.</p><p><strong>Обратите внимание:</strong> на числовой прямой есть и отрицательные числа.</p><p>Метод класса <code>Solution</code>: <code>def numberOfWays(self, startPos: int, endPos: int, k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> startPos = 1, endPos = 2, k = 3
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> из позиции 1 в позицию 2 ровно за 3 шага можно попасть тремя способами:
- 1 -&gt; 2 -&gt; 3 -&gt; 2.
- 1 -&gt; 2 -&gt; 1 -&gt; 2.
- 1 -&gt; 0 -&gt; 1 -&gt; 2.
Можно доказать, что других способов нет, поэтому ответ 3.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> startPos = 2, endPos = 5, k = 10
<strong>Выход:</strong> 0
<strong>Пояснение:</strong> из позиции 2 нельзя попасть в позицию 5 ровно за 10 шагов.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ startPos, endPos, k ≤ 1000</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "numberOfWays"}, Cases: []sets.TestCase{
						{Input: "[1,2,3]", Expected: text("3")},
						{Input: "[2,5,10]", Expected: text("0")},
						{Input: "[5,5,2]", Expected: text("2")},
						{Input: "[1,1000,999]", Expected: text("1")},
						{Input: "[7,3,6]", Expected: text("6")},
						{Input: "[500,500,1000]", Expected: text("159835829")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/number-of-sets-of-k-non-overlapping-line-segments/",
					Number:     number(1621),
					Title:      "Number of Sets of K Non-Overlapping Line Segments",
					Difficulty: "medium",
					Topics:     []string{"Math", "Dynamic Programming", "Combinatorics", "Combinations"},
					Note:       "Сдвиньте оба конца i-го отрезка вправо на i − 1: тогда l_1 < r_1 ≤ l_2 < r_2 ≤ ... ≤ l_k < r_k перейдут в 2k строго возрастающих чисел от 0 до n + k − 2, а вычитание i − 1 из каждой пары возвращает допустимый набор отрезков (для n = 4, k = 2: [0, 1], [1, 2] → [0, 1], [2, 3]). Ответ C(n + k − 1, 2k) % (10⁹ + 7). Время: O(n + k + log M). Память: O(n + k) для таблиц. Для n = 4, k = 2: C(5, 4) = 5. Dynamic Programming по точкам и числу отрезков с Prefix Sum стоит O(nk), без Prefix Sum O(n²k).",
					Statement: `<p>На прямой даны <code>n</code> точек. Точка с номером <code>i</code> (от <code>0</code> до <code>n - 1</code>) стоит в <code>x = i</code>. Найдите число способов нарисовать <strong>ровно</strong> <code>k</code> <strong>неперекрывающихся</strong> отрезков так, чтобы каждый отрезок покрывал две или больше точек. Концы каждого отрезка должны иметь <strong>целые координаты</strong>. Эти <code>k</code> отрезков <strong>не обязаны</strong> покрывать все <code>n</code> точек, и им <strong>можно</strong> иметь общие концы.</p><p>Верните <em>число способов нарисовать </em><code>k</code><em> неперекрывающихся отрезков</em>. Это число может быть огромным, поэтому верните его <strong>по модулю</strong> <code>10<sup>9</sup> + 7</code>.</p><p>Метод класса <code>Solution</code>: <code>def numberOfSets(self, n: int, k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 4, k = 2
<strong>Выход:</strong> 5
<strong>Пояснение:</strong> есть 5 разных способов: {(0,2),(2,3)}, {(0,1),(1,3)}, {(0,1),(2,3)}, {(1,2),(2,3)}, {(0,1),(1,2)}.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 3, k = 1
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> 3 способа: {(0,1)}, {(0,2)}, {(1,2)}.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> n = 30, k = 7
<strong>Выход:</strong> 796297179
<strong>Пояснение:</strong> всего есть 3796297200 способов нарисовать 7 отрезков. Остаток от деления этого числа на 10<sup>9</sup> + 7 равен 796297179.</pre><h3>Ограничения</h3><ul><li><code>2 ≤ n ≤ 1000</code></li><li><code>1 ≤ k ≤ n - 1</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "numberOfSets"}, Cases: []sets.TestCase{
						{Input: "[4,2]", Expected: text("5")},
						{Input: "[3,1]", Expected: text("3")},
						{Input: "[30,7]", Expected: text("796297179")},
						{Input: "[2,1]", Expected: text("1")},
						{Input: "[1000,1]", Expected: text("499500")},
						{Input: "[1000,500]", Expected: text("70047606")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1081/C",
					Title:      "Colorful Bricks",
					Difficulty: "medium",
					Topics:     []string{"Math", "Combinatorics", "Dynamic Programming", "Combinations"},
					Note:       "Задача сложнее других задач главы. Codeforces, рейтинг 1500. Выберите k мест смены цвета из n − 1: C(n − 1, k). Первый кирпич красят m способами, каждый кирпич смены m − 1 способами. Ответ C(n − 1, k) · m · (m − 1)ᵏ по модулю M = 998244353. Время: O(n + log M). Память: O(n) для таблиц Factorial. Для n = 3, m = 2, k = 1: 2 · 2 · 1 = 4. Dynamic Programming f[i][j] = f[i − 1][j] + f[i − 1][j − 1] · (m − 1) (кирпич i либо повторяет цвет i − 1 за 1 способ без новой смены, либо берёт один из m − 1 других цветов с +1 сменой) стоит O(nk) времени: при n = 2000 это до 4 · 10⁶ шагов, тоже успевает.",
					Statement:  `<p>В свободное время Чоути любит заниматься домашними делами. У него появилось новое задание: покрасить кирпичи во дворе.</p><p>На земле в ряд лежат <code>n</code> кирпичей. У Чоути под рукой <code>m</code> вёдер с красками разных цветов, и он покрасил каждый кирпич в один из этих <code>m</code> цветов.</p><p>Закончив покраску, Чоути остался доволен. Он отошёл назад и решил найти в кирпичах что-нибудь интересное. Он посчитал и нашёл <code>k</code> кирпичей, цвет которых отличается от цвета кирпича слева от них (первый кирпич, конечно, не считается).</p><p>Как обычно, ему нужна ваша помощь: посчитайте, сколькими способами он мог покрасить кирпичи. Два способа покраски разные, если хотя бы один кирпич в них покрашен в разные цвета. Ответ может быть довольно большим, поэтому выведите только число способов по модулю <code>998 244 353</code>.</p><h3>Входные данные</h3><p>В первой и единственной строке записаны три целых числа <code>n</code>, <code>m</code> и <code>k</code> (<code>1 ≤ n, m ≤ 2000</code>, <code>0 ≤ k ≤ n - 1</code>): число кирпичей, число цветов и число кирпичей, цвет которых отличается от цвета кирпича слева от них.</p><h3>Выходные данные</h3><p>Выведите одно целое число: число способов покрасить кирпичи по модулю <code>998 244 353</code>.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3 3 0</pre><p><strong>Выходные данные:</strong></p><pre>3</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>3 2 1</pre><p><strong>Выходные данные:</strong></p><pre>4</pre><h3>Примечание</h3><p>В первом примере <code>k = 0</code>, поэтому все кирпичи должны быть одного цвета. Значит, способов ровно <code>m = 3</code>.</p><p>Во втором примере пусть в вёдрах жёлтая и салатовая краска. Вот все <code>4</code> возможные раскраски (Ж - жёлтый кирпич, С - салатовый): ЖЖС, ЖСС, ССЖ, СЖЖ.</p><h3>Ограничения</h3><ul><li><code>1 ≤ n, m ≤ 2000</code></li><li><code>0 ≤ k ≤ n - 1</code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `3 3 0
`, Expected: text(`3
`)},
						{Input: `3 2 1
`, Expected: text(`4
`)},
						{Input: `1 1 0
`, Expected: text(`1
`)},
						{Input: `2000 1 1
`, Expected: text(`0
`)},
						{Input: `4 3 2
`, Expected: text(`36
`)},
						{Input: `2000 2000 1000
`, Expected: text(`161680257
`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:      "pc5-row-mod",
					Type:    "short",
					Prompt:  "Для составного модуля M = 4 таблицы inv_fact не работают, поэтому C(n, k) % 4 считают через Pascal's Triangle. Строка n = 5 по модулю 4 равна [1, 1, 2, 2, 1, 1]. Постройте строку n = 6, беря % 4 после каждого сложения, и запишите её 7 цифр подряд без пробелов.",
					Answer:  "1230321",
					Explain: "1. Крайние элементы C(6, 0) и C(6, 6) всегда равны 1. 2. Каждый внутренний элемент равен сумме двух чисел над ним по модулю 4: 1 + 1 = 2, 1 + 2 = 3, (2 + 2) % 4 = 0, 2 + 1 = 3, 1 + 1 = 2. 3. Соединив все 7 остатков в строку, получаем 1230321 (проверка без модуля: строка 6 равна 1, 6, 15, 20, 15, 6, 1, их остатки по модулю 4 дают те же 1, 2, 3, 0, 3, 2, 1).",
					CommonMistakes: map[string]string{
						"1234321": "Вы забыли взять % 4 при сложении средних элементов: 2 + 2 = 4, а по модулю 4 остаток равен 0.",
						"23032":   "Вы нашли только 5 внутренних значений и забыли крайние единицы (C(6, 0) = 1 и C(6, 6) = 1). В строке n = 6 всего 7 чисел.",
						"1231321": "В середине стоит (2 + 2) % 4 = 0, а не 1. В Pascal's Triangle по модулю 4 внутри строки вполне могут появляться нули (например, C(6, 3) = 20 делится на 4).",
						"1630361": "Здесь числа 6 остались без % 4: C(6, 1) = C(6, 5) = 6, но 6 % 4 = 2.",
					},
					WrongHint: "По краям поставьте по 1, а между ними сложите соседние пары строки [1, 1, 2, 2, 1, 1] и к каждой сумме (включая 2 + 2) примените % 4.",
				},
				{
					ID:     "pc5-pascal-cost",
					Type:   "choice",
					Prompt: "На сервере приходят запросы C(n, k) % (10⁹ + 7) для n ≤ N = 3 · 10⁴ при лимите времени 3 с (Python делает около 10⁷ простых шагов в секунду). Сколько примерно сложений нужно, чтобы заранее построить весь Pascal's Triangle до строки N, и уложится ли это решение в лимит?",
					Options: []string{
						"около 3 · 10⁴ сложений (O(N)) - легко уложится за 0,003 с",
						"около 4,5 · 10⁵ сложений (O(N log N)) - легко уложится за 0,05 с",
						"около 9 · 10⁸ сложений (O(N²)) - не уложится, таблицы требуют квадрат N × N",
						"около 4,5 · 10⁸ сложений (O(N²)) - около 45 с, не уложится; нужны таблицы Factorial",
					},
					Answer:  3,
					Explain: "1. Строка номер n содержит n − 1 внутренних чисел (для каждого нужно 1 сложение и % M). 2. По всем строкам от 0 до N = 3 · 10⁴ требуется 0 + 0 + 1 + 2 + ... + (N − 1) = N(N − 1) / 2 = 30 000 · 29 999 / 2 = 449 985 000 ≈ 4,5 · 10⁸ сложений (время O(N²)). 3. При 10⁷ шагов в секунду это около 45 с при лимите 3 с. Поскольку 10⁹ + 7 простое и больше N, вместо этого строят таблицы Factorial fact и inv_fact за O(N + log M) (~6 · 10⁴ действий).",
					OptionExplains: []string{
						"3 · 10⁴ - это число строк таблицы, но каждая строка n требует n − 1 сложений, поэтому суммарный рост квадратичный, а не линейный.",
						"В формуле треугольника нет логарифма: суммирование 1 + 2 + ... + (N − 1) растёт как N(N − 1)/2 (O(N²)), а не как N log N.",
						"Таблица Pascal's Triangle заполняет только нижний треугольник (k ≤ n), поэтому действий вдвое меньше: N(N − 1) / 2 ≈ 4,5 · 10⁸, а не N² ≈ 9 · 10⁸.",
						"",
					},
				},
				{
					ID:      "pc5-stars",
					Type:    "short",
					Prompt:  "Нужно распределить 4 одинаковых пакета памяти между 3 разными серверами (сервер может остаться пустым и получить 0 пакетов). Сколько разных распределений существует по модели Stars and Bars?",
					Answer:  "15",
					Explain: "1. По модели Stars and Bars изобразим 4 пакета как 4 звёздочки, а границы между 3 серверами - как 3 − 1 = 2 палочки. 2. Всего есть 4 + 2 = 6 позиций: любой выбор 2 мест для палочек однозначно задаёт доли трёх серверов (включая нулевые, например |★★★★| = (0, 4, 0)). 3. Число способов равно C(4 + 3 − 1, 3 − 1) = C(6, 2) = 6 · 5 / 2 = 15.",
					CommonMistakes: map[string]string{
						"3":  "3 = C(4 − 1, 3 − 1) = C(3, 2) считает только распределения, где каждый сервер получает хотя бы 1 пакет, а здесь разрешены пустые серверы.",
						"20": "20 = C(6, 3) получается, если поставить k = 3 палочки вместо k − 1 = 2. Чтобы разбить ряд на 3 части, достаточно 2 разделителей.",
						"81": "81 = 3⁴ - это число распределений, если бы все 4 пакета были разными и пронумерованными, но по условию пакеты одинаковы.",
						"10": "10 = C(5, 2) получается из ошибочной формулы C(n + k − 2, k − 1): мест всего n + (k − 1) = 4 + 2 = 6, а не 5.",
					},
					WrongHint: "Запишите 4 звезды и 2 палочки (всего 6 мест) и посчитайте число способов выбрать 2 позиции для палочек: C(6, 2).",
				},
				{
					ID:      "pc5-stars-min",
					Type:    "choice",
					Prompt:  "В команде 3 разработчика, между ними нужно распределить 9 одинаковых часов дежурства так, чтобы каждый получил хотя бы 1 час. Какая формула Stars and Bars даёт число способов?",
					Options: []string{"C(11, 2)", "C(9, 3)", "C(8, 2)", "C(7, 2)"},
					Answer:  2,
					Explain: "1. Сначала выдадим каждому из 3 разработчиков по 1 обязательному часу. 2. Останутся 9 − 3 = 6 часов, которые можно распределять свободно с возможными нулевыми долями. 3. По модели Stars and Bars с пустыми группами для n' = 6 и k = 3 получаем C(6 + 3 − 1, 3 − 1) = C(8, 2) = 28 (другой взгляд: выбираем 2 из 8 промежутков между 9 звёздочками).",
					OptionExplains: []string{
						"C(9 + 3 − 1, 3 − 1) = C(11, 2) = 55 допускает нулевые доли, когда кто-то из разработчиков не получает ни одного часа.",
						"C(9, 3) = 84 выбирает 3 часа из 9, но часы одинаковы: нужно выбирать k − 1 = 2 границы среди n − 1 = 8 промежутков между ними.",
						"",
						"C(7, 2) = 21 получается, если вычесть лишнюю единицу из C(9 − 1, 3 − 1) или перепутать n − 1 = 8 со значением 9 − 2 = 7.",
					},
				},
				{
					ID:      "pc5-line",
					Type:    "short",
					Prompt:  "Робот стартует в координате 0 на числовой прямой и каждую секунду сдвигается ровно на +1 (вправо) или −1 (влево). Сколько существует разных последовательностей из ровно 5 шагов, которые заканчиваются в координате 3?",
					Answer:  "5",
					Explain: "1. Пусть среди 5 шагов сделано r шагов вправо (+1) и 5 − r шагов влево (−1). 2. Итоговая координата равна r − (5 − r) = 2r − 5 = 3, откуда 2r = 8 и r = 4. 3. Последовательность однозначно задаётся выбором позиций для 4 шагов вправо (или 1 шага влево) из 5: C(5, 4) = C(5, 1) = 5 путей.",
					CommonMistakes: map[string]string{
						"10": "10 = C(5, 3) получается, если подставить в формулу C(k, d) смещение d = 3 вместо числа шагов вправо r = (5 + 3) / 2 = 4.",
						"32": "32 = 2⁵ - это общее число всех возможных путей длины 5, но большинство из них заканчиваются в других координатах (например, 5 или 1).",
						"4":  "4 - это число шагов вправо r = (5 + 3) / 2, но шаги можно расставлять в разном порядке: нужно ещё выбрать их места из 5 шагов, C(5, 4) = 5.",
						"0":  "Путь невозможен только при нечётной разности k − d, но здесь 5 − 3 = 2 чётно, и пути существуют (например, вправо, вправо, вправо, вправо, влево).",
					},
					WrongHint: "Найдите число шагов вправо r из уравнения r − (5 − r) = 3, а затем выберите r позиций из 5: C(5, r).",
				},
				{
					ID:     "pc5-parity",
					Type:   "choice",
					Prompt: "Робот начинает в точке startPos = 1 на прямой и за каждый ход сдвигается на +1 или −1. Сколько существует путей длины ровно k = 6 шагов до точки endPos = 4 (как в LeetCode 2400)?",
					Options: []string{
						"0 - каждый шаг меняет чётность координаты, а за 6 шагов из 1 в 4 попасть нельзя",
						"6 - округляем r = (6 + 3) / 2 вверх до 5 и берём C(6, 5) = 6",
						"15 - округляем r = (6 + 3) / 2 вниз до 4 и берём C(6, 4) = 15",
						"20 - берём C(6, 3) = 20, где 3 = |4 − 1| равно расстоянию между точками",
					},
					Answer:  0,
					Explain: "1. На каждом шаге (+1 или −1) чётность текущей координаты меняется на противоположную. 2. После чётного числа шагов k = 6 робот из нечётной точки 1 может попасть только в нечётную координату, а цель 4 - чётная. 3. Алгебраически: расстояние d = |4 − 1| = 3, разность k − d = 6 − 3 = 3 нечётна, и уравнение r = (6 + 3) / 2 = 4,5 не имеет целого решения. Поэтому путей 0.",
					OptionExplains: []string{
						"",
						"Округлять число шагов нельзя: 5 шагов вправо и 1 влево дают сдвиг 5 − 1 = 4, что приводит из 1 в точку 5, а не в 4.",
						"4 шага вправо и 2 влево дают сдвиг 4 − 2 = 2, что приводит из 1 в точку 3, а не в 4. Нецелое r = 4,5 всегда означает 0 решений.",
						"3 шага вправо и 3 шага влево дают сдвиг 0, возвращая робота обратно в 1. Расстояние d = 3 нельзя подставлять вместо r = (k + d) / 2.",
					},
				},
				{
					ID:       "pc5-code",
					Type:     "code",
					Prompt:   "После построения таблиц fact и inv_fact до N < M функция C(n, k) считает остаток Combinations по простому модулю M за O(1). Что должно стоять на месте ___?",
					Language: "python",
					Code: `def C(n, k):
    if k < 0 or k > n:
        return 0
    return fact[n] * inv_fact[k] % M * ___ % M`,
					Options: []string{"fact[n - k]", "inv_fact[n - k]", "inv_fact[n]", "inv_fact[n - k - 1]"},
					Answer:  1,
					Explain: "1. По формуле C(n, k) = n! / (k! · (n − k)!). 2. Деление на k! и на (n − k)! по простому модулю M > N заменяют умножением на их обратные элементы inv_fact[k] и inv_fact[n − k]. 3. Умножая fact[n] на inv_fact[k] % M и затем на inv_fact[n - k] % M, получаем точный остаток за 2 умножения и 2 операции %.",
					OptionExplains: []string{
						"В знаменателе формулы C(n, k) стоит (n − k)!, поэтому на него нужно делить (умножать на inv_fact[n - k]). Умножение на fact[n - k] вернёт n! · (n − k)! / k! вместо C(n, k).",
						"",
						"Умножение fact[n] на inv_fact[n] сразу сокращает n! до 1, и функция вернёт 1 / k! mod M вместо C(n, k).",
						"Сдвиг на −1 делит на (n − k − 1)! вместо (n − k)!. Более того, при k == n в Python выражение inv_fact[-1] не упадёт с ошибкой, а тихо возьмёт последний элемент таблицы inv_fact[N].",
					},
				},
				{
					ID:      "pc5-flags",
					Type:    "short",
					Prompt:  "Вдоль аллеи ставят 4 фонаря в ряд, каждый можно окрасить в один из 3 цветов (красный, зелёный, синий). Сколькими способами можно раскрасить все 4 фонаря так, чтобы цвет сменился между соседними фонарями ровно 2 раза (модель Codeforces 1081C)?",
					Answer:  "36",
					Explain: "1. Между 4 фонарями есть 4 − 1 = 3 соседние границы; выбираем ровно k = 2 места смены цвета C(3, 2) = 3 способами. 2. Первый фонарь можно покрасить в любой из m = 3 цветов. 3. На каждой из 2 выбранных границ смены цвет обязан отличаться от левого соседа, что даёт m − 1 = 2 варианта (всего 2² = 4), а на оставшейся границе цвет повторяет соседа (1 способ). 4. По правилу Product Rule ответ равен C(3, 2) · 3 · 2² = 3 · 3 · 4 = 36.",
					CommonMistakes: map[string]string{
						"9":  "9 = C(3, 2) · 3 получается, если забыть множитель (m − 1)ᵏ = 2² = 4 (такое упрощение случайно сходится только для 2 цветов, где m − 1 = 1).",
						"18": "18 = C(3, 2) · 3 · 2 получается, если умножить на m − 1 = 2 только один раз вместо возведения в степень числа смен k = 2.",
						"12": "12 = C(3, 2) · 2² возникает, если забыть m = 3 способа выбрать цвет для самого первого фонаря.",
						"27": "27 = C(3, 2) · 3 · 3 получается, если и не исключить цвет левого соседа (взять m = 3 вместо m − 1 = 2), и умножить на 3 только один раз вместо степени k = 2 (при 3 цветах на каждой смене было бы C(3, 2) · 3 · 3² = 81).",
						"81": "81 = 3⁴ - это вообще все раскраски 4 фонарей в 3 цвета без ограничения на ровно 2 смены цвета.",
					},
					WrongHint: "Выберите 2 границы смены из 3 промежутков (C(3, 2)), умножьте на 3 цвета первого фонаря и на (3 − 1) вариантов для каждой из 2 смен.",
				},
			},
			Links: []sets.Link{
				{Title: "Биномиальный коэффициент", URL: "https://ru.wikipedia.org/wiki/Биномиальный_коэффициент", Source: "Википедия"},
				{Title: "Комбинаторные объекты", URL: "https://neerc.ifmo.ru/wiki/index.php?title=Комбинаторные_объекты", Source: "Викиконспекты ИТМО"},
				{Title: "Деление по модулю и таблицы Factorial", URL: "https://redlamp.me/leetcode/sets/modular-arithmetic/3", Source: "Лекции"},
				{Title: "Stars and Bars", URL: "https://cp-algorithms.com/combinatorics/stars_and_bars.html", Source: "cp-algorithms (англ.)"},
				{Title: "Binomial Coefficients по модулю", URL: "https://cp-algorithms.com/combinatorics/binomial-coefficients.html", Source: "cp-algorithms (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "pc5-pascal",
					Title: "Pascal's Triangle по модулю 7",
					Frames: []sets.FigureFrame{
						{Caption: "Строки от 0 до 4: каждое внутреннее число равно сумме двух чисел над ним. Все числа меньше 7.", Rows: []sets.FigureRow{
							{Label: "n = 0", Cells: []any{1}},
							{Label: "n = 1", Cells: []any{1, 1}},
							{Label: "n = 2", Cells: []any{1, 2, 1}},
							{Label: "n = 3", Cells: []any{1, 3, 3, 1}},
							{Label: "n = 4", Cells: []any{1, 4, 6, 4, 1}},
						}},
						{Caption: "Строки 5 и 6 по модулю 7: 10 даёт остаток 3, 15 даёт остаток 1, 20 даёт остаток 6. Остатки складывают тоже по модулю: 5 + 3 = 8 даёт остаток 1.", Rows: []sets.FigureRow{
							{Label: "n = 0", Cells: []any{1}},
							{Label: "n = 1", Cells: []any{1, 1}},
							{Label: "n = 2", Cells: []any{1, 2, 1}},
							{Label: "n = 3", Cells: []any{1, 3, 3, 1}},
							{Label: "n = 4", Cells: []any{1, 4, 6, 4, 1}},
							{Label: "n = 5", Cells: []any{1, 5, 3, 3, 5, 1}, Marked: []int{2, 3}},
							{Label: "n = 6", Cells: []any{1, 6, 1, 6, 1, 6, 1}, Marked: []int{2, 3, 4}},
						}},
						{Caption: "Строка 7: 6 + 1 = 7 и 1 + 6 = 7 дают остаток 0. Все внутренние C(7, k) делятся на 7. Строки до 7 потребовали 21 сложение.", Rows: []sets.FigureRow{
							{Label: "n = 0", Cells: []any{1}},
							{Label: "n = 1", Cells: []any{1, 1}},
							{Label: "n = 2", Cells: []any{1, 2, 1}},
							{Label: "n = 3", Cells: []any{1, 3, 3, 1}},
							{Label: "n = 4", Cells: []any{1, 4, 6, 4, 1}},
							{Label: "n = 5", Cells: []any{1, 5, 3, 3, 5, 1}},
							{Label: "n = 6", Cells: []any{1, 6, 1, 6, 1, 6, 1}},
							{Label: "n = 7", Cells: []any{1, 0, 0, 0, 0, 0, 0, 1}, Marked: []int{1, 2, 3, 4, 5, 6}},
						}},
					},
				},
				{
					ID:    "pc5-stars",
					Title: "Stars and Bars: 5 конфет, 3 ребёнка",
					Frames: []sets.FigureFrame{
						{Caption: "★★|★|★★: палочки на местах 3 и 5. Доли 2, 1, 2.", Rows: []sets.FigureRow{
							{Label: "место", Cells: []any{1, 2, 3, 4, 5, 6, 7}},
							{Label: "запись", Cells: []any{"★", "★", "|", "★", "|", "★", "★"}, Marked: []int{2, 4}},
							{Label: "доли", Cells: []any{2, 1, 2}},
						}},
						{Caption: "|★★★★★|: палочки на местах 1 и 7. Доли 0, 5, 0: пустая доля разрешена.", Rows: []sets.FigureRow{
							{Label: "место", Cells: []any{1, 2, 3, 4, 5, 6, 7}},
							{Label: "запись", Cells: []any{"|", "★", "★", "★", "★", "★", "|"}, Marked: []int{0, 6}},
							{Label: "доли", Cells: []any{0, 5, 0}},
						}},
						{Caption: "★★★★★||: палочки на местах 6 и 7. Каждый выбор 2 мест из 7 даёт одну раздачу: C(7, 2) = 21.", Rows: []sets.FigureRow{
							{Label: "место", Cells: []any{1, 2, 3, 4, 5, 6, 7}},
							{Label: "запись", Cells: []any{"★", "★", "★", "★", "★", "|", "|"}, Marked: []int{5, 6}},
							{Label: "доли", Cells: []any{5, 0, 0}},
						}},
					},
				},
				{
					ID:    "pc5-line",
					Title: "Пути на прямой: из 0 за 4 шага",
					Frames: []sets.FigureFrame{
						{Caption: "Шаг 0: один путь стоит в 0.", Rows: []sets.FigureRow{
							{Label: "позиция", Cells: []any{-4, -3, -2, -1, 0, 1, 2, 3, 4}},
							{Label: "шаг 0", Cells: []any{"", "", "", "", 1, "", "", "", ""}, Marked: []int{4}},
						}},
						{Caption: "Шаг 1: в −1 и в 1 по одному пути.", Rows: []sets.FigureRow{
							{Label: "позиция", Cells: []any{-4, -3, -2, -1, 0, 1, 2, 3, 4}},
							{Label: "шаг 0", Cells: []any{"", "", "", "", 1, "", "", "", ""}},
							{Label: "шаг 1", Cells: []any{"", "", "", 1, "", 1, "", "", ""}, Marked: []int{3, 5}},
						}},
						{Caption: "Шаг 2: в 0 ведут 2 пути. Число в клетке равно сумме двух соседей шагом раньше.", Rows: []sets.FigureRow{
							{Label: "позиция", Cells: []any{-4, -3, -2, -1, 0, 1, 2, 3, 4}},
							{Label: "шаг 0", Cells: []any{"", "", "", "", 1, "", "", "", ""}},
							{Label: "шаг 1", Cells: []any{"", "", "", 1, "", 1, "", "", ""}},
							{Label: "шаг 2", Cells: []any{"", "", 1, "", 2, "", 1, "", ""}, Marked: []int{2, 4, 6}},
						}},
						{Caption: "Шаг 3: 1, 3, 3, 1, как строка 3 Pascal's Triangle.", Rows: []sets.FigureRow{
							{Label: "позиция", Cells: []any{-4, -3, -2, -1, 0, 1, 2, 3, 4}},
							{Label: "шаг 0", Cells: []any{"", "", "", "", 1, "", "", "", ""}},
							{Label: "шаг 1", Cells: []any{"", "", "", 1, "", 1, "", "", ""}},
							{Label: "шаг 2", Cells: []any{"", "", 1, "", 2, "", 1, "", ""}},
							{Label: "шаг 3", Cells: []any{"", 1, "", 3, "", 3, "", 1, ""}, Marked: []int{1, 3, 5, 7}},
						}},
						{Caption: "Шаг 4: 1, 4, 6, 4, 1. В позицию 2 ведут 4 пути: C(4, 1) = 4. В нечётные позиции за 4 шага не попасть.", Rows: []sets.FigureRow{
							{Label: "позиция", Cells: []any{-4, -3, -2, -1, 0, 1, 2, 3, 4}},
							{Label: "шаг 0", Cells: []any{"", "", "", "", 1, "", "", "", ""}},
							{Label: "шаг 1", Cells: []any{"", "", "", 1, "", 1, "", "", ""}},
							{Label: "шаг 2", Cells: []any{"", "", 1, "", 2, "", 1, "", ""}},
							{Label: "шаг 3", Cells: []any{"", 1, "", 3, "", 3, "", 1, ""}},
							{Label: "шаг 4", Cells: []any{1, "", 4, "", 6, "", 4, "", 1}, Marked: []int{0, 2, 4, 6, 8}, Pointers: &sets.Pointers{{Name: "конец", Cell: 6}}},
						}},
					},
				},
			},
		},
	},
}
