// Package permutations is the learning set "Permutations и Combinations".
package permutations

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
	Slug:    "permutations-and-combinations",
	Title:   "Permutations и Combinations",
	Group:   "Комбинаторика",
	Summary: "Вы учитесь считать варианты: Permutations, Combinations и Subsets. Затем Backtracking строит ответы, убирает повторы и применяет Pruning. Считаем операции, дополнительную память и размер ответа.",
	Topics:  []string{"Combinatorics", "Recursion", "Backtracking"},
	Chapters: []sets.Chapter{
		{
			Title:         "Считаем варианты",
			Summary:       "Считаем операции и память: Linear Scan, Product Rule, Sum Rule, Factorial, Permutations, Combinations и Subsets. Отличаем число вариантов от размера ответа.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}},
			Lesson:        lesson1,
			Tasks: []sets.Task{
				{
					URL:        "https://codeforces.com/problemset/problem/1821/A",
					Title:      "Matching",
					Difficulty: "easy",
					Topics:     []string{"Combinatorics", "Product Rule"},
					Note:       "Codeforces, рейтинг 800. n это длина String, q число знаков ?. Product Rule (раздел 2 урока): знак ? на первой позиции даёт 9 вариантов, цифры от 1 до 9, а на остальных позициях по 10 вариантов. Если String начинается с 0, ответ 0. Для ?? ответ 9 · 10 = 90. Время: O(n): один проход и не больше q умножений. Память: O(1) дополнительной: индекс и счётчик. Перебор всех замен проверяет до 10^q вариантов.",
					Statement: `<p><strong>Шаблон числа</strong> это String из цифр и/или вопросительных знаков.</p><p>Положительное (строго больше <code>0</code>) целое число подходит под шаблон, если каждый вопросительный знак в шаблоне можно заменить на цифру так, чтобы получилась десятичная запись этого числа без ведущих нулей.</p><p>Например:</p><ul><li><code>42</code> подходит под <code>4?</code>;</li><li><code>1337</code> подходит под <code>????</code>;</li><li><code>1337</code> подходит под <code>1?3?</code>;</li><li><code>1337</code> подходит под <code>1337</code>;</li><li><code>3</code> не подходит под <code>??</code>;</li><li><code>8</code> не подходит под <code>???8</code>;</li><li><code>1337</code> не подходит под <code>1?7</code>.</li></ul><p>Дан шаблон числа длиной не больше <code>5</code> символов. Посчитайте, сколько положительных (строго больше <code>0</code>) целых чисел подходят под него.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 2 · 10<sup>4</sup></code>): количество наборов входных данных.</p><p>Каждый набор состоит из одной строки. В ней записана String <code>s</code> (<code>1 ≤ |s| ≤ 5</code>) из цифр и/или вопросительных знаков: шаблон числа для этого набора.</p><h3>Выходные данные</h3><p>Для каждого набора выведите одно целое число: количество положительных (строго больше <code>0</code>) целых чисел, которые подходят под шаблон.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>8
??
?
0
9
03
1??7
?5?
9??99</pre><p><strong>Выходные данные:</strong></p><pre>90
9
0
1
0
100
90
100</pre><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 2 · 10<sup>4</sup></code></li><li><code>1 ≤ |s| ≤ 5</code>, <code>s</code> состоит из цифр и символов <code>?</code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 512 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `8
??
?
0
9
03
1??7
?5?
9??99
`, Expected: text(`90
9
0
1
0
100
90
100
`)},
						{Input: `1
?????
`, Expected: text(`90000
`)},
						{Input: `3
?0
0?
10000
`, Expected: text(`9
0
1
`)},
						{Input: `2
?
00
`, Expected: text(`9
0
`)},
						{Input: `1
5
`, Expected: text(`1
`)},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1743/A",
					Title:      "Password",
					Difficulty: "easy",
					Topics:     []string{"Combinatorics", "Combinations"},
					Note:       "Codeforces, рейтинг 800. n это число запрещённых цифр, m = 10 − n число разрешённых. Две разные цифры пароля выбираем из m разрешённых: C(m, 2) способов (раздел 6 урока). Каждая из двух цифр стоит на 2 местах из 4. Места меньшей цифры выбираем из 4 мест: C(4, 2) = 6 способов, а остальные 2 места получает большая цифра. Product Rule: C(m, 2) · 6 = m(m − 1)/2 · 6 = 3m(m − 1). При n = 8 получаем m = 2 и ответ 6, как в первом примере. Время: O(n) на чтение входа, формула O(1). Память: O(1) дополнительной.",
					Statement: `<p>Монокарп забыл пароль от своего мобильного телефона. Пароль состоит из <code>4</code> цифр от <code>0</code> до <code>9</code> (пароль может начинаться с цифры <code>0</code>).</p><p>Монокарп помнит, что в пароле было ровно две разные цифры, и каждая из них встречалась в пароле ровно два раза. Ещё Монокарп помнит некоторые цифры, которых точно не было в пароле.</p><p>Посчитайте, сколько разных последовательностей из <code>4</code> цифр могут быть паролем Монокарпа (то есть подходят под все условия о его пароле).</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 200</code>): количество наборов входных данных.</p><p>В первой строке каждого набора записано одно целое число <code>n</code> (<code>1 ≤ n ≤ 8</code>): количество цифр, про которые Монокарп помнит, что их не было в пароле.</p><p>Во второй строке записаны <code>n</code> разных целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> (<code>0 ≤ a<sub>i</sub> ≤ 9</code>): цифры, которых не было в пароле. Цифры <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> даны по возрастанию.</p><h3>Выходные данные</h3><p>Для каждого набора выведите одно целое число: количество разных последовательностей из <code>4</code> цифр, которые подходят под условия.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>2
8
0 1 2 4 5 6 8 9
1
8</pre><p><strong>Выходные данные:</strong></p><pre>6
216</pre><p><strong>Пояснение:</strong> В первом наборе подходят такие пароли: <code>3377</code>, <code>3737</code>, <code>3773</code>, <code>7337</code>, <code>7373</code>, <code>7733</code>.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 200</code></li><li><code>1 ≤ n ≤ 8</code></li><li><code>0 ≤ a<sub>i</sub> ≤ 9</code>, все <code>a<sub>i</sub></code> разные и даны по возрастанию</li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `2
8
0 1 2 4 5 6 8 9
1
8
`, Expected: text(`6
216
`)},
						{Input: `1
7
0 1 2 3 4 5 6
`, Expected: text(`18
`)},
						{Input: `1
2
0 9
`, Expected: text(`168
`)},
						{Input: `3
4
1 3 5 7
5
0 2 4 6 8
6
0 1 2 3 4 5
`, Expected: text(`90
60
36
`)},
						{Input: `1
8
2 3 4 5 6 7 8 9
`, Expected: text(`6
`)},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/629/A",
					Title:      "Far Relative's Birthday Cake",
					Difficulty: "easy",
					Topics:     []string{"Combinatorics", "Combinations"},
					Note:       "Codeforces, рейтинг 800. n это сторона торта. В ряду с k шоколадками k(k − 1)/2 = C(k, 2) пар (раздел 6 урока). Посчитайте шоколадки в каждой строке и в каждом столбце, затем сложите числа пар. В первом примере строки дают 1 + 0 + 1 пар, столбцы тоже 1 + 0 + 1, всего 4. Время: O(n²): n² проверок клеток и 2n вычислений числа пар. Память: O(n) дополнительной для 2n счётчиков. Проверка всех пар в каждой строке и каждом столбце делает n²(n − 1) проверок, O(n³).",
					Statement: `<p>Семья Дора собирается отпраздновать день рождения Фамиля Дора. Они любят Фамиля Дора, поэтому хотят сделать ему странный праздничный торт.</p><p>Торт это квадрат <code>n × n</code> из одинаковых квадратиков со стороной <code>1</code>. Каждый квадратик либо пустой, либо на нём лежит одна шоколадка. Родственники купили торт и разложили шоколадки по нему случайно. Счастье Фамиля Дора равно количеству пар клеток с шоколадками, которые лежат в одной строке или в одном столбце торта. Семья хочет узнать, каким будет счастье Фамиля.</p><p>Обратите внимание: каждую пару считают не больше одного раза, так как две разные клетки не могут лежать одновременно в одной строке и в одном столбце.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>n</code> (<code>1 ≤ n ≤ 100</code>): длина стороны торта.</p><p>Дальше идут <code>n</code> строк, в каждой <code>n</code> символов. Пустая клетка обозначена символом <code>.</code>, клетка с шоколадкой обозначена символом <code>C</code>.</p><h3>Выходные данные</h3><p>Выведите счастье Фамиля Дора, то есть количество пар шоколадок, которые лежат в одной строке или в одном столбце.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3
.CC
C..
C.C</pre><p><strong>Выходные данные:</strong></p><pre>4</pre><p><strong>Пояснение:</strong> Пронумеруем строки сверху вниз, а столбцы слева направо. В одной строке лежат такие пары шоколадок: <code>(1, 2)</code> и <code>(1, 3)</code>; <code>(3, 1)</code> и <code>(3, 3)</code>. В одном столбце лежат такие пары: <code>(2, 1)</code> и <code>(3, 1)</code>; <code>(1, 3)</code> и <code>(3, 3)</code>.</p><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>4
CC..
C..C
.CC.
.CC.</pre><p><strong>Выходные данные:</strong></p><pre>9</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 100</code></li><li>каждая клетка это <code>.</code> или <code>C</code></li><li>Ограничение по времени: 1 секунда на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `3
.CC
C..
C.C
`, Expected: text(`4
`)},
						{Input: `4
CC..
C..C
.CC.
.CC.
`, Expected: text(`9
`)},
						{Input: `1
.
`, Expected: text(`0
`)},
						{Input: `1
C
`, Expected: text(`0
`)},
						{Input: `3
CCC
CCC
CCC
`, Expected: text(`18
`)},
						{Input: `2
C.
.C
`, Expected: text(`0
`)},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1674/B",
					Title:      "Dictionary",
					Difficulty: "easy",
					Topics:     []string{"Combinatorics", "Sum Rule"},
					Note:       "Codeforces, рейтинг 800. x и y это номера первой и второй буквы слова от 0: буква a имеет номер 0, буква b номер 1 и так далее. Слова с одной первой буквой идут блоком из 25 слов: вторая буква любая, кроме первой. По Sum Rule (раздел 3 урока) число слов перед словом складывается из слов предыдущих блоков и слов перед ним в его блоке. Номер слова на 1 больше этого числа. Перед блоком первой буквы номер x стоят x блоков: x · 25 слов. Внутри блока вторые буквы идут по порядку и пропускают первую букву. Поэтому перед словом в его блоке стоят y слов при y < x и y − 1 слов при y > x. В Python y > x даёт True или False; в сумме True считается как 1, а False как 0. Номер слова от 1: x · 25 + y − (y > x) + 1. Для bc: x = 1, y = 2, 25 + 2 − 1 + 1 = 27. Время: O(1) на слово, O(t) на t слов. Память: O(1) дополнительной.",
					Statement: `<p>В берляндском языке каждое слово состоит ровно из двух букв. При этом первая буква слова отличается от второй. Любая пара разных берляндских букв является правильным словом берляндского языка. (Берляндские буквы совпадают со строчными буквами латинского алфавита.)</p><p>В берляндском словаре есть все слова этого языка. Слова в нём идут в <strong>Lexicographic Order</strong>. Точнее, слово <code>a</code> стоит в словаре раньше слова <code>b</code>, если выполнено одно из условий:</p><ul><li>первая буква <code>a</code> меньше первой буквы <code>b</code>;</li><li>первые буквы <code>a</code> и <code>b</code> одинаковые, а вторая буква <code>a</code> меньше второй буквы <code>b</code>.</li></ul><p>Поэтому словарь выглядит так:</p><ul><li>Слово 1: <code>ab</code></li><li>Слово 2: <code>ac</code></li><li>...</li><li>Слово 25: <code>az</code></li><li>Слово 26: <code>ba</code></li><li>Слово 27: <code>bc</code></li><li>...</li><li>Слово 649: <code>zx</code></li><li>Слово 650: <code>zy</code></li></ul><p>Дано слово <code>s</code> берляндского языка. Найдите его номер в словаре.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 650</code>): количество наборов входных данных.</p><p>Каждый набор состоит из одной строки. В ней записана String <code>s</code> ровно из двух разных строчных латинских букв (то есть правильное слово берляндского языка).</p><h3>Выходные данные</h3><p>Для каждого набора выведите одно целое число: номер слова <code>s</code> в словаре.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>7
ab
ac
az
ba
bc
zx
zy</pre><p><strong>Выходные данные:</strong></p><pre>1
2
25
26
27
649
650</pre><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 650</code></li><li><code>s</code> состоит ровно из двух разных строчных латинских букв</li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 512 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `7
ab
ac
az
ba
bc
zx
zy
`, Expected: text(`1
2
25
26
27
649
650
`)},
						{Input: `1
za
`, Expected: text(`626
`)},
						{Input: `2
yz
zy
`, Expected: text(`625
650
`)},
						{Input: `1
mn
`, Expected: text(`313
`)},
						{Input: `1
nm
`, Expected: text(`338
`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/number-of-good-pairs/",
					Number:     number(1512),
					Title:      "Number of Good Pairs",
					Difficulty: "easy",
					Topics:     []string{"Array", "Hash Table", "Combinations"},
					Note:       "LeetCode. n это длина Array, u число разных значений. Значение, которое встречается f раз, даёт C(f, 2) = f(f − 1)/2 хороших пар (раздел 6 урока). Для [1,2,3,1,1,3] это C(3, 2) + C(2, 2) = 3 + 1 = 4. Тот же ответ дают шаги: новое число образует пару с каждым прежним равным числом. Поэтому при новом числе прибавьте к ответу его прежнюю частоту, затем увеличьте частоту. Каждую пару так считают один раз: когда приходит её второе число. Частоты хранит dict, то есть Hash Table (глава 1 лекции «Как понять O(n): время и память», раздел 7). Время: ожидаемое O(n): n чтений и n обновлений частот. Память: O(u) дополнительной. Значения от 1 до 100, поэтому хватает списка из 101 счётчика: O(n) времени и O(1) дополнительной памяти. Перебор сравнит все C(n, 2) пар, для примера 15 пар: O(n²).",
					Statement: `<p>Дан Array целых чисел <code>nums</code>. Верните количество <strong>хороших пар</strong>.</p><p>Пара <code>(i, j)</code> называется <em>хорошей</em>, если <code>nums[i] == nums[j]</code> и <code>i &lt; j</code>.</p><p>Метод класса <code>Solution</code>: <code>def numIdenticalPairs(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,3,1,1,3]
<strong>Выход:</strong> 4
<strong>Пояснение:</strong> Есть 4 хорошие пары: (0,3), (0,4), (3,4), (2,5). Индексы считают с нуля.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,1,1,1]
<strong>Выход:</strong> 6
<strong>Пояснение:</strong> Каждая пара в этом Array хорошая.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> 0</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 100</code></li><li><code>1 ≤ nums[i] ≤ 100</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "numIdenticalPairs"}, Cases: []sets.TestCase{
						{Input: "[[1,2,3,1,1,3]]", Expected: text("4")},
						{Input: "[[1,1,1,1]]", Expected: text("6")},
						{Input: "[[1,2,3]]", Expected: text("0")},
						{Input: "[[7]]", Expected: text("0")},
						{Input: "[[100,100,1,100,1]]", Expected: text("4")},
						{Input: "[[2,2,2,2,2,2,2,2,2,2]]", Expected: text("45")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:      "pc1-product-rule",
					Type:    "choice",
					Prompt:  "Сколько есть четырёхзначных чисел, у которых все цифры чётные?",
					Options: []string{"500", "256", "625", "19"},
					Answer:  0,
					Explain: "Чётные цифры: 0, 2, 4, 6, 8. Первая цифра четырёхзначного числа не может быть 0, поэтому для неё 4 варианта: 2, 4, 6 или 8. Для каждой из остальных трёх цифр подходят все 5 чётных цифр. По Product Rule перемножаем варианты четырёх позиций: 4 · 5 · 5 · 5 = 500.",
					OptionExplains: []string{
						"",
						"256 получается, если считать 4 · 4 · 4 · 4 и запретить цифру 0 на всех четырёх позициях. На втором, третьем и четвёртом местах ноль разрешён.",
						"625 равно 5 · 5 · 5 · 5 и допускает 0 на первом месте. Числа вроде 0246 трёхзначные, а не четырёхзначные.",
						"19 складывает числа вариантов 4 + 5 + 5 + 5 вместо умножения. Здесь выбирают четыре цифры подряд, поэтому нужен Product Rule, а не Sum Rule.",
					},
				},
				{
					ID:      "pc1-sum-rule",
					Type:    "choice",
					Prompt:  "В столовой 3 супа, 4 вторых блюда и 2 десерта. Обед состоит из двух блюд: суп и второе или второе и десерт. Сколько есть разных обедов?",
					Options: []string{"24", "20", "96", "9"},
					Answer:  1,
					Explain: "Разделим обеды на две непересекающиеся группы. Product Rule: суп и второе дают 3 · 4 = 12, второе и десерт дают 4 · 2 = 8. Sum Rule: 12 + 8 = 20. Ни один обед не входит в обе группы сразу.",
					OptionExplains: []string{
						"24 равно 3 · 4 · 2 и считает обед сразу из трёх блюд: супа, второго и десерта. По условию в обеде только два блюда.",
						"",
						"96 перемножает размеры двух групп 12 · 8 вместо сложения. Мы выбираем один из двух видов обеда, поэтому нужен Sum Rule.",
						"9 складывает 3 + 4 + 2, как будто берут одно блюдо из всех девяти. Обед состоит из пары блюд, поэтому сначала умножьте внутри каждой группы.",
					},
				},
				{
					ID:      "pc1-factorial",
					Type:    "short",
					Prompt:  "5 разных книг ставят в ряд. Одна из них словарь, он должен стоять с краю: первым или последним. Сколько есть расстановок?",
					Answer:  "48",
					Explain: "Сначала выберем крайнее место для словаря: первое или последнее, это 2 варианта. Для любого выбора остальные 4 разные книги расставляют по оставшимся 4 местам: Factorial даёт 4! = 4 · 3 · 2 · 1 = 24 Permutations. По Product Rule всего 2 · 24 = 48 расстановок.",
					CommonMistakes: map[string]string{
						"120": "120 равно 5! и считает все расстановки 5 книг без требования, что словарь стоит с краю.",
						"24":  "24 равно 4! и учитывает только один край, например когда словарь стоит первым. Он может стоять и последним, это удваивает ответ.",
						"60":  "60 равно 5! / 2, будто словарь стоит с краю ровно в половине всех расстановок. На деле с краю 2 места из 5, это две пятых от 120, то есть 48.",
						"10":  "10 равно 2 · 5 и умножает число мест словаря на число книг вместо Factorial 4! для остальных четырёх книг.",
						"96":  "96 умножает 24 на 4 вместо 2. У словаря только 2 допустимых места: первое и последнее.",
					},
					WrongHint: "Зафиксируйте 2 крайних места для словаря и умножьте на Factorial 4! для остальных четырёх книг.",
				},
				{
					ID:      "pc1-medals",
					Type:    "short",
					Prompt:  "В забеге 8 бегунов, среди них Петя. Золото, серебро и бронзу получат трое. Сколько есть способов раздать медали так, чтобы Петя получил одну из них?",
					Answer:  "126",
					Explain: "Сначала выберем медаль для Пети: золото, серебро или бронзу, это 3 варианта. После этого остаются 2 разные медали и 7 других бегунов: первую оставшуюся медаль отдаём любому из 7, вторую любому из 6. По Product Rule получаем 3 · 7 · 6 = 126. Проверка правилом дополнения: всего раздач 8 · 7 · 6 = 336, без Пети 7 · 6 · 5 = 210, с Петей 336 − 210 = 126.",
					CommonMistakes: map[string]string{
						"42":  "42 равно 7 · 6 и считает только случаи с одной фиксированной медалью у Пети. Петя может получить любую из 3 медалей.",
						"336": "336 равно 8 · 7 · 6 и считает все способы раздать медали 8 бегунам, включая те, где Петя остался без медали.",
						"210": "210 равно 7 · 6 · 5 и считает раздачи без участия Пети. По правилу дополнения нужно вычесть 210 из всех 336 способов.",
						"63":  "63 равно 3 · C(7, 2) и считает две другие медали одинаковыми. Золото, серебро и бронза различны, поэтому порядок двух других призёров важен: 7 · 6 = 42, а не 21.",
						"21":  "21 равно C(7, 2): здесь выбрана только пара остальных призёров без учёта, какая медаль у Пети и как распределены две другие медали.",
					},
					WrongHint: "У Пети 3 возможные медали, а на оставшиеся 2 разные медали претендуют 7 и 6 бегунов. Либо вычтите из 8 · 7 · 6 способы без Пети.",
				},
				{
					ID:       "pc1-team",
					Type:     "code",
					Prompt:   "Что напечатает программа? Посчитайте без запуска.",
					Language: "python",
					Code: `count = 0
for i in range(6):
    for j in range(i + 1, 6):
        count += 1
print(count)`,
					Options: []string{"36", "21", "15", "30"},
					Answer:  2,
					Explain: "Внутренний цикл берёт j строго больше i, поэтому каждая неупорядоченная пара индексов из 6 считается ровно один раз. По формуле Combinations это C(6, 2) = 6 · 5 / 2 = 15. Проверка по шагам i от 0 до 5: 5 + 4 + 3 + 2 + 1 + 0 = 15.",
					OptionExplains: []string{
						"36 было бы при внутреннем цикле range(6): тогда проверялись бы все пары (i, j), включая i == j и оба порядка.",
						"21 получается при range(i, 6): тогда в сумму 6 + 5 + 4 + 3 + 2 + 1 попадают лишние 6 пар с i == j.",
						"",
						"30 равно 6 · 5 и получается при условии i != j. Здесь j строго больше i, поэтому каждую пару считают один раз, а не дважды.",
					},
				},
				{
					ID:      "pc1-symmetry",
					Type:    "short",
					Prompt:  "В классе 12 учеников. На экскурсию едут 10 из них. Сколько есть способов выбрать, кто едет?",
					Answer:  "66",
					Explain: "Порядок внутри группы не важен, поэтому ищем C(12, 10). Выбрать 10 учеников, которые едут, это то же самое, что выбрать 2 учеников, которые остаются. По правилу симметрии C(12, 10) = C(12, 2) = 12 · 11 / 2 = 66.",
					CommonMistakes: map[string]string{
						"132": "132 равно 12 · 11 и считает пары остающихся с учётом порядка. Порядок внутри группы не важен, поэтому результат нужно разделить на 2! = 2.",
						"45":  "45 равно C(10, 2) вместо C(12, 2). Нужно выбрать 2 из всех 12 учеников, а не из 10.",
						"120": "120 равно 12 · 10 (или C(10, 3)). Число способов выбрать группу задаётся формулой Combinations, а не простым умножением.",
						"22":  "22 равно 12 + 10, но пары выбираются из 12 учеников по формуле 12 · 11 / 2.",
					},
					WrongHint: "Вместо выбора 10 едущих выберите 2 остающихся: примените симметрию C(n, k) = C(n, n − k) для n = 12 и k = 10.",
				},
				{
					ID:      "pc1-subsets",
					Type:    "short",
					Prompt:  "В пиццу можно добавить любые из 5 начинок. Пиццу без начинок не продают. Сколько есть разных пицц?",
					Answer:  "31",
					Explain: "Для каждой из 5 начинок есть 2 решения: добавить её в пиццу или нет. По Product Rule всего Subsets 2 · 2 · 2 · 2 · 2 = 32. По правилу дополнения исключаем 1 пустой вариант без начинок: 32 − 1 = 31.",
					CommonMistakes: map[string]string{
						"32":  "32 равно 2⁵ и включает пустую пиццу без единой начинки. По условию такой вариант продавать нельзя, его нужно вычесть.",
						"5":   "5 считает только пиццы ровно с одной начинкой, но в пиццу можно положить две, три, четыре или все пять начинок.",
						"10":  "10 равно 5 · 2 и умножает число начинок на 2. Решения для 5 начинок принимаются подряд, поэтому двойки перемножают: 2⁵.",
						"16":  "16 равно 2⁴, как для 4 начинок вместо 5. Здесь решений 5, поэтому степеней двойки пять.",
						"25":  "25 равно 5² и путает основание со степенью. Для каждого из 5 элементов есть 2 исхода, а не 5.",
						"120": "120 равно 5! и считает все Permutations пяти начинок. Набор начинок это Subset, где важен только факт выбора, а не порядок.",
					},
					WrongHint: "Каждую из 5 начинок либо берут, либо нет (всего 2⁵ Subsets), а затем вычтите 1 пустой вариант.",
				},
				{
					ID:      "pc1-order-matters",
					Type:    "choice",
					Prompt:  "Из 9 участников кружка выбирают троих на три разные роли: капитан, редактор кода и тестировщик. Один человек занимает не больше одной роли. Сколько есть способов?",
					Options: []string{"84", "729", "27", "504"},
					Answer:  3,
					Explain: "Роли разные, поэтому порядок выбора важен. Капитаном может стать любой из 9 участников, редактором кода любой из 8 оставшихся, тестировщиком любой из 7. По Product Rule получаем 9 · 8 · 7 = 504 способа.",
					OptionExplains: []string{
						"84 равно C(9, 3) = 504 / 6 и подходит, только если роли одинаковые и важен лишь состав тройки без распределения ролей.",
						"729 равно 9 · 9 · 9 и разрешает одному участнику занимать две или все три роли сразу. По условию у каждого не больше одной роли.",
						"27 равно 9 · 3 или сумме 9 + 9 + 9. Здесь выбирают трёх человек подряд, а не распределяют одну роль на выбор.",
						"",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Permutations и Combinations: введение в Combinatorics", URL: "https://skillbox.ru/media/code/perestanovki-sochetaniya-i-razmeshcheniya-starterpak-po-kombinatorike-dlya-it/", Source: "Skillbox Медиа"},
				{Title: "Product Rule", URL: "https://ru.wikipedia.org/wiki/Правило_умножения_(комбинаторика)", Source: "Википедия"},
				{Title: "Combinations", URL: "https://ru.wikipedia.org/wiki/Сочетание", Source: "Википедия"},
				{Title: "Combinatorics в Python", URL: "https://habr.com/ru/articles/479816/", Source: "Хабр"},
			},
			Figures: []sets.Figure{
				{
					ID:    "pc1-linear-scan",
					Title: "Linear Scan: от сравнений к O(n)",
					Frames: []sets.FigureFrame{
						{Caption: "Начало: best = 3. Значение a[0] задаёт максимум; сравнений пока 0.", Rows: []sets.FigureRow{
							{Label: "Array", Cells: []any{3, 1, 4, 2}, Marked: []int{0}},
							{Label: "best", Cells: []any{3}},
							{Label: "Сравнения", Cells: []any{0}},
						}},
						{Caption: "i = 1: сравнили 1 > 3. Условие ложно, best остаётся 3. Выполнено 1 сравнение.", Rows: []sets.FigureRow{
							{Label: "Array", Cells: []any{3, 1, 4, 2}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}},
							{Label: "best", Cells: []any{3}},
							{Label: "Сравнения", Cells: []any{1}},
						}},
						{Caption: "i = 2: сравнили 4 > 3. Условие истинно, best становится 4. Выполнено 2 сравнения.", Rows: []sets.FigureRow{
							{Label: "Array", Cells: []any{3, 1, 4, 2}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}},
							{Label: "best", Cells: []any{4}},
							{Label: "Сравнения", Cells: []any{2}},
						}},
						{Caption: "i = 3: сравнили 2 > 4. Максимум 4. Для n = 4 получили n − 1 = 3 сравнения: O(n). Индекс i и best занимают O(1) дополнительной памяти; счётчик нужен только рисунку.", Rows: []sets.FigureRow{
							{Label: "Array", Cells: []any{3, 1, 4, 2}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}},
							{Label: "best", Cells: []any{4}},
							{Label: "Сравнения", Cells: []any{3}},
						}},
					},
				},
			},
		},
		{
			Title:         "Backtracking: Subsets, Permutations, Combinations",
			Summary:       "Backtracking: выбрать, пойти глубже, отменить. start задаёт возрастающие индексы, used отмечает занятые. Считаем вызовы, проверки, копии и память Call Stack.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}},
			Lesson:        lesson2,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/letter-case-permutation/",
					Number:     number(784),
					Title:      "Letter Case Permutation",
					Difficulty: "medium",
					Topics:     []string{"String", "Backtracking"},
					Note:       "LeetCode. Пусть n будет длиной String, l числом букв. Буква даёт две ветки, цифра одну, поэтому ответов 2ˡ. Время: O(n · 2ˡ): на каждой из n + 1 глубин не больше 2ˡ вызовов, и join в 2ˡ листьях пишет по n символов. Для a1b2 это 13 вызовов, 4 ответа и 16 символов. Память: O(n) дополнительной для пути и Call Stack; O(n · 2ˡ) для ответа.",
					Statement: `<p>Дана String <code>s</code>. Каждую букву в ней можно отдельно сделать строчной или заглавной. Так получаются другие String.</p><p>Верните Array всех String, которые можно так получить. Порядок в ответе <strong>любой</strong>.</p><p>Метод класса <code>Solution</code>: <code>def letterCasePermutation(self, s: str) -&gt; list[str]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> s = "a1b2"
<strong>Выход:</strong> ["a1b2","a1B2","A1b2","A1B2"]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> s = "3z4"
<strong>Выход:</strong> ["3z4","3Z4"]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ s.length ≤ 12</code></li><li><code>s</code> состоит из строчных английских букв, заглавных английских букв и цифр</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "letterCasePermutation", Order: "any"}, Cases: []sets.TestCase{
						{Input: `["a1b2"]`, Expected: text(`["A1B2","A1b2","a1B2","a1b2"]`)},
						{Input: `["3z4"]`, Expected: text(`["3Z4","3z4"]`)},
						{Input: `["12345"]`, Expected: text(`["12345"]`)},
						{Input: `["C"]`, Expected: text(`["C","c"]`)},
						{Input: `["aB"]`, Expected: text(`["AB","Ab","aB","ab"]`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/subsets/",
					Number:     number(78),
					Title:      "Subsets",
					Difficulty: "medium",
					Topics:     []string{"Array", "Backtracking"},
					Note:       "LeetCode. Пусть n будет числом разных элементов Array, n ≥ 1. Сохраняйте path[:] при каждом вызове. Время: O(n · 2ⁿ): код со start делает 2ⁿ вызовов и копирует n · 2ⁿ⁻¹ элементов. При n = 3 это 8 ответов и 12 элементов. Память: O(n) дополнительной для пути и Call Stack; O(n · 2ⁿ) для ответа. Tree с выбором «взять или нет» имеет 2ⁿ⁺¹ − 1 вершин. Bitmask Enumeration проверяет n · 2ⁿ битов и сохраняет тот же объём ответа.",
					Statement: `<p>Дан Array целых чисел <code>nums</code>. Все его элементы <strong>разные</strong>. Верните все <em>Subsets</em> этого Array.</p><p>Каждый результат Subsets содержит выбранные элементы исходного Array. Можно не выбрать ни одного элемента.</p><p>В ответе <strong>не должно</strong> быть одинаковых наборов. Порядок в ответе <strong>любой</strong>.</p><p>Метод класса <code>Solution</code>: <code>def subsets(self, nums: list[int]) -&gt; list[list[int]]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> [[],[1],[2],[1,2],[3],[1,3],[2,3],[1,2,3]]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [0]
<strong>Выход:</strong> [[],[0]]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10</code></li><li><code>-10 ≤ nums[i] ≤ 10</code></li><li>все числа в <code>nums</code> разные</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "subsets", Order: "any-nested"}, Cases: []sets.TestCase{
						{Input: "[[1,2,3]]", Expected: text("[[],[1],[1,2],[1,2,3],[1,3],[2],[2,3],[3]]")},
						{Input: "[[0]]", Expected: text("[[],[0]]")},
						{Input: "[[-1,5]]", Expected: text("[[],[-1],[-1,5],[5]]")},
						{Input: "[[4,-2,0]]", Expected: text("[[],[-2],[-2,0],[-2,0,4],[-2,4],[0],[0,4],[4]]")},
						{Input: "[[1,2,3,4]]", Expected: text("[[],[1],[1,2],[1,2,3],[1,2,3,4],[1,2,4],[1,3],[1,3,4],[1,4],[2],[2,3],[2,3,4],[2,4],[3],[3,4],[4]]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/permutations/",
					Number:     number(46),
					Title:      "Permutations",
					Difficulty: "medium",
					Topics:     []string{"Array", "Backtracking"},
					Note:       "LeetCode. Пусть n будет числом разных элементов Array. Цикл с нуля проверяет used; отмена снимает пометку и удаляет последний элемент пути. Время: O(n · n!): вызовов с неполным путём меньше 2 · n!, каждый проверяет n индексов, и n! ответов копируют по n чисел. При n = 3 код делает 16 вызовов, 30 проверок used и копирует 18 чисел в 6 ответов. Память: O(n) дополнительной для used, пути и Call Stack; O(n · n!) для ответа.",
					Statement: `<p>Дан Array <code>nums</code> из разных целых чисел. Верните все <strong>Permutations</strong> этого Array. Порядок в ответе <strong>любой</strong>.</p><p>Каждый результат Permutations содержит все элементы Array в одном из возможных порядков.</p><p>Метод класса <code>Solution</code>: <code>def permute(self, nums: list[int]) -&gt; list[list[int]]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> [[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [0,1]
<strong>Выход:</strong> [[0,1],[1,0]]</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [1]
<strong>Выход:</strong> [[1]]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 6</code></li><li><code>-10 ≤ nums[i] ≤ 10</code></li><li>все числа в <code>nums</code> разные</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "permute", Order: "any"}, Cases: []sets.TestCase{
						{Input: "[[1,2,3]]", Expected: text("[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]")},
						{Input: "[[0,1]]", Expected: text("[[0,1],[1,0]]")},
						{Input: "[[1]]", Expected: text("[[1]]")},
						{Input: "[[-10,10]]", Expected: text("[[-10,10],[10,-10]]")},
						{Input: "[[5,-3,0]]", Expected: text("[[-3,0,5],[-3,5,0],[0,-3,5],[0,5,-3],[5,-3,0],[5,0,-3]]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/combinations/",
					Number:     number(77),
					Title:      "Combinations",
					Difficulty: "medium",
					Topics:     []string{"Backtracking"},
					Note:       "LeetCode. n задаёт диапазон 1..n, k длину ответа. Код главы сохраняет пути длины k. Время: O(V + k · C(n, k)), где V = C(n, 0) + ... + C(n, k) вызовов; копируется k · C(n, k) чисел. С Pruning по числу оставшихся мест каждый вызов хранит префикс ответа: вызовов не больше (k + 1) · C(n, k), время O(k · C(n, k)). При n = k = 4 код без Pruning делает 16 вызовов, с Pruning 5; оба копируют 4 числа одного ответа. Память: O(k) дополнительной для пути и Call Stack; O(k · C(n, k)) для ответа.",
					Statement: `<p>Даны два целых числа <code>n</code> и <code>k</code>. Верните все <strong>Combinations</strong>: наборы из <code>k</code> разных чисел диапазона <code>[1, n]</code>.</p><p>Порядок в ответе <strong>любой</strong>.</p><p>Метод класса <code>Solution</code>: <code>def combine(self, n: int, k: int) -&gt; list[list[int]]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 4, k = 2
<strong>Выход:</strong> [[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]]
<strong>Пояснение:</strong> Combinations для 4 чисел по 2 дают 6 наборов.
Порядок чисел внутри набора не важен: [1,2] и [2,1] задают один набор.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 1, k = 1
<strong>Выход:</strong> [[1]]
<strong>Пояснение:</strong> Combinations для 1 числа по 1 дают один набор.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 20</code></li><li><code>1 ≤ k ≤ n</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "combine", Order: "any-nested"}, Cases: []sets.TestCase{
						{Input: "[4,2]", Expected: text("[[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]]")},
						{Input: "[1,1]", Expected: text("[[1]]")},
						{Input: "[3,3]", Expected: text("[[1,2,3]]")},
						{Input: "[3,1]", Expected: text("[[1],[2],[3]]")},
						{Input: "[5,3]", Expected: text("[[1,2,3],[1,2,4],[1,2,5],[1,3,4],[1,3,5],[1,4,5],[2,3,4],[2,3,5],[2,4,5],[3,4,5]]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/letter-combinations-of-a-phone-number/",
					Number:     number(17),
					Title:      "Letter Combinations of a Phone Number",
					Difficulty: "medium",
					Topics:     []string{"String", "Backtracking"},
					Note:       "LeetCode. Пусть n будет числом цифр, R произведением числа букв их кнопок, R ≤ 4ⁿ. Время: O(nR): каждая глубина хотя бы втрое больше предыдущей, поэтому вызовов меньше 2R, и join в R листьях записывает nR символов. Для 23 это 13 вызовов, 9 ответов и 18 символов. Память: O(n) дополнительной для пути и Call Stack; O(nR) для ответа; KEYS имеет постоянный размер.",
					Statement: `<p>Дана String из цифр от <code>2</code> до <code>9</code> включительно. Верните все String, которые получаются при выборе одной буквы для каждой цифры. Порядок в ответе <strong>любой</strong>.</p><p>Цифры соответствуют буквам так же, как на кнопках телефона (таблица ниже). Цифра 1 не соответствует ни одной букве.</p><table><thead><tr><th>Цифра</th><th>Буквы</th></tr></thead><tbody><tr><td>2</td><td><code>abc</code></td></tr><tr><td>3</td><td><code>def</code></td></tr><tr><td>4</td><td><code>ghi</code></td></tr><tr><td>5</td><td><code>jkl</code></td></tr><tr><td>6</td><td><code>mno</code></td></tr><tr><td>7</td><td><code>pqrs</code></td></tr><tr><td>8</td><td><code>tuv</code></td></tr><tr><td>9</td><td><code>wxyz</code></td></tr></tbody></table><p>Метод класса <code>Solution</code>: <code>def letterCombinations(self, digits: str) -&gt; list[str]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> digits = "23"
<strong>Выход:</strong> ["ad","ae","af","bd","be","bf","cd","ce","cf"]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> digits = "2"
<strong>Выход:</strong> ["a","b","c"]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ digits.length ≤ 4</code></li><li><code>digits[i]</code> это цифра из диапазона <code>['2', '9']</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "letterCombinations", Order: "any"}, Cases: []sets.TestCase{
						{Input: `["23"]`, Expected: text(`["ad","ae","af","bd","be","bf","cd","ce","cf"]`)},
						{Input: `["2"]`, Expected: text(`["a","b","c"]`)},
						{Input: `["7"]`, Expected: text(`["p","q","r","s"]`)},
						{Input: `["22"]`, Expected: text(`["aa","ab","ac","ba","bb","bc","ca","cb","cc"]`)},
						{Input: `["79"]`, Expected: text(`["pw","px","py","pz","qw","qx","qy","qz","rw","rx","ry","rz","sw","sx","sy","sz"]`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:       "pc2-no-pop",
					Type:     "code",
					Prompt:   "В коде Subsets забыли строку path.pop(). Что вернёт subsets([3, 5])?",
					Language: "python",
					Code: `def subsets(nums):
    res = []
    def dfs(start, path):
        res.append(path[:])
        for i in range(start, len(nums)):
            path.append(nums[i])
            dfs(i + 1, path)
    dfs(0, [])
    return res`,
					Options: []string{
						"[[], [3], [3, 5], [5]]",
						"[[], [3], [3, 5], [3, 5, 5]]",
						"[[], [3], [3, 5]]",
						"Программа не остановится",
					},
					Answer:  1,
					Explain: "Первый вызов dfs(0, []) сохраняет [] и добавляет 3: path становится [3]. Вызов dfs(1, path) сохраняет [3], добавляет 5 и вызывает dfs(2, path), который сохраняет [3, 5]. Так как path.pop() нет, после возврата в корень в общем списке path остаются 3 и 5. На шаге i = 1 корень добавляет 5 к [3, 5] и сохраняет [3, 5, 5].",
					OptionExplains: []string{
						"Это правильный ответ исходного алгоритма с path.pop(). Без отмены выбора в конце ветки числа 3 и 5 остаются в path.",
						"",
						"После возврата в корень цикл всё равно переходит к i = 1 и добавляет 5 к уже испорченному path = [3, 5].",
						"Recursion всегда заканчивается: каждый следующий вызов увеличивает start на 1 (i + 1 > start), и цикл скоро становится пустым.",
					},
				},
				{
					ID:       "pc2-pruning-bound",
					Type:     "code",
					Prompt:   "Дополните заголовок цикла с Pruning для Combinations (LeetCode 77): нужно выбрать k чисел от 1 до n и не заходить в ветки, где уже не хватит чисел.",
					Language: "python",
					Code: `def combine(n, k):
    res = []
    def dfs(start, path):
        if len(path) == k:
            res.append(path[:])
            return
        for x in range(start, ___):
            path.append(x)
            dfs(x + 1, path)
            path.pop()
    dfs(1, [])
    return res`,
					Options: []string{
						"n - (k - len(path)) + 1",
						"n - (k - len(path)) + 2",
						"n - k + 2",
						"n + 1",
					},
					Answer:  1,
					Explain: "Пусть ещё нужно need = k − len(path) чисел. Если мы берём x, после него остаётся n − x чисел от x + 1 до n, а добрать надо ещё need − 1. Условие n − x ≥ need − 1 даёт максимальное x = n − need + 1. Так как range останавливается перед правой границей, передаём на 1 больше: n − (k − len(path)) + 2.",
					OptionExplains: []string{
						"Граница на 1 меньше нужной: range останавливается перед правым концом и не возьмёт x = n − need + 1. Например, при n = 4, k = 2, path = [] потеряется набор [3, 4].",
						"",
						"n − k + 2 не учитывает уже собранные числа len(path). Например, при n = 4, k = 2 и path = [1] граница будет 4, поэтому [1, 4] пропадёт.",
						"n + 1 убирает Pruning целиком: цикл перебирает все числа до n, даже если оставшихся чисел меньше, чем need − 1.",
					},
				},
				{
					ID:       "pc2-start",
					Type:     "code",
					Prompt:   "Subsets (LeetCode 78). В коде вызов dfs(i + 1, path) заменили на dfs(start + 1, path). Сколько объектов list окажется в res для nums = [1, 2, 3]?",
					Language: "python",
					Code: `nums = [1, 2, 3]
res = []
def dfs(start, path):
    res.append(path[:])
    for i in range(start, len(nums)):
        path.append(nums[i])
        dfs(start + 1, path)
        path.pop()
dfs(0, [])`,
					Options: []string{"40", "16", "8", "Recursion не закончится"},
					Answer:  1,
					Explain: "В res добавляется один list в начале каждого вызова dfs, поэтому считаем все вызовы. На глубине 0 (start = 0) 1 вызов делает 3 ветки с start = 1. Каждый из этих 3 вызовов перебирает i = 1, 2 (2 ветки) с start = 2: получаем 3 · 2 = 6 вызовов. Каждый из них перебирает i = 2 (1 ветка) с start = 3: ещё 6 вызовов, где цикл пуст. Всего 1 + 3 + 6 + 6 = 16 вызовов и 16 объектов list.",
					OptionExplains: []string{
						"40 равно 1 + 3 + 9 + 27, будто цикл всегда идёт с 0 и даёт по 3 ветки на каждой глубине. Здесь start увеличивается на 1, и длина range(start, 3) уменьшается.",
						"",
						"8 это число ответов при правильном вызове dfs(i + 1, path). С start + 1 после числа 3 на глубине 1 снова можно взять число с индексом 1, появляются лишние ветки вроде [3, 2].",
						"Recursion заканчивается, так как на каждом шаге аргумент start увеличивается на 1 и быстро достигает len(nums) = 3.",
					},
				},
				{
					ID:       "pc2-copy",
					Type:     "code",
					Prompt:   "Здесь ответ сохраняют без копии: res.append(path). Что вернёт combine(4, 2)?",
					Language: "python",
					Code: `def combine(n, k):
    res = []
    def dfs(start, path):
        if len(path) == k:
            res.append(path)
            return
        for x in range(start, n + 1):
            path.append(x)
            dfs(x + 1, path)
            path.pop()
    dfs(1, [])
    return res`,
					Options: []string{
						"Все 6 наборов: [[1, 2], [1, 3], ..., [3, 4]]",
						"Шесть раз [3, 4]",
						"Шесть пустых list: [[], [], [], [], [], []]",
						"Один пустой list: [[]]",
					},
					Answer:  2,
					Explain: "Все вызовы работают с одним общим списком path. Запись res.append(path) без среза path[:] кладёт в res 6 ссылок на этот один и тот же объект list. После завершения dfs(1, []) каждый append отменён соответствующим pop(), поэтому общий список path пустой, и все 6 элементов res показывают [].",
					OptionExplains: []string{
						"Так было бы при сохранении независимой копии path[:]. Без копирования все элементы res ссылаются на один изменяемый list.",
						"Набор [3, 4] был последним при добавлении в res, но после возврата из этого вызова path.pop() очищает 4 и 3 из общего списка.",
						"",
						"res.append(path) выполняется все 6 раз при len(path) == 2, поэтому в res 6 ссылок, а не одна.",
					},
				},
				{
					ID:      "pc2-bitmask",
					Type:    "choice",
					Prompt:  "Bitmask Enumeration строит Subsets для Array nums = [10, 20, 30, 40] по правилу: элемент nums[i] входит в Subset, если бит i в mask равен 1 (биты нумеруются с 0 справа налево). Какой Subset задаёт mask = 10 (в двоичной записи 1010)?",
					Options: []string{"[10, 30]", "[20, 40]", "[20, 30]", "[10, 40]"},
					Answer:  1,
					Explain: "В двоичной записи 1010 биты справа налево (от индекса 0 к индексу 3) равны: бит 0 = 0, бит 1 = 1, бит 2 = 0, бит 3 = 1. Единицы стоят на позициях i = 1 и i = 3. Берём nums[1] = 20 и nums[3] = 40, получаем [20, 40].",
					OptionExplains: []string{
						"[10, 30] читает биты слева направо, как будто старший бит слева имеет индекс 0. Выражение (mask >> i) & 1 проверяет бит с индексом i справа.",
						"",
						"[20, 30] относится к двоичной записи 0110 (число 6), где единицы стоят на позициях 1 и 2, либо считает биты с 1 вместо 0.",
						"[10, 40] относится к двоичной записи 1001 (число 9), где единицы стоят на позициях 0 и 3.",
					},
				},
				{
					ID:      "pc2-prune-max",
					Type:    "short",
					Prompt:  "В combine(7, 4) с Pruning уже выбран первый элемент: path = [2]. Какое наибольшее число x нужно рассмотреть вторым в наборе, чтобы ещё можно было добрать полный ответ из 4 чисел до 7?",
					Answer:  "5",
					Explain: "Длина ответа k = 4, уже выбран 1 элемент, поэтому нужно добрать need = 4 − 1 = 3 числа. При выборе x одно из них это само x, а после x среди чисел от x + 1 до 7 должно остаться хотя бы need − 1 = 2 числа: 7 − x ≥ 2, то есть x ≤ 5. Проверка: из x = 5 получается [2, 5, 6, 7], а после x = 6 остаётся только 7.",
					CommonMistakes: map[string]string{
						"6": "6 даёт ошибку на 1: после числа 6 до 7 остаётся только одно число 7, и собрать 4 числа в [2, 6, ...] невозможно.",
						"7": "7 получается без Pruning, когда цикл заходит в тупиковые ветки [2, 6] и [2, 7].",
						"4": "4 получается, если вычесть все k = 4 вместо оставшихся need = k − len(path) = 3: теряется правильный набор [2, 5, 6, 7].",
						"3": "3 это start или число оставшихся элементов need = 3, а не наибольшее допустимое x.",
					},
					WrongHint: "Проверьте, сколько ещё чисел (need − 1) должно стоять правее x в диапазоне от 1 до 7, чтобы длина набора достигла 4.",
				},
				{
					ID:       "pc2-save-where",
					Type:     "code",
					Prompt:   "Ученик сохраняет ответ только при start == len(nums). Что вернёт subsets([1, 2, 3])?",
					Language: "python",
					Code: `def dfs(start, path):
    if start == len(nums):
        res.append(path[:])
    for i in range(start, len(nums)):
        path.append(nums[i])
        dfs(i + 1, path)
        path.pop()`,
					Options: []string{
						"[[1, 2, 3], [1, 3], [2, 3], [3]]",
						"[[1, 2, 3]]",
						"Все 8 Subsets, как обычно",
						"[[], [1], [1, 2], [1, 2, 3]]",
					},
					Answer:  0,
					Explain: "Цикл передаёт в следующий вызов i + 1, поэтому start становится равен len(nums) = 3 только сразу после добавления последнего элемента nums[2] = 3. Все наборы без числа 3 (например, [], [1], [2], [1, 2]) заканчиваются при start < 3 и не попадают в res. В схеме со start каждое состояние path это готовый Subset, поэтому res.append(path[:]) нужен в начале каждого вызова.",
					OptionExplains: []string{
						"",
						"Длина path равна 3 только для [1, 2, 3], но start равен 3 и для [1, 3], [2, 3], [3], потому что в них последним добавили 3.",
						"Наборы без последнего числа 3 ([], [1], [2], [1, 2]) заканчивают цикл и возвращаются раньше, чем start доходит до 3.",
						"Сюда попали только префиксы одного пути, но условие проверяет start == 3: у [], [1] и [1, 2] значение start равно 0, 1 и 2.",
					},
				},
				{
					ID:      "pc2-phone",
					Type:    "short",
					Prompt:  `Letter Combinations of a Phone Number (LeetCode 17): на кнопке 2 три буквы (abc), на кнопке 7 четыре буквы (pqrs), на кнопке 9 четыре буквы (wxyz). Сколько String вернёт letterCombinations("279")?`,
					Answer:  "48",
					Explain: "Каждая цифра в digits задаёт глубину Tree, где выбирается одна буква соответствующей кнопки. Порядок букв важен. По Product Rule число String равно произведению размеров кнопок: 3 · 4 · 4 = 48.",
					CommonMistakes: map[string]string{
						"27":  "27 равно 3 · 3 · 3: на кнопках 7 и 9 не 3 буквы, а по 4 буквы (pqrs и wxyz).",
						"64":  "64 равно 4 · 4 · 4: на кнопке 2 только 3 буквы (abc), а не 4.",
						"11":  "11 складывает 3 + 4 + 4 по Sum Rule вместо умножения. Здесь выбирается по одной букве на каждую из трёх позиций подряд, поэтому нужен Product Rule.",
						"24":  "24 равно 3 · 4 · 2 и учитывает не все буквы третьей кнопки.",
						"144": "144 равно 48 · 3, это общее число букв во всех 48 ответах (размер результата), а задача спрашивает число самих String.",
					},
					WrongHint: "На кнопке 2 три буквы, а на 7 и 9 по четыре; перемножьте число вариантов для каждой позиции String.",
				},
			},
			Links: []sets.Link{
				{Title: "Backtracking: первые примеры", URL: "https://notes.algoprog.ru/ru/backtrack/01_1_elementary.html", Source: "Заметки П. Калинина (algoprog)"},
				{Title: "Subsets: построение всех вариантов", URL: "https://habr.com/ru/companies/vk/articles/420605/", Source: "Хабр"},
				{Title: "Backtracking", URL: "https://ru.wikipedia.org/wiki/Поиск_с_возвратом", Source: "Википедия"},
				{Title: "Recursion: Subsets, Permutations и N-Queens", URL: "https://usaco.guide/bronze/complete-rec", Source: "USACO Guide (англ.)"},
				{Title: "Стоимость append и pop у list", URL: "https://docs.python.org/3/builtins/time-complexity.html#list", Source: "Python docs (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "pc2-take-skip",
					Title: "Tree «взять или нет» для [1, 2, 3]",
					Frames: []sets.FigureFrame{
						{Caption: "Корень: пустой выбор []. На глубине 0 одна вершина.", Rows: []sets.FigureRow{
							{Label: "Tree", Cells: []any{"[]", "", "", "", "", "", "", "", "", "", "", "", "", "", ""}, Marked: []int{0}, Tree: true},
							{Label: "вершин на глубине", Cells: []any{1}},
						}},
						{Caption: "Рёбра глубины 0 решают число 1: левое ребро берёт его, правое не берёт. На глубине 1 две вершины.", Rows: []sets.FigureRow{
							{Label: "Tree", Cells: []any{"[]", "1", "[]", "", "", "", "", "", "", "", "", "", "", "", ""}, Marked: []int{1, 2}, Tree: true},
							{Label: "вершин на глубине", Cells: []any{1, 2}},
						}},
						{Caption: "Рёбра глубины 1 решают число 2. У каждой вершины снова 2 ребёнка: на глубине 2 четыре вершины.", Rows: []sets.FigureRow{
							{Label: "Tree", Cells: []any{"[]", "1", "[]", "1 2", "1", "2", "[]", "", "", "", "", "", "", "", ""}, Marked: []int{3, 4, 5, 6}, Tree: true},
							{Label: "вершин на глубине", Cells: []any{1, 2, 4}},
						}},
						{Caption: "Рёбра глубины 2 решают число 3. 8 листьев дают 8 Subsets. Всего вершин 1 + 2 + 4 + 8 = 15 = 2⁴ − 1.", Rows: []sets.FigureRow{
							{Label: "Tree", Cells: []any{"[]", "1", "[]", "1 2", "1", "2", "[]", "1 2 3", "1 2", "1 3", "1", "2 3", "2", "3", "[]"}, Marked: []int{7, 8, 9, 10, 11, 12, 13, 14}, Tree: true},
							{Label: "вершин на глубине", Cells: []any{1, 2, 4, 8}},
						}},
					},
				},
				{
					ID:    "pc2-call-frames",
					Title: "Call Stack для f(3)",
					Frames: []sets.FigureFrame{
						{Caption: "Вызов f(3) кладёт первый кадр: n = 3. Кадр работает: n не равно 0, поэтому f(3) вызывает f(2).", Rows: []sets.FigureRow{
							{Label: "f(3)", Cells: []any{"n = 3", "работает"}, Marked: []int{0, 1}},
						}},
						{Caption: "f(2) кладёт свой кадр сверху. Работает только верхний кадр, f(3) ждёт результат f(2). Кадров 2.", Rows: []sets.FigureRow{
							{Label: "f(2)", Cells: []any{"n = 2", "работает"}, Marked: []int{0, 1}},
							{Label: "f(3)", Cells: []any{"n = 3", "ждёт f(2)"}},
						}},
						{Caption: "f(1) сверху, кадров 3. Каждый нижний кадр помнит своё n и ждёт вызов над ним.", Rows: []sets.FigureRow{
							{Label: "f(1)", Cells: []any{"n = 1", "работает"}, Marked: []int{0, 1}},
							{Label: "f(2)", Cells: []any{"n = 2", "ждёт f(1)"}},
							{Label: "f(3)", Cells: []any{"n = 3", "ждёт f(2)"}},
						}},
						{Caption: "f(0): n = 0, это условие остановки. Кадров 4, то есть n + 1 при n = 3. f(0) сразу возвращает 1.", Rows: []sets.FigureRow{
							{Label: "f(0)", Cells: []any{"n = 0", "вернёт 1"}, Marked: []int{0, 1}},
							{Label: "f(1)", Cells: []any{"n = 1", "ждёт f(0)"}},
							{Label: "f(2)", Cells: []any{"n = 2", "ждёт f(1)"}},
							{Label: "f(3)", Cells: []any{"n = 3", "ждёт f(2)"}},
						}},
						{Caption: "Кадр f(0) снят. f(1) получил 1 и возвращает 1 · 1 = 1. Кадров 3.", Rows: []sets.FigureRow{
							{Label: "f(1)", Cells: []any{"n = 1", "вернёт 1 · 1 = 1"}, Marked: []int{0, 1}},
							{Label: "f(2)", Cells: []any{"n = 2", "ждёт f(1)"}},
							{Label: "f(3)", Cells: []any{"n = 3", "ждёт f(2)"}},
						}},
						{Caption: "Кадр f(1) снят. f(2) получил 1 и возвращает 2 · 1 = 2. Кадров 2.", Rows: []sets.FigureRow{
							{Label: "f(2)", Cells: []any{"n = 2", "вернёт 2 · 1 = 2"}, Marked: []int{0, 1}},
							{Label: "f(3)", Cells: []any{"n = 3", "ждёт f(2)"}},
						}},
						{Caption: "Кадр f(2) снят. f(3) получил 2 и возвращает 3 · 2 = 6. Кадров 1.", Rows: []sets.FigureRow{
							{Label: "f(3)", Cells: []any{"n = 3", "вернёт 3 · 2 = 6"}, Marked: []int{0, 1}},
						}},
						{Caption: "Кадр f(3) снят, Call Stack пуст. f(3) = 6 = 3!. Кадры сняли в обратном порядке: f(0), f(1), f(2), f(3).", Rows: []sets.FigureRow{
							{Label: "результат", Cells: []any{6}},
						}},
					},
				},
			},
		},
		{
			Title:         "Повторы и Pruning",
			Summary:       "Sorting и пропуск убирают повторные ответы Backtracking. Pruning останавливает бесполезные ветки. Считаем вызовы, проверки, копии и память префиксов.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 1}},
			Lesson:        lesson3,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/subsets-ii/",
					Number:     number(90),
					Title:      "Subsets II",
					Difficulty: "medium",
					Topics:     []string{"Array", "Backtracking", "Sorting"},
					Note:       "После Sorting пропускайте равное число только при i > start. n - длина Array, fᵢ - число копий значения номер i, U = (f₁ + 1) · (f₂ + 1) · ... - число ответов. Время: O(n log n + nU): U вызовов, в каждом не больше n проверок, копии пишут nU/2 чисел. Память: O(n) дополнительной с Call Stack и Sorting; ответ U списков и nU/2 чисел. Для [1, 2, 2] получаем 6 ответов и копируем 9 чисел. Построение всех 2ⁿ результатов до удаления повторов требует O(n · 2ⁿ) времени.",
					Statement: `<p>Дан Array целых чисел <code>nums</code>. В нём могут быть повторы. Верните <em>все различные Subsets</em> этого Array, включая пустой.</p><p>В ответе <strong>не должно</strong> быть одинаковых Subsets. Порядок в ответе <strong>любой</strong>.</p><p>Метод класса <code>Solution</code>: <code>def subsetsWithDup(self, nums: list[int]) -&gt; list[list[int]]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,2]
<strong>Выход:</strong> [[],[1],[1,2],[1,2,2],[2],[2,2]]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [0]
<strong>Выход:</strong> [[],[0]]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10</code></li><li><code>-10 ≤ nums[i] ≤ 10</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "subsetsWithDup", Order: "any-nested"}, Cases: []sets.TestCase{
						{Input: "[[1,2,2]]", Expected: text("[[],[1],[1,2],[1,2,2],[2],[2,2]]")},
						{Input: "[[0]]", Expected: text("[[],[0]]")},
						{Input: "[[2,2,2]]", Expected: text("[[],[2],[2,2],[2,2,2]]")},
						{Input: "[[4,4,4,1,4]]", Expected: text("[[],[1],[1,4],[1,4,4],[1,4,4,4],[1,4,4,4,4],[4],[4,4],[4,4,4],[4,4,4,4]]")},
						{Input: "[[-1,1,-1]]", Expected: text("[[],[-1],[-1,-1],[-1,-1,1],[-1,1],[1]]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/permutations-ii/",
					Number:     number(47),
					Title:      "Permutations II",
					Difficulty: "medium",
					Topics:     []string{"Array", "Backtracking", "Sorting"},
					Note:       "После Sorting берите равные числа по порядку мест. n - длина Array, U - число разных ответов, V - число вызовов с неполным path, V ≤ nU. Время: O(n log n + nV + nU), цикл проверяет nV мест. Память: O(n) дополнительной; ответ nU чисел. Для [1, 1, 2] это 18 проверок и 9 чисел ответа. Для n равных чисел U = 1, но проверок n².",
					Statement: `<p>Дан Array чисел <code>nums</code>. В нём могут быть повторы. Верните все возможные <strong>различные</strong> Permutations. Порядок в ответе <strong>любой</strong>.</p><p>Метод класса <code>Solution</code>: <code>def permuteUnique(self, nums: list[int]) -&gt; list[list[int]]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,1,2]
<strong>Выход:</strong> [[1,1,2],[1,2,1],[2,1,1]]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> [[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 8</code></li><li><code>-10 ≤ nums[i] ≤ 10</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "permuteUnique", Order: "any"}, Cases: []sets.TestCase{
						{Input: "[[1,1,2]]", Expected: text("[[1,1,2],[1,2,1],[2,1,1]]")},
						{Input: "[[1,2,3]]", Expected: text("[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]")},
						{Input: "[[0]]", Expected: text("[[0]]")},
						{Input: "[[2,2,2]]", Expected: text("[[2,2,2]]")},
						{Input: "[[-1,-1,3,3]]", Expected: text("[[-1,-1,3,3],[-1,3,-1,3],[-1,3,3,-1],[3,-1,-1,3],[3,-1,3,-1],[3,3,-1,-1]]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/combination-sum/",
					Number:     number(39),
					Title:      "Combination Sum",
					Difficulty: "medium",
					Topics:     []string{"Array", "Backtracking"},
					Note:       "Кандидаты положительны. Передавайте start = i; после Sorting используйте Pruning через break. m - число кандидатов, T - цель, d = ⌊T/min(candidates)⌋, V - число вызовов, R - число ответов, S - сумма их длин. Время: O(m log m + V + S). Память: O(m + d) дополнительной; ответ O(R + S). Для [2, 3, 6, 7], T = 7: 10 вызовов, R = 2, S = 4. Вариант с выходом при remain < 0 делает 28 вызовов.",
					Statement: `<p>Дан Array <strong>разных</strong> положительных целых чисел <code>candidates</code> и целое число <code>target</code>. Верните Array всех <strong>различных Combinations</strong> чисел из <code>candidates</code>, сумма которых равна <code>target</code>. Порядок Combinations в ответе <strong>любой</strong>.</p><p><strong>Одно и то же</strong> число из <code>candidates</code> можно брать <strong>сколько угодно раз</strong>. Два результата различны, если хотя бы одно число встречается в них разное количество раз.</p><p>Тесты составлены так, что для каждого входа различных Combinations с суммой <code>target</code> меньше <code>150</code>.</p><p>Метод класса <code>Solution</code>: <code>def combinationSum(self, candidates: list[int], target: int) -&gt; list[list[int]]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> candidates = [2,3,6,7], target = 7
<strong>Выход:</strong> [[2,2,3],[7]]
<strong>Пояснение:</strong> 
Числа 2 и 3 есть в candidates, и 2 + 2 + 3 = 7. Число 2 можно брать несколько раз.
Число 7 есть в candidates, и 7 = 7.
Других Combinations нет.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> candidates = [2,3,5], target = 8
<strong>Выход:</strong> [[2,2,2,2],[2,3,3],[3,5]]</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> candidates = [2], target = 1
<strong>Выход:</strong> []</pre><h3>Ограничения</h3><ul><li><code>1 ≤ candidates.length ≤ 30</code></li><li><code>2 ≤ candidates[i] ≤ 40</code></li><li>все элементы <code>candidates</code> разные</li><li><code>1 ≤ target ≤ 40</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "combinationSum", Order: "any-nested"}, Cases: []sets.TestCase{
						{Input: "[[2,3,6,7],7]", Expected: text("[[2,2,3],[7]]")},
						{Input: "[[2,3,5],8]", Expected: text("[[2,2,2,2],[2,3,3],[3,5]]")},
						{Input: "[[2],1]", Expected: text("[]")},
						{Input: "[[8,7,4,3],11]", Expected: text("[[3,4,4],[3,8],[4,7]]")},
						{Input: "[[5],15]", Expected: text("[[5,5,5]]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/generate-parentheses/",
					Number:     number(22),
					Title:      "Generate Parentheses",
					Difficulty: "medium",
					Topics:     []string{"String", "Backtracking"},
					Note:       "n - число пар скобок, R - число правильных String. Вызовов не больше (2n + 1) · R. Время: O(n² · R) у кода с s + символ: каждый вызов строит String длины до 2n; это верхняя оценка. Память: O(n²) дополнительной у кода с s + символ, потому что Call Stack держит все префиксы пути; ответ 2n · R символов. При n = 3: 22 вызова, до первого сохранения в Call Stack 21 символ, ответ 30 символов в 5 String. Общий list с append/pop и join в конце пути даёт O(nR) времени и O(n) дополнительной памяти.",
					Statement: `<p>Дано число <code>n</code>: количество пар скобок. Напишите функцию, которая строит <em>все правильные String из скобок</em> с <code>n</code> парами. У каждой закрывающей скобки должна быть своя открывающая перед ней.</p><p>Метод класса <code>Solution</code>: <code>def generateParenthesis(self, n: int) -&gt; list[str]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 3
<strong>Выход:</strong> ["((()))","(()())","(())()","()(())","()()()"]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 1
<strong>Выход:</strong> ["()"]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 8</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "generateParenthesis", Order: "any"}, Cases: []sets.TestCase{
						{Input: "[3]", Expected: text(`["((()))","(()())","(())()","()(())","()()()"]`)},
						{Input: "[1]", Expected: text(`["()"]`)},
						{Input: "[2]", Expected: text(`["(())","()()"]`)},
						{Input: "[4]", Expected: text(`["(((())))","((()()))","((())())","((()))()","(()(()))","(()()())","(()())()","(())(())","(())()()","()((()))","()(()())","()(())()","()()(())","()()()()"]`)},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1097/B",
					Title:      "Petr and a Combination Lock",
					Difficulty: "medium",
					Topics:     []string{"Backtracking", "Subsets"},
					Note:       "Codeforces, рейтинг 1200. n - число поворотов. Backtracking обновляет сумму при каждом выборе знака. Время: O(2ⁿ), до 2ⁿ⁺¹ − 1 вызовов. Память: O(n) для Call Stack; ответ YES/NO занимает O(1). Для [10, 20, 30] достаточно 5 вызовов; для [10, 10, 10] нужны все 15.",
					Statement: `<p>Петя только что купил новую машину. Он приехал на самую известную заправку Петербурга, чтобы заправить машину, и вдруг увидел, что бензобак закрыт кодовым замком. На замке есть шкала на <code>360</code> градусов и стрелка. Сначала стрелка указывает на ноль.</p><p>Петя позвонил продавцу машины. Продавец сказал, что нужно повернуть колесо замка ровно <code>n</code> раз. <code>i</code>-й поворот должен быть на <code>a<sub>i</sub></code> градусов, по часовой стрелке или против часовой стрелки. После всех <code>n</code> поворотов стрелка должна снова указывать на ноль.</p><p>Петя немного запутался: он не знает, какие повороты делать по часовой стрелке, а какие против часовой стрелки. Способов повернуть замок много. Помогите ему: узнайте, есть ли хотя бы один способ, при котором после всех <code>n</code> поворотов стрелка снова будет указывать на ноль.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>n</code> (<code>1 ≤ n ≤ 15</code>): количество поворотов.</p><p>В каждой из следующих <code>n</code> строк записано одно целое число <code>a<sub>i</sub></code> (<code>1 ≤ a<sub>i</sub> ≤ 180</code>): угол <code>i</code>-го поворота в градусах.</p><h3>Выходные данные</h3><p>Если можно сделать все повороты так, чтобы после них стрелка указывала на ноль, выведите одно слово <code>YES</code>. Иначе выведите <code>NO</code>. В этом случае Петя, наверное, купит новую машину.</p><p>Каждую букву ответа можно вывести в верхнем или нижнем регистре.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3
10
20
30</pre><p><strong>Выходные данные:</strong></p><pre>YES</pre><p><strong>Пояснение:</strong> Первый и второй повороты делаем по часовой стрелке, а третий поворот против часовой стрелки.</p><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>3
10
10
10</pre><p><strong>Выходные данные:</strong></p><pre>NO</pre><p><strong>Пояснение:</strong> Здесь нельзя сделать повороты так, чтобы в конце стрелка указывала на ноль.</p><h3>Пример 3</h3><p><strong>Входные данные:</strong></p><pre>3
120
120
120</pre><p><strong>Выходные данные:</strong></p><pre>YES</pre><p><strong>Пояснение:</strong> Петя может сделать все три поворота по часовой стрелке. Тогда колесо повернётся на <code>360</code> градусов по часовой стрелке, и стрелка снова будет указывать на ноль.</p><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 15</code></li><li><code>1 ≤ a<sub>i</sub> ≤ 180</code></li><li>Ограничение по времени: 1 секунда на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio", IgnoreCase: true}, Cases: []sets.TestCase{
						{Input: `3
10
20
30
`, Expected: text(`YES
`)},
						{Input: `3
10
10
10
`, Expected: text(`NO
`)},
						{Input: `3
120
120
120
`, Expected: text(`YES
`)},
						{Input: `1
180
`, Expected: text(`NO
`)},
						{Input: `15
24
24
24
24
24
24
24
24
24
24
24
24
24
24
24
`, Expected: text(`YES
`)},
						{Input: `15
1
1
1
1
1
1
1
1
1
1
1
1
1
1
1
`, Expected: text(`NO
`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:       "pc3-dup-skip",
					Type:     "code",
					Prompt:   "Subsets II, nums = [3, 3, 5]. В правиле пропуска ошибочно написали i > 0 вместо i > start. Что вернёт код?",
					Language: "python",
					Code: `nums.sort()
def dfs(start, path):
    result.append(path[:])
    for i in range(start, len(nums)):
        if i > 0 and nums[i] == nums[i - 1]:
            continue
        path.append(nums[i])
        dfs(i + 1, path)
        path.pop()`,
					Options: []string{
						"[[], [3], [3, 3], [3, 3, 5], [3, 5], [5]]",
						"[[], [3], [3, 5], [5]]",
						"[[], [3], [3, 3], [3, 5], [5]]",
						"[[], [3], [3, 3], [3, 3, 5], [5]]",
					},
					Answer:  1,
					Explain: "После Sorting равные тройки стоят на индексах 0 и 1. В вызове с path = [3] цикл начинается с start = 1. Условие i > 0 и nums[1] == nums[0] пропускает вторую тройку даже при i == start, хотя первая тройка уже лежит в path, а не в ветках этого цикла. Поэтому [3, 3] и [3, 3, 5] теряются, и код возвращает [[], [3], [3, 5], [5]].",
					OptionExplains: []string{
						"Это все 6 правильных Subsets при верном условии i > start, когда первую копию в цикле (i == start) пропускать нельзя.",
						"",
						"Если пропустить i == 1 при start == 1, потеряются оба ответа с двумя тройками: и [3, 3], и его продолжение [3, 3, 5].",
						"С i > 0 потеряются оба ответа с двумя тройками ([3, 3] и [3, 3, 5]), а [3, 5] как раз сохранится, так как 5 стоит на индексе 2 и не равно 3.",
					},
				},
				{
					ID:      "pc3-sort-first",
					Type:    "short",
					Prompt:  "Код Subsets II с пропуском (i > start and nums[i] == nums[i - 1]) запустили без nums.sort(). nums = [2, 2, 1, 2]. Сколько результатов он вернёт?",
					Answer:  "12",
					Explain: "Без Sorting равные элементы могут не стоять рядом. Проверка срабатывает только в цикле корня (start = 0) при i = 1, где вторая двойка стоит рядом с первой. Так отбрасывается ветка индекса 1, которая дала бы 4 результата: [2], [2, 1], [2, 2], [2, 1, 2]. Остаются 16 − 4 = 12 результатов, среди которых всё ещё есть повторы (например, [2, 1] и [1, 2]).",
					CommonMistakes: map[string]string{
						"8":  "8 это число различных Subsets после правильного Sorting Array [1, 2, 2, 2]: (1 + 1) · (3 + 1) = 8. Без Sorting последняя двойка отделена единицей и даёт повторы.",
						"16": "16 равно 2⁴ и было бы без всяких пропусков, но первые две двойки стоят рядом, поэтому на шаге i = 1 в корне ветка из 4 вариантов всё же пропускается.",
						"10": "Без Sorting правило не может пропустить последнюю двойку на индексе 3: рядом с ней стоит 1, а не 2.",
						"14": "Пропуск на шаге i = 1 отсекает не 2 результата, а всю ветку из 2² = 4 результатов для оставшихся двух элементов [1, 2].",
					},
					WrongHint: "Посмотрите, в каких циклах соседние элементы списка [2, 2, 1, 2] равны: пропускается вся ветка или только один лист?",
				},
				{
					ID:      "pc3-perm-dup-count",
					Type:    "choice",
					Prompt:  "Сколько разных 5-значных кодов можно составить, переставляя все цифры Array [1, 1, 2, 2, 2]?",
					Options: []string{"120", "60", "20", "10"},
					Answer:  3,
					Explain: "Всего 5 позиций дают 5! = 120 порядков индексов. Две единицы можно переставить между собой 2! = 2 способами, а три двойки 3! = 6 способами без изменения кода. По Product Rule каждый код повторяется 2! · 3! = 12 раз, поэтому разных кодов 120 / 12 = 10.",
					OptionExplains: []string{
						"120 равно 5! и считает все цифры разными, повторяя каждый код 2! · 3! = 12 раз.",
						"60 равно 5! / 2! и учитывает повторы только цифры 1, забыв разделить на 3! для трёх двоек.",
						"20 равно 5! / (2 · 3) и делит на частоты вместо Factorial этих частот (2! · 3!).",
						"",
					},
				},
				{
					ID:       "pc3-reuse-start",
					Type:     "code",
					Prompt:   "Combination Sum, candidates = [2, 3], цель 7. Глубже передают start = 0, а не i. Сколько результатов окажется в result?",
					Language: "python",
					Code: `candidates = [2, 3]
result = []
def dfs(start, remain, path):
    if remain == 0:
        result.append(path[:])
        return
    for i in range(start, len(candidates)):
        if candidates[i] > remain:
            break
        path.append(candidates[i])
        dfs(0, remain - candidates[i], path)
        path.pop()
dfs(0, 7, [])`,
					Options: []string{"3", "1", "6", "Ни одного: Recursion не закончится"},
					Answer:  0,
					Explain: "Единственный набор с суммой 7 это две двойки и тройка. Но при вызове dfs(0, ...) после тройки цикл снова начинает с индекса 0 и разрешает брать двойку. В result попадают все различные порядки этих чисел: [2, 2, 3], [2, 3, 2] и [3, 2, 2], всего 3 результата.",
					OptionExplains: []string{
						"",
						"1 результат [2, 2, 3] получается при правильном вызове dfs(i, ...), который не возвращается к меньшим индексам.",
						"6 равно 3!, но две двойки в [2, 2, 3] одинаковые: списки [2, 2, 3], [2, 3, 2] и [3, 2, 2] дают только 3 результата, а не 6.",
						"Recursion заканчивается: каждый кандидат не меньше 2, поэтому remain строго уменьшается, а break отсекает ветки при candidates[i] > remain.",
					},
				},
				{
					ID:       "pc3-prune",
					Type:     "code",
					Prompt:   "Combination Sum, candidates = [5, 2, 3], цель 7. Ученик забыл candidates.sort(), но оставил break. Что вернёт код?",
					Language: "python",
					Code: `def dfs(start, remain, path):
    if remain == 0:
        result.append(path[:])
        return
    for i in range(start, len(candidates)):
        if candidates[i] > remain:
            break
        path.append(candidates[i])
        dfs(i, remain - candidates[i], path)
        path.pop()`,
					Options: []string{"[[5, 2], [2, 2, 3]]", "[[2, 2, 3]]", "[]", "[[5, 2]]"},
					Answer:  1,
					Explain: "Сначала цикл берёт candidates[0] = 5 и вызывает dfs(0, 2, [5]). В новом вызове при i = 0 выполняется 5 > 2, и break сразу прерывает цикл, не дойдя до двойки на индексе 1. Набор [5, 2] теряется. На следующем шаге корня i = 1 (число 2) двойки и тройка стоят после 5, поэтому [2, 2, 3] код всё-таки находит.",
					OptionExplains: []string{
						"Набор [5, 2] теряется: после выбора 5 цикл начинает с i = 0, видит 5 > 2 и выходит через break раньше, чем дойдёт до 2.",
						"",
						"Когда корень начинает с i = 1 (число 2), он не смотрит на число 5 слева, поэтому добирает [2, 2, 3] без срабатывания break на 5.",
						"Наоборот: [5, 2] как раз теряется из-за раннего break на 5 > 2, а [2, 2, 3] находится.",
					},
				},
				{
					ID:      "pc3-paren-branch",
					Type:    "short",
					Prompt:  "Generate Parentheses, n = 4. Код уже построил String «(()(». Сколько готовых String даст эта ветка?",
					Answer:  "3",
					Explain: "В префиксе «(()(» уже 3 открывающих и 1 закрывающая скобка (баланс 2). Осталось поставить одну «(» и три «)». Баланс не должен падать ниже нуля, поэтому последняя «(» не может стоять самым последним (восьмым) символом, иначе 7-й символ «)» даст 3 открывающих и 4 закрывающих (баланс −1). Четвёртая «(» подходит на позиции 5, 6 или 7 (при счёте с 1): получаем (()(())), (()()()) и (()())().",
					CommonMistakes: map[string]string{
						"4": "4 расставляет одну «(» на любое из 4 оставшихся мест, но на последнем месте получится неправильная String «(()()))(» с балансом −1 на седьмом символе.",
						"2": "Вы пропустили один из трёх вариантов: допустимы (()(())), (()()()) и (()())().",
						"1": "Вариант (()(())) не единственный: закрывающие скобки можно ставить раньше новой «(», пока closed < opened.",
						"6": "6 считает наборы без учёта условия closed < opened и длины, но осталось только одно свободное место для «(» и три для «)».",
					},
					WrongHint: "Посчитайте, сколько «(» и «)» осталось добавить до 4 пар, и проверьте, на каких местах может стоять последняя «(» без отрицательного баланса.",
				},
				{
					ID:      "pc3-lock-mod",
					Type:    "choice",
					Prompt:  "В задаче о кодовом замке (Codeforces 1097B) ученик проверяет условие остановки return total == 0 вместо return total % 360 == 0. На каком входе a этот код выдаст NO вместо правильного YES?",
					Options: []string{"[10, 20, 30]", "[150, 120, 90]", "[50, 50, 50]", "[40, 50, 90]"},
					Answer:  1,
					Explain: "Стрелка возвращается на ноль после каждого полного оборота в 360 градусов, поэтому подходит любая сумма, кратная 360, а не только 0. Для [150, 120, 90] сумма 150 + 120 + 90 = 360 даёт YES, но проверка total == 0 её пропускает; остальные комбинации знаков дают ±180, ±120 и ±60, и ни одна не равна 0.",
					OptionExplains: []string{
						"Для [10, 20, 30] сумма 10 + 20 − 30 равна ровно 0, поэтому проверка total == 0 случайно выдаст правильный ответ YES.",
						"",
						"Для [50, 50, 50] возможные суммы ±50 и ±150 не кратны 360: правильный ответ здесь NO, и оба кода вернут NO.",
						"Для [40, 50, 90] сумма 40 + 50 − 90 равна 0, поэтому ошибочная проверка total == 0 тоже вернёт YES.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Backtracking: Pruning", URL: "https://notes.algoprog.ru/ru/backtrack/01_2_cuts.html", Source: "Заметки П. Калинина (algoprog)"},
				{Title: "Balanced Parentheses: определение", URL: "https://ru.wikipedia.org/wiki/Правильная_скобочная_последовательность", Source: "Википедия"},
				{Title: "Как работает Backtracking", URL: "https://thecode.media/backtracking/", Source: "Журнал «Код»"},
				{Title: "Balanced Parentheses: построение и Counting", URL: "https://cp-algorithms.com/combinatorics/bracket_sequences.html", Source: "cp-algorithms (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "pc3-skip-tree",
					Title: "Subsets II на [1, 2, 2]: пропуск повторной ветки",
					Frames: []sets.FigureFrame{
						{Caption: "Без правила пропуска: 8 результатов, ряд для каждой глубины path. Двойка на месте 1 это 2a, двойка на месте 2 это 2b. Выделены повторы: [2b] равен [2a], а [1, 2b] равен [1, 2a].", Rows: []sets.FigureRow{
							{Label: "глубина 0", Cells: []any{"[]"}},
							{Label: "глубина 1", Cells: []any{"[1]", "[2a]", "[2b]"}, Marked: []int{2}},
							{Label: "глубина 2", Cells: []any{"[1, 2a]", "[1, 2b]", "[2a, 2b]"}, Marked: []int{1}},
							{Label: "глубина 3", Cells: []any{"[1, 2a, 2b]"}},
						}},
						{Caption: "С правилом i > start and nums[i] == nums[i - 1]: ветки 2b в циклах вызовов [] и [1] пропущены. Остаются 6 ответов. В вызове [2a] копия 2b стоит на месте start, поэтому [2a, 2b] остаётся.", Rows: []sets.FigureRow{
							{Label: "глубина 0", Cells: []any{"[]"}},
							{Label: "глубина 1", Cells: []any{"[1]", "[2a]", "[2b]"}, Dimmed: []int{2}},
							{Label: "глубина 2", Cells: []any{"[1, 2a]", "[1, 2b]", "[2a, 2b]"}, Dimmed: []int{1}},
							{Label: "глубина 3", Cells: []any{"[1, 2a, 2b]"}},
						}},
					},
				},
				{
					ID:    "pc3-prefix-memory",
					Title: "Generate Parentheses: память префиксов",
					Frames: []sets.FigureFrame{
						{Caption: "n = 3. Перед первым result.append Call Stack удерживает String длины 0, 1, 2, 3, 4, 5, 6. Всего 21 символ. Знак ∅ обозначает пустой String и не добавляет символ. Каждый ряд s относится к отдельному вызову.", Rows: []sets.FigureRow{
							{Label: "s0", Cells: []any{"∅"}},
							{Label: "s1", Cells: []any{"("}},
							{Label: "s2", Cells: []any{"(", "("}},
							{Label: "s3", Cells: []any{"(", "(", "("}},
							{Label: "s4", Cells: []any{"(", "(", "(", ")"}},
							{Label: "s5", Cells: []any{"(", "(", "(", ")", ")"}},
							{Label: "s6", Cells: []any{"(", "(", "(", ")", ")", ")"}},
							{Label: "Символы", Cells: []any{21}},
						}},
						{Caption: "Вариант с общим list: все 7 вызовов используют один path из 6 элементов. join создаёт String ответа из 6 символов. Дополнительная память с Call Stack равна O(n), готовые String учитываются отдельно.", Rows: []sets.FigureRow{
							{Label: "path", Cells: []any{"(", "(", "(", ")", ")", ")"}},
							{Label: "Ответ", Cells: []any{"(", "(", "(", ")", ")", ")"}, Marked: []int{0, 1, 2, 3, 4, 5}},
						}},
					},
				},
			},
		},
		{
			Title:         "Порядок и номер",
			Summary:       "Next Permutation, Dynamic Programming для путей в сетке, Permutation Sequence и N-Queens. Каждый шаг проверяем на малых числах.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 1}, {Set: "permutations-and-combinations", Chapter: 2}},
			Lesson:        lesson4,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/next-permutation/",
					Number:     number(31),
					Title:      "Next Permutation",
					Difficulty: "medium",
					Topics:     []string{"Permutations", "Lexicographic Order"},
					Note:       "n - длина Array. Время: O(n): поиск i проверяет не больше n − 1 пар, поиск j не больше n − 1 чисел, разворот хвоста делает не больше ⌊n/2⌋ обменов. Память: O(1) дополнительной при развороте обменами двумя индексами, как требует задача; срезы из примера главы требуют O(n). Ответ остаётся во входном Array.",
					Statement: `<p><strong>Permutations</strong> Array целых чисел получают, если расставить его элементы во всех возможных порядках.</p><ul><li>Например, у <code>arr = [1,2,3]</code> есть такие Permutations: <code>[1,2,3], [1,3,2], [2,1,3], [2,3,1], [3,1,2], [3,2,1]</code>.</li></ul><p><strong>Next Permutation</strong> Array: следующий вариант в <strong>Lexicographic Order</strong>. Сравнивайте элементы слева направо до первого отличия. Меньший элемент означает меньший вариант. Если большего варианта нет, расположите Array по возрастанию.</p><ul><li>Next Permutation для <code>arr = [1,2,3]</code>: <code>[1,3,2]</code>.</li><li>Next Permutation для <code>arr = [2,3,1]</code>: <code>[3,1,2]</code>.</li><li>Next Permutation для <code>arr = [3,2,1]</code>: <code>[1,2,3]</code>, потому что большего варианта нет.</li></ul><p>Дан Array целых чисел <code>nums</code>. <em>Примените Next Permutation</em> к <code>nums</code>.</p><p>Меняйте Array <strong>на месте</strong> и используйте только постоянную дополнительную память. Метод ничего не возвращает. В примерах «Выход» показывает <code>nums</code> после вызова.</p><p>Метод класса <code>Solution</code>: <code>def nextPermutation(self, nums: list[int]) -&gt; None</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> [1,3,2]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [3,2,1]
<strong>Выход:</strong> [1,2,3]</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [1,1,5]
<strong>Выход:</strong> [1,5,1]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 100</code></li><li><code>0 ≤ nums[i] ≤ 100</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "nextPermutation", Check: "arg0"}, Cases: []sets.TestCase{
						{Input: "[[1,2,3]]", Expected: text("[1,3,2]")},
						{Input: "[[3,2,1]]", Expected: text("[1,2,3]")},
						{Input: "[[1,1,5]]", Expected: text("[1,5,1]")},
						{Input: "[[7]]", Expected: text("[7]")},
						{Input: "[[1,5,1]]", Expected: text("[5,1,1]")},
						{Input: "[[2,2,0,4,3,1]]", Expected: text("[2,2,1,0,3,4]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/unique-paths/",
					Number:     number(62),
					Title:      "Unique Paths",
					Difficulty: "medium",
					Topics:     []string{"Combinations", "Dynamic Programming"},
					Note:       "m - число строк сетки, n - число столбцов. Время: O(mn): (m − 1)(n − 1) сложений. Память: O(n) для одной строки Dynamic Programming; ответ - одно число.",
					Statement: `<p>На сетке <code>m x n</code> стоит робот. Сначала робот находится в <strong>левом верхнем углу</strong> (то есть в <code>grid[0][0]</code>). Робот хочет попасть в <strong>правый нижний угол</strong> (то есть в <code>grid[m - 1][n - 1]</code>). В любой момент робот может сделать ход только вниз или вправо.</p><p>Даны два целых числа <code>m</code> и <code>n</code>. Верните <em>количество разных путей, по которым робот может дойти до правого нижнего угла</em>.</p><p>Тесты составлены так, что ответ не больше <code>2 · 10<sup>9</sup></code>.</p><p>Метод класса <code>Solution</code>: <code>def uniquePaths(self, m: int, n: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> m = 3, n = 7
<strong>Выход:</strong> 28</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> m = 3, n = 2
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Из левого верхнего угла в правый нижний угол ведут 3 пути:
1. Вправо -&gt; Вниз -&gt; Вниз
2. Вниз -&gt; Вниз -&gt; Вправо
3. Вниз -&gt; Вправо -&gt; Вниз</pre><h3>Ограничения</h3><ul><li><code>1 ≤ m, n ≤ 100</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "uniquePaths"}, Cases: []sets.TestCase{
						{Input: "[3,7]", Expected: text("28")},
						{Input: "[3,2]", Expected: text("3")},
						{Input: "[1,1]", Expected: text("1")},
						{Input: "[1,100]", Expected: text("1")},
						{Input: "[10,10]", Expected: text("48620")},
						{Input: "[23,12]", Expected: text("193536720")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/permutation-sequence/",
					Number:     number(60),
					Title:      "Permutation Sequence",
					Difficulty: "hard",
					Topics:     []string{"Permutations", "Factorial"},
					Note:       "Задача сложнее других задач главы. n - число цифр, k - номер с 1. Время: O(n²): pop сдвигает за все шаги не больше (n − 1) + (n − 2) + ... + 0 = n(n − 1)/2 чисел. Память: O(n) для списка свободных цифр; ответ из n символов хранится отдельно. С номером с 0: k − 1 = q · (n − 1)! + r, q - номер блока, r - номер варианта в блоке.",
					Statement: `<p>У Array <code>[1, 2, 3, ..., n]</code> всего <code>n!</code> разных Permutations.</p><p>Запишем все Permutations в Lexicographic Order и пронумеруем их. Для <code>n = 3</code> получим:</p><ol><li><code>"123"</code></li><li><code>"132"</code></li><li><code>"213"</code></li><li><code>"231"</code></li><li><code>"312"</code></li><li><code>"321"</code></li></ol><p>Даны <code>n</code> и <code>k</code>. Верните вариант с номером <code>k</code> в виде String.</p><p>Метод класса <code>Solution</code>: <code>def getPermutation(self, n: int, k: int) -&gt; str</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 3, k = 3
<strong>Выход:</strong> "213"</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 4, k = 9
<strong>Выход:</strong> "2314"</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> n = 3, k = 1
<strong>Выход:</strong> "123"</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 9</code></li><li><code>1 ≤ k ≤ n!</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "getPermutation"}, Cases: []sets.TestCase{
						{Input: "[3,3]", Expected: text(`"213"`)},
						{Input: "[4,9]", Expected: text(`"2314"`)},
						{Input: "[3,1]", Expected: text(`"123"`)},
						{Input: "[1,1]", Expected: text(`"1"`)},
						{Input: "[3,6]", Expected: text(`"321"`)},
						{Input: "[9,362880]", Expected: text(`"987654321"`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/n-queens/",
					Number:     number(51),
					Title:      "N-Queens",
					Difficulty: "hard",
					Topics:     []string{"Backtracking", "Pruning"},
					Note:       "Задача сложнее других задач главы. n - размер доски, V - число вызовов с неполной доской, Q - число решений. Время: ожидаемое O(n · V + n² · Q): каждый из V вызовов проверяет n столбцов по трём set, каждое решение даёт n String по n символов. Память: O(n) дополнительной для трёх set, пути и Call Stack; ответ хранится отдельно. Для n = 4: V = 15, 60 проверок столбцов, Q = 2.",
					Statement: `<p>Задача <strong>N-Queens</strong>: нужно поставить <code>n</code> ферзей на шахматную доску <code>n x n</code> так, чтобы никакие два ферзя не били друг друга (ферзь бьёт по строке, по столбцу и по диагоналям).</p><p>Дано целое число <code>n</code>. Верните <em>все различные решения N-Queens</em>. Порядок в ответе <strong>любой</strong>.</p><p>Каждое решение это отдельная расстановка ферзей на доске. В ней <code>'Q'</code> означает ферзя, а <code>'.'</code> означает пустую клетку.</p><p>Метод класса <code>Solution</code>: <code>def solveNQueens(self, n: int) -&gt; list[list[str]]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 4
<strong>Выход:</strong> [[".Q..","...Q","Q...","..Q."],["..Q.","Q...","...Q",".Q.."]]
<strong>Пояснение:</strong> Для 4 ферзей есть два различных решения:
.Q..   ..Q.
...Q   Q...
Q...   ...Q
..Q.   .Q..</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 1
<strong>Выход:</strong> [["Q"]]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 9</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "solveNQueens", Order: "any"}, Cases: []sets.TestCase{
						{Input: "[4]", Expected: text(`[["..Q.","Q...","...Q",".Q.."],[".Q..","...Q","Q...","..Q."]]`)},
						{Input: "[1]", Expected: text(`[["Q"]]`)},
						{Input: "[2]", Expected: text("[]")},
						{Input: "[3]", Expected: text("[]")},
						{Input: "[5]", Expected: text(`[["....Q","..Q..","Q....","...Q.",".Q..."],["....Q",".Q...","...Q.","Q....","..Q.."],["...Q.",".Q...","....Q","..Q..","Q...."],["...Q.","Q....","..Q..","....Q",".Q..."],["..Q..","....Q",".Q...","...Q.","Q...."],["..Q..","Q....","...Q.",".Q...","....Q"],[".Q...","....Q","..Q..","Q....","...Q."],[".Q...","...Q.","Q....","..Q..","....Q"],["Q....","...Q.",".Q...","....Q","..Q.."],["Q....","..Q..","....Q",".Q...","...Q."]]`)},
						{Input: "[6]", Expected: text(`[["....Q.","..Q...","Q.....",".....Q","...Q..",".Q...."],["...Q..","Q.....","....Q.",".Q....",".....Q","..Q..."],["..Q...",".....Q",".Q....","....Q.","Q.....","...Q.."],[".Q....","...Q..",".....Q","Q.....","..Q...","....Q."]]`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:      "pc4-next-perm",
					Type:    "short",
					Prompt:  "Какой вариант идёт сразу после 1 3 5 4 2 в Lexicographic Order? Запишите цифры без пробелов.",
					Answer:  "14235",
					Explain: "Идём справа налево и ищем первое место i с a[i] < a[i + 1]: хвост 5 4 2 убывает, а 3 < 5, значит i = 1 (цифра 3). Справа налево ищем самое правое число хвоста больше 3: это 4. Меняем 3 и 4 местами, получаем 1 4 5 3 2. Разворачиваем невозрастающий хвост 5 3 2 в возрастающий 2 3 5 и получаем 14235.",
					CommonMistakes: map[string]string{
						"14532": "Вы нашли и обменяли 3 и 4, но забыли развернуть хвост 5 3 2 в возрастающий порядок 2 3 5.",
						"15234": "Вы заменили 3 на наибольшую цифру хвоста (5) вместо наименьшей из цифр хвоста, которые больше 3 (то есть 4).",
						"13524": "13524 меньше исходного 13542: вы изменили убывающий хвост 5 4 2, не увеличив цифру 3 перед ним.",
						"14325": "После обмена 3 и 4 хвост 5 3 2 нужно полностью развернуть по возрастанию (2 3 5), а не частично менять местами цифры.",
						"21345": "Не нужно менять первую цифру 1: достаточно изменить цифру 3 на позиции 1.",
					},
					WrongHint: "Найдите справа первый элемент меньше правого соседа, обменяйте его с наименьшим большим элементом хвоста и разверните хвост.",
				},
				{
					ID:       "pc4-dp-order",
					Type:     "code",
					Prompt:   "В Dynamic Programming для Unique Paths (сетка 3 × 3) внутренний цикл по столбцам j ошибочно пустили справа налево. Что напечатает программа?",
					Language: "python",
					Code: `def unique_paths_bug(m, n):
    row = [1] * n
    for _ in range(m - 1):
        for j in range(n - 1, 0, -1):
            row[j] += row[j - 1]
    return row[-1]

print(unique_paths_bug(3, 3))`,
					Options: []string{"6", "4", "3", "8"},
					Answer:  1,
					Explain: "В правильной реализации слева направо к моменту обновления row[j] значение row[j − 1] уже относится к текущей строке (пути слева). При обходе справа налево row[j − 1] ещё хранит значение прошлой строки, поэтому суммируются только клетки сверху и по диагонали. После 1-го шага внешнего цикла row становится [1, 2, 2], после 2-го [1, 3, 4], функция возвращает 4.",
					OptionExplains: []string{
						"6 это правильный ответ для сетки 3 × 3 при обходе j слева направо (1 → 2 → 3 и 1 → 3 → 6).",
						"",
						"3 получается только после одного прохода внешнего цикла на втором столбце (или для сетки 2 × 3 без диагональной ошибки).",
						"8 не получается: на втором шаге row[2] складывает старое значение 2 со старым row[1] = 2, а не с обновлённым 3.",
					},
				},
				{
					ID:      "pc4-grid-through",
					Type:    "short",
					Prompt:  "Сетка из 3 строк и 4 столбцов (строки от 0 до 2, столбцы от 0 до 3). Робот идёт из (0, 0) в (2, 3), только вправо и вниз. Сколько путей проходят через клетку (1, 1)?",
					Answer:  "6",
					Explain: "Разделим путь на две независимые части: до (1, 1) и после (1, 1). От (0, 0) до (1, 1) нужен 1 ход вниз и 1 вправо: C(2, 1) = 2 пути. От (1, 1) до (2, 3) нужен 1 ход вниз и 2 вправо: C(3, 1) = 3 пути. По Product Rule любое начало сочетается с любым концом: 2 · 3 = 6 путей.",
					CommonMistakes: map[string]string{
						"10": "10 равно C(5, 2) и считает все пути из (0, 0) в (2, 3), включая те, которые обходят клетку (1, 1).",
						"5":  "5 складывает 2 + 3 вместо умножения. Первую и вторую части пути проходят подряд, поэтому нужен Product Rule.",
						"4":  "4 равно 2 · 2 (будто сетка 3 × 3 до (2, 2)) или вычитает 10 − 6: это пути мимо (1, 1), а не через неё.",
						"12": "12 считает лишний ход, как в сетке с другим числом столбцов (4 хода после (1, 1) вместо 3).",
					},
					WrongHint: "Посчитайте отдельно пути от (0, 0) до (1, 1) и от (1, 1) до (2, 3), затем перемножьте их по Product Rule.",
				},
				{
					ID:      "pc4-kth-perm",
					Type:    "short",
					Prompt:  "Permutations цифр 1, 2, 3, 4 стоят в Lexicographic Order и пронумерованы с 1. Какой вариант имеет номер 12? Запишите цифры без пробелов.",
					Answer:  "2431",
					Explain: "Переходим к нумерации с 0: k − 1 = 11. Размер блока на первом шаге 3! = 6: 11 // 6 = 1, остаток 5. Из свободных цифр [1, 2, 3, 4] под индексом 1 берём 2. Остались [1, 3, 4], размер блока 2! = 2: 5 // 2 = 2, остаток 1. Под индексом 2 берём 4. Остались [1, 3], блок 1! = 1: 1 // 1 = 1, берём 3, и последней остаётся 1. Получаем 2431.",
					CommonMistakes: map[string]string{
						"3124": "3124 это 13-й вариант: так получается, если забыть вычесть 1 из k и делить 12 // 6 = 2 вместо 11 // 6 = 1.",
						"2134": "2134 это 7-й вариант (начало блока на цифру 2), а 12-й вариант это последний элемент того же блока.",
						"2413": "2413 это 11-й вариант (остаток 0 на шаге блока 1!), тогда как для 12-го варианта остаток равен 1 и третьей идёт цифра 3.",
						"1432": "1432 это 6-й вариант (конец первого блока), а не 12-й.",
					},
					WrongHint: "Вычтите 1 из k = 12, чтобы считать с 0, и делите на размеры блоков 3! = 6, 2! = 2, 1! = 1 с остатком.",
				},
				{
					ID:      "pc4-queens-sets",
					Type:    "choice",
					Prompt:  "Доска 4 на 4, строки и столбцы нумеруются с 0. Ферзи стоят в клетках (0, 1) и (1, 3). В какой столбец строки 2 можно поставить ферзя?",
					Options: []string{"Столбцы 0 и 2", "Только столбец 2", "Только столбец 0", "Ни в один столбец"},
					Answer:  2,
					Explain: "Заняты столбцы cols = {1, 3}, диагонали r − c из diag1 = {−1, −2} и диагонали r + c из diag2 = {1, 4}. Проверяем строку r = 2: столбцы 1 и 3 уже в cols; для (2, 2) сумма r + c = 4 уже в diag2 (его бьёт ферзь (1, 3)). Для (2, 0) значения c = 0, r − c = 2 и r + c = 2 свободны.",
					OptionExplains: []string{
						"Столбец 2 недоступен: для клетки (2, 2) сумма r + c = 4 совпадает с суммой ферзя (1, 3), они на одной диагонали.",
						"Наоборот: клетка (2, 2) лежит на одной диагонали r + c = 4 с ферзём (1, 3), а клетка (2, 0) никого не бьёт.",
						"",
						"Клетка (2, 0) свободна: столбец 0, разность 2 − 0 = 2 и сумма 2 + 0 = 2 не совпадают ни с одним из стоящих ферзей.",
					},
				},
				{
					ID:       "pc4-code-equal",
					Type:     "code",
					Prompt:   "Дополните условие цикла поиска j в Next Permutation: нужно пропустить справа налево элементы хвоста, которые не подходят для обмена с a[i]. В Array могут быть равные числа.",
					Language: "python",
					Code: `i = len(a) - 2
while i >= 0 and a[i] >= a[i + 1]:
    i -= 1
if i >= 0:
    j = len(a) - 1
    while ___:
        j -= 1
    a[i], a[j] = a[j], a[i]
a[i + 1:] = a[i + 1:][::-1]`,
					Options: []string{"a[j] < a[i]", "a[j] >= a[i]", "a[j] > a[i]", "a[j] <= a[i]"},
					Answer:  3,
					Explain: "Чтобы увеличить вариант в Lexicographic Order, на место i нужно поставить самое маленькое число хвоста, которое строго больше a[i]. Невозрастающий хвост убывает слева направо, поэтому идём с правого конца и пропускаем все числа, которые не больше a[i]: условие продолжения цикла while a[j] <= a[i].",
					OptionExplains: []string{
						"С условием a[j] < a[i] цикл остановится на элементе, равном a[i] (например, в [2, 4, 2] обменяет 2 с 2). После разворота хвоста выйдет [2, 2, 4], что меньше исходного [2, 4, 2].",
						"Условие a[j] >= a[i] перевёрнуто: цикл пропускает именно те большие элементы, которые и нужно найти, и упадёт с IndexError или обменяет на меньшее число.",
						"С условием a[j] > a[i] цикл пропускает большие элементы вместо меньших или равных и остановится на первом числе ≤ a[i].",
						"",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Next Permutation: алгоритм", URL: "https://ru.wikipedia.org/wiki/Алгоритм_Нарайаны", Source: "Википедия"},
				{Title: "Permutations и Factorial Number System", URL: "https://habr.com/ru/articles/319696/", Source: "Хабр"},
				{Title: "Pascal's Triangle", URL: "https://ru.wikipedia.org/wiki/Треугольник_Паскаля", Source: "Википедия"},
				{Title: "N-Queens: задача о восьми ферзях", URL: "https://ru.wikipedia.org/wiki/Задача_о_восьми_ферзях", Source: "Википедия"},
			},
			Figures: []sets.Figure{
				{
					ID:    "pc4-next-step",
					Title: "Next Permutation на [1, 2, 5, 4, 3]",
					Frames: []sets.FigureFrame{
						{Caption: "Поиск i справа налево: пары 4, 3 и 5, 4 не подходят, пара 2, 5 подходит, i = 1. Хвост [5, 4, 3] правее i не возрастает.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 2, 5, 4, 3}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}, Window: &[2]int{2, 4}},
						}},
						{Caption: "Поиск j справа налево: первое число больше a[i] = 2 это 3, j = 4. Хвост не возрастает, поэтому 3 - самое маленькое число хвоста больше 2.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 2, 5, 4, 3}, Marked: []int{1, 4}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}, {Name: "j", Cell: 4}}, Window: &[2]int{2, 4}},
						}},
						{Caption: "Обмен a[1] и a[4] даёт [1, 3, 5, 4, 2]. Хвост [5, 4, 2] всё ещё не возрастает.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 4, 2}, Marked: []int{1, 4}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}, {Name: "j", Cell: 4}}, Window: &[2]int{2, 4}},
						}},
						{Caption: "Разворот хвоста даёт [2, 4, 5]: самый маленький порядок этих чисел. Ответ [1, 3, 2, 4, 5].", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 2, 4, 5}, Marked: []int{2, 3, 4}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}, Window: &[2]int{2, 4}},
						}},
					},
				},
				{
					ID:    "pc4-rolling-row",
					Title: "Dynamic Programming: одна строка вместо всей сетки",
					Frames: []sets.FigureFrame{
						{Caption: "Сетка 3 × 3. Начальная строка row = [1, 1, 1]: по одному пути вдоль верхнего края. Храним 3 числа; сложений ещё нет.", Rows: []sets.FigureRow{
							{Label: "row", Cells: []any{1, 1, 1}},
							{Label: "Сложения", Cells: []any{0}},
						}},
						{Caption: "Вторая строка, j = 1: 1 сверху + 1 слева = 2. Обновлённый участок row[0…1] относится к текущей строке; row[2] ещё хранит прошлую. Выполнено 1 сложение, храним 3 числа.", Rows: []sets.FigureRow{
							{Label: "row", Cells: []any{1, 2, 1}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}, Window: &[2]int{0, 1}},
							{Label: "Сложения", Cells: []any{1}},
						}},
						{Caption: "Вторая строка, j = 2: 1 сверху + 2 слева = 3. Вся row относится ко второй строке. Выполнено 2 сложения, храним 3 числа.", Rows: []sets.FigureRow{
							{Label: "row", Cells: []any{1, 2, 3}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}, Window: &[2]int{0, 2}},
							{Label: "Сложения", Cells: []any{2}},
						}},
						{Caption: "Третья строка, j = 1: 2 сверху + 1 слева = 3. Последняя ячейка пока хранит 3 из второй строки. Выполнено 3 сложения, храним 3 числа.", Rows: []sets.FigureRow{
							{Label: "row", Cells: []any{1, 3, 3}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}, Window: &[2]int{0, 1}},
							{Label: "Сложения", Cells: []any{3}},
						}},
						{Caption: "Третья строка, j = 2: 3 сверху + 3 слева = 6. Ответ 6. Всего 4 сложения и 3 ячейки дополнительной памяти. Полная таблица потребовала бы 9 ячеек при тех же 4 сложениях.", Rows: []sets.FigureRow{
							{Label: "row", Cells: []any{1, 3, 6}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}, Window: &[2]int{0, 2}},
							{Label: "Сложения", Cells: []any{4}},
						}},
					},
				},
				{
					ID:    "pc4-diagonals",
					Title: "N-Queens: номера диагоналей r − c и r + c",
					Frames: []sets.FigureFrame{
						{Caption: "Доска 4 × 4, столбцы c = 0, 1, 2, 3 идут слева направо. В клетке (r, c) записано r − c. Шаг вниз и вправо прибавляет 1 к r и к c, поэтому r − c не меняется: клетки (0, 1), (1, 2), (2, 3) имеют r − c = −1.", Rows: []sets.FigureRow{
							{Label: "r = 0", Cells: []any{0, -1, -2, -3}, Marked: []int{1}},
							{Label: "r = 1", Cells: []any{1, 0, -1, -2}, Marked: []int{2}},
							{Label: "r = 2", Cells: []any{2, 1, 0, -1}, Marked: []int{3}},
							{Label: "r = 3", Cells: []any{3, 2, 1, 0}},
						}},
						{Caption: "В клетке (r, c) записано r + c. Шаг вниз и влево прибавляет 1 к r и вычитает 1 из c, поэтому r + c не меняется: клетки (0, 3), (1, 2), (2, 1), (3, 0) имеют r + c = 3.", Rows: []sets.FigureRow{
							{Label: "r = 0", Cells: []any{0, 1, 2, 3}, Marked: []int{3}},
							{Label: "r = 1", Cells: []any{1, 2, 3, 4}, Marked: []int{2}},
							{Label: "r = 2", Cells: []any{2, 3, 4, 5}, Marked: []int{1}},
							{Label: "r = 3", Cells: []any{3, 4, 5, 6}, Marked: []int{0}},
						}},
					},
				},
			},
		},
	},
}
