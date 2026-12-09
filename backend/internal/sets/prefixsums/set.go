// Package prefixsums is the learning set "Prefix Sum и Difference Array".
package prefixsums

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
	Slug:    "prefix-sums",
	Title:   "Prefix Sum и Difference Array",
	Group:   "Указатели, префиксы и поиск",
	Summary: "Prefix Sum заранее складывает начало Array, и сумма любого отрезка стоит одно вычитание. Вы отвечаете на запросы сумм, ищете Subarray с нужной суммой через Hash Table, прибавляете число сразу ко всему отрезку через Difference Array и переносите эти приёмы на Matrix. Каждую формулу вы сначала проверяете на маленьких числах, потом выводите в общем виде.",
	Topics:  []string{"Prefix Sum", "Array", "Hash Table", "Matrix"},
	Chapters: []sets.Chapter{
		{
			Title:         "Prefix Sum на Array",
			Summary:       "Prefix Sum хранит суммы начала Array, поэтому сумма отрезка стоит одно вычитание. Вы выводите формулу суммы отрезка из разбиения префикса, отвечаете на запросы с номерами с 0 и с 1, ищете опорный индекс по суммам слева и справа и заменяете суммы произведениями.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "two-pointers", Chapter: 4}},
			Lesson:        lesson1,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/find-pivot-index/",
					Number:     number(724),
					Title:      "Find Pivot Index",
					Difficulty: "easy",
					Topics:     []string{"Array", "Prefix Sum"},
					Note:       "Linear Scan с total и left: сумма справа равна total − left − nums[i], потому что total = left + nums[i] + right. n - длина nums. Время: O(n), один sum и один проход. Память: O(1) дополнительно, ответ O(1). Для [1, 7, 3, 6, 5, 6]: total = 28, на i = 3 слева 11 и справа 11. Срезы sum(nums[:i]) и sum(nums[i + 1:]) для всех i вместе читают до n(n − 1) чисел, O(n²) в худшем случае.",
					Statement: `<p>Дан Array целых чисел <code>nums</code>. Найдите <strong>опорный индекс</strong> этого Array.</p><p><strong>Опорный индекс</strong> это индекс, для которого сумма всех чисел <strong>строго</strong> слева от него равна сумме всех чисел <strong>строго</strong> справа от него.</p><p>Если индекс стоит на левом краю Array, сумма слева равна <code>0</code>, потому что слева нет элементов. Это верно и для правого края Array.</p><p>Верните <em><strong>самый левый опорный индекс</strong></em>. Если такого индекса нет, верните <code>-1</code>.</p><p>Метод класса <code>Solution</code>: <code>def pivotIndex(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,7,3,6,5,6]
<strong>Выход:</strong> 3
<strong>Пояснение:</strong>
Опорный индекс 3.
Сумма слева = nums[0] + nums[1] + nums[2] = 1 + 7 + 3 = 11
Сумма справа = nums[4] + nums[5] = 5 + 6 = 11</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> -1
<strong>Пояснение:</strong>
Ни один индекс не выполняет условие задачи.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [2,1,-1]
<strong>Выход:</strong> 0
<strong>Пояснение:</strong>
Опорный индекс 0.
Сумма слева = 0 (слева от индекса 0 нет элементов)
Сумма справа = nums[1] + nums[2] = 1 + (−1) = 0</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>4</sup></code></li><li><code>-1000 ≤ nums[i] ≤ 1000</code></li></ul><p><strong>Примечание:</strong> эта задача совпадает с LeetCode 1991.</p>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "pivotIndex"}, Cases: []sets.TestCase{
						{Input: "[[1,7,3,6,5,6]]", Expected: text("3")},
						{Input: "[[1,2,3]]", Expected: text("-1")},
						{Input: "[[2,1,-1]]", Expected: text("0")},
						{Input: "[[5]]", Expected: text("0")},
						{Input: "[[0,0,0]]", Expected: text("0")},
						{Input: "[[1,-1,3]]", Expected: text("2")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1807/D",
					Title:      "Odd Queries",
					Difficulty: "easy",
					Topics:     []string{"Array", "Prefix Sum", "Math"},
					Note:       "Codeforces, рейтинг 900. Prefix Sum с номерами с 1: сумма a[l..r] = p[r] − p[l − 1]. Новая сумма: total − (p[r] − p[l − 1]) + k · (r − l + 1): на отрезке r − l + 1 чисел, каждое равно k. n и q - размеры одного набора. Время: O(n + q) на набор, по всем наборам O(Σn + Σq). Память: O(n) для p, ответ q строк. Повторный подсчёт суммы отрезка для каждого запроса стоит O(n · q) в худшем случае.",
					Statement: `<p>Дан Array <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code>. Ответьте на <code>q</code> запросов такого вида:</p><ul><li>если заменить все элементы отрезка <code>a<sub>l</sub>, a<sub>l+1</sub>, ..., a<sub>r</sub></code> на <code>k</code>, будет ли сумма всего Array нечётной?</li></ul><h3>Входные данные</h3><p>Во входе несколько наборов входных данных. В первой строке записано число наборов <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>). Дальше идут описания наборов.</p><p>В первой строке каждого набора записаны <code>2</code> целых числа <code>n</code> и <code>q</code> (<code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>; <code>1 ≤ q ≤ 2 · 10<sup>5</sup></code>): длина Array и число запросов.</p><p>Во второй строке набора записаны <code>n</code> целых чисел <code>a<sub>i</sub></code> (<code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code>): Array <code>a</code>.</p><p>В следующих <code>q</code> строках набора записано по <code>3</code> целых числа <code>l, r, k</code> (<code>1 ≤ l ≤ r ≤ n</code>; <code>1 ≤ k ≤ 10<sup>9</sup></code>): запросы.</p><p>Гарантируется, что сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code> и сумма <code>q</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого запроса выведите <code>YES</code>, если сумма всего Array станет нечётной, и <code>NO</code> в другом случае.</p><p>Ответ можно выводить в любом регистре. Например, строки <code>yEs</code>, <code>yes</code>, <code>Yes</code> и <code>YES</code> считаются положительным ответом.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>2
5 5
2 2 1 3 2
2 3 3
2 3 4
1 5 5
1 4 9
2 4 3
10 5
1 1 1 1 1 1 1 1 1 1
3 8 13
2 5 10
3 8 10
1 10 2
1 9 100</pre><p><strong>Выходные данные:</strong></p><pre>YES
YES
YES
NO
YES
NO
NO
NO
NO
YES</pre><h3>Примечание</h3><p>Первый набор:</p><ul><li>Если элементы отрезка <code>(2, 3)</code> заменить на <code>3</code>, Array станет <code>{2, 3, 3, 3, 2}</code>. Сумма <code>2 + 3 + 3 + 3 + 2 = 13</code> нечётная, поэтому ответ <code>YES</code>.</li><li>Если элементы отрезка <code>(2, 3)</code> заменить на <code>4</code>, Array станет <code>{2, 4, 4, 3, 2}</code>. Сумма <code>2 + 4 + 4 + 3 + 2 = 15</code> нечётная, поэтому ответ <code>YES</code>.</li><li>Если элементы отрезка <code>(1, 5)</code> заменить на <code>5</code>, Array станет <code>{5, 5, 5, 5, 5}</code>. Сумма <code>5 + 5 + 5 + 5 + 5 = 25</code> нечётная, поэтому ответ <code>YES</code>.</li><li>Если элементы отрезка <code>(1, 4)</code> заменить на <code>9</code>, Array станет <code>{9, 9, 9, 9, 2}</code>. Сумма <code>9 + 9 + 9 + 9 + 2 = 38</code> чётная, поэтому ответ <code>NO</code>.</li><li>Если элементы отрезка <code>(2, 4)</code> заменить на <code>3</code>, Array станет <code>{2, 3, 3, 3, 2}</code>. Сумма <code>2 + 3 + 3 + 3 + 2 = 13</code> нечётная, поэтому ответ <code>YES</code>.</li></ul><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>, <code>1 ≤ q ≤ 2 · 10<sup>5</sup></code></li><li><code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code></li><li><code>1 ≤ l ≤ r ≤ n</code>, <code>1 ≤ k ≤ 10<sup>9</sup></code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>, сумма <code>q</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio", IgnoreCase: true}, Cases: []sets.TestCase{
						{Input: `2
5 5
2 2 1 3 2
2 3 3
2 3 4
1 5 5
1 4 9
2 4 3
10 5
1 1 1 1 1 1 1 1 1 1
3 8 13
2 5 10
3 8 10
1 10 2
1 9 100
`, Expected: text(`YES
YES
YES
NO
YES
NO
NO
NO
NO
YES
`)},
						{Input: `1
1 2
1
1 1 2
1 1 1
`, Expected: text(`NO
YES
`)},
						{Input: `1
3 2
1000000000 1000000000 1000000000
1 3 999999999
2 2 1000000000
`, Expected: text(`YES
NO
`)},
						{Input: `2
2 1
1 2
1 1 1
2 2
1 1
1 1 1
1 2 1
`, Expected: text(`YES
NO
NO
`)},
						{Input: `1
4 2
1 1 1 1
2 3 2
1 1 2
`, Expected: text(`NO
YES
`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/product-of-array-except-self/",
					Number:     number(238),
					Title:      "Product of Array Except Self",
					Difficulty: "medium",
					Topics:     []string{"Array", "Prefix Sum"},
					Note:       "Prefix Product слева и справа в одном списке ans. left = 1 и right = 1: произведение без чисел равно 1. n - длина nums. Время: O(n), два прохода. Память: O(1) дополнительно, left и right; ответ O(n). Для [1, 2, 3, 4]: после первого прохода ans = [1, 1, 2, 6], после второго [24, 12, 8, 6]. Отдельные списки префиксов и суффиксов дают O(n) дополнительной памяти. Делить на nums[i] нельзя, если nums[i] = 0.",
					Statement: `<p>Дан Array целых чисел <code>nums</code>. Верните <em>Array</em> <code>answer</code>, <em>в котором</em> <code>answer[i]</code> <em>равно произведению всех элементов</em> <code>nums</code> <em>кроме</em> <code>nums[i]</code>.</p><p>Произведение любого префикса или суффикса <code>nums</code> <strong>гарантированно</strong> помещается в <strong>32-битное</strong> целое число.</p><p>Напишите алгоритм, который работает за <code>O(n)</code> и не использует деление.</p><p>Метод класса <code>Solution</code>: <code>def productExceptSelf(self, nums: list[int]) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,3,4]
<strong>Выход:</strong> [24,12,8,6]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [-1,1,0,-3,3]
<strong>Выход:</strong> [0,0,9,0,0]</pre><h3>Ограничения</h3><ul><li><code>2 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>-30 ≤ nums[i] ≤ 30</code></li><li>Вход составлен так, что <code>answer[i]</code> <strong>гарантированно</strong> помещается в <strong>32-битное</strong> целое число.</li></ul><p><strong>Дополнительный вопрос:</strong> можете ли вы решить задачу с <code>O(1)</code> дополнительной памяти? (Array ответа <strong>не считается</strong> дополнительной памятью в этой оценке.)</p>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "productExceptSelf"}, Cases: []sets.TestCase{
						{Input: "[[1,2,3,4]]", Expected: text("[24,12,8,6]")},
						{Input: "[[-1,1,0,-3,3]]", Expected: text("[0,0,9,0,0]")},
						{Input: "[[0,0]]", Expected: text("[0,0]")},
						{Input: "[[2,3]]", Expected: text("[3,2]")},
						{Input: "[[0,4,5]]", Expected: text("[20,0,0]")},
						{Input: "[[-2,-3,30,-1]]", Expected: text("[90,60,-6,180]")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/433/B",
					Title:      "Kuriyama Mirai's Stones",
					Difficulty: "medium",
					Topics:     []string{"Array", "Prefix Sum", "Sorting"},
					Note:       "Codeforces, рейтинг 1200. Две Prefix Sum: по v и по sorted(v). n - число камней, m - число вопросов. Время: O(n log n + m), Sorting один раз и одно вычитание на вопрос. Память: O(n) для упорядоченной копии и двух списков префиксов; ответ m чисел. Пересчёт суммы для каждого вопроса стоит O(n · m).",
					Statement: `<p>Курияма Мирай победила много монстров и получила много камней, а именно <code>n</code>. Она нумерует камни от <code>1</code> до <code>n</code>. Стоимость <code>i</code>-го камня равна <code>v<sub>i</sub></code>. Курияма Мирай хочет кое-что узнать об этих камнях, поэтому она задаст вам вопросы двух видов:</p><ol><li>Она назовёт два числа <code>l</code> и <code>r</code> (<code>1 ≤ l ≤ r ≤ n</code>), и вы должны назвать ей сумму <code>v<sub>l</sub> + v<sub>l+1</sub> + ... + v<sub>r</sub></code>.</li><li>Пусть <code>u<sub>i</sub></code> это стоимость <code>i</code>-го по дешевизне камня (стоимость, которая окажется на <code>i</code>-м месте, если расставить все стоимости камней в неубывающем порядке). Теперь она назовёт два числа <code>l</code> и <code>r</code> (<code>1 ≤ l ≤ r ≤ n</code>), и вы должны назвать ей сумму <code>u<sub>l</sub> + u<sub>l+1</sub> + ... + u<sub>r</sub></code>.</li></ol><p>На каждый вопрос нужно дать верный ответ, иначе Курияма Мирай скажет «fuyukai desu» и расстроится.</p><h3>Входные данные</h3><p>В первой строке записано целое число <code>n</code> (<code>1 ≤ n ≤ 10<sup>5</sup></code>). Во второй строке записаны <code>n</code> целых чисел <code>v<sub>1</sub>, v<sub>2</sub>, ..., v<sub>n</sub></code> (<code>1 ≤ v<sub>i</sub> ≤ 10<sup>9</sup></code>): стоимости камней.</p><p>В третьей строке записано целое число <code>m</code> (<code>1 ≤ m ≤ 10<sup>5</sup></code>): число вопросов Курияма Мирай. Дальше идут <code>m</code> строк, в каждой три целых числа <code>type</code>, <code>l</code> и <code>r</code> (<code>1 ≤ l ≤ r ≤ n</code>; <code>1 ≤ type ≤ 2</code>): описание вопроса. Если <code>type</code> равен 1, выведите ответ на вопрос первого вида, иначе ответ на вопрос второго вида.</p><h3>Выходные данные</h3><p>Выведите <code>m</code> строк. В каждой строке должно быть одно целое число: ответ на вопрос Курияма Мирай. Выводите ответы в порядке вопросов во входе.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>6
6 4 2 7 2 7
3
2 3 6
1 3 4
1 1 6</pre><p><strong>Выходные данные:</strong></p><pre>24
9
28</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>4
5 5 2 3
10
1 2 4
2 1 4
1 1 1
2 1 4
2 1 2
1 1 1
1 3 3
1 1 3
1 4 4
1 2 2</pre><p><strong>Выходные данные:</strong></p><pre>10
15
5
15
5
5
2
12
3
5</pre><h3>Примечание</h3><p>Обратите внимание: ответы на вопросы могут выйти за пределы 32-битного целого типа.</p><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 10<sup>5</sup></code></li><li><code>1 ≤ v<sub>i</sub> ≤ 10<sup>9</sup></code></li><li><code>1 ≤ m ≤ 10<sup>5</sup></code></li><li><code>1 ≤ l ≤ r ≤ n</code>, <code>1 ≤ type ≤ 2</code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `6
6 4 2 7 2 7
3
2 3 6
1 3 4
1 1 6
`, Expected: text(`24
9
28
`)},
						{Input: `4
5 5 2 3
10
1 2 4
2 1 4
1 1 1
2 1 4
2 1 2
1 1 1
1 3 3
1 1 3
1 4 4
1 2 2
`, Expected: text(`10
15
5
15
5
5
2
12
3
5
`)},
						{Input: `1
7
2
1 1 1
2 1 1
`, Expected: text(`7
7
`)},
						{Input: `3
1000000000 1 1000000000
4
1 1 3
2 1 2
2 3 3
1 2 2
`, Expected: text(`2000000001
1000000001
1000000000
1
`)},
						{Input: `3
3 1 2
4
2 1 1
1 1 1
1 1 2
2 2 3
`, Expected: text(`1
3
4
5
`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:      "ps1-formula",
					Type:    "short",
					Prompt:  "В 0-индексации список Prefix Sum для Array a равен p = [0, 4, 1, 7, 5, 13, 18], где p[0] = 0 и p[i] = a[0] + ... + a[i − 1]. Чему равна сумма отрезка a[2] + a[3] + a[4]?",
					Answer:  "12",
					Explain: "1. При 0-индексации сумма отрезка a[l..r] (оба конца входят) равна p[r + 1] − p[l]. 2. Здесь l = 2 и r = 4, поэтому нужны p[4 + 1] = p[5] = 13 и p[2] = 1. 3. Вычислим: p[5] − p[2] = 13 − 1 = 12. Проверка по элементам: a = [4, −3, 6, −2, 8, 5], и 6 + (−2) + 8 = 12.",
					CommonMistakes: map[string]string{
						"4":  "4 это p[4] − p[2] = 5 − 1: правая граница взята как p[r] вместо p[r + 1], поэтому потерян элемент a[4] = 8.",
						"6":  "6 это p[5] − p[3] = 13 − 7: левая граница сдвинута на p[l + 1] вместо p[l], поэтому потерян элемент a[2] = 6.",
						"1":  "1 это p[4] − p[1] = 5 − 4: применена формула 1-индексации p[r] − p[l − 1] к 0-индексации, из-за чего отрезок сдвинулся влево на a[1..3].",
						"9":  "9 это p[5] − p[1] = 13 − 4: в сумму лишним попал элемент a[1] = −3, потому что вычли p[l − 1] вместо p[l].",
						"13": "13 это вся сумма p[5] = a[0] + ... + a[4] без вычитания начала p[2] = 1.",
					},
					WrongHint: "Для 0-индексации с p[0] = 0 отрезок a[l..r] равен разности p[r + 1] − p[l]. Подставьте l = 2 и r = 4.",
				},
				{
					ID:       "ps1-zero",
					Type:     "code",
					Prompt:   "Ученик построил Prefix Sum без начального нуля (p[i] = a[0] + ... + a[i]) и написал range_sum через p[r] - p[l - 1]. Что напечатает этот код?",
					Language: "python",
					Code: `a = [5, 2, 3, 10]
p = [a[0]]
for x in a[1:]:
    p.append(p[-1] + x)

def range_sum(l, r):
    return p[r] - p[l - 1]

print(range_sum(0, 2))`,
					Options: []string{"10", "-10", "5", "IndexError"},
					Answer:  1,
					Explain: "1. Список p строится без ведущего нуля: p = [5, 7, 10, 20]. 2. При вызове range_sum(0, 2) вычисляется выражение p[2] − p[0 − 1] = p[2] − p[−1]. 3. В Python индекс −1 обращается к последнему элементу p[3] = 20, а не к 0. 4. Получаем 10 − 20 = −10 вместо истинной суммы 5 + 2 + 3 = 10.",
					OptionExplains: []string{
						"10 это настоящая сумма a[0] + a[1] + a[2], но без p[0] = 0 (или отдельной ветки if l == 0) вызов p[l − 1] при l = 0 берёт p[−1], а не 0.",
						"",
						"5 это p[2] − p[0] = 10 − 5: так вышло бы, если бы p[−1] считался как p[0], но в Python индекс −1 берёт последний элемент p.",
						"Python не выдаёт IndexError при отрицательном индексе −1: он молча берёт последний элемент списка p, поэтому ошибка скрывается за неверным числом.",
					},
				},
				{
					ID:     "ps1-rebuild",
					Type:   "choice",
					Prompt: "Дан Array a длины n = 10⁵. Нужно выполнить q = 10⁵ операций: половина меняет одно число a[i] = v, половина спрашивает сумму a[l..r]. Почему обычный Prefix Sum здесь не уложится по времени?",
					Options: []string{
						"Каждое изменение a[i] меняет до n элементов p, поэтому пересчёт стоит O(n), а q операций дают до O(n · q)",
						"После изменения элемента a[i] запрос суммы по префиксам сам начинает работать за O(n) вместо O(1)",
						"Список Prefix Sum длины n + 1 при частых обновлениях не помещается в 256 МБ памяти",
						"Python запрещает перезаписывать элементы в списке p после его построения",
					},
					Answer:  0,
					Explain: "1. Элемент a[i] входит во все суммы p[j] при j > i. 2. Поэтому после изменения одного числа a[i] приходится заново пересчитывать до n значений p за O(n). 3. При 50 000 обновлений и 50 000 запросов суммарная работа доходит до O(n · q) ≈ 5 · 10⁹ действий, что намного больше лимита в пару секунд. 4. Сам запрос суммы по готовому p остаётся O(1), но частые обновления ломают скорость.",
					OptionExplains: []string{
						"",
						"Если p пересчитан заново, запрос p[r + 1] − p[l] всё так же делает одно вычитание за O(1). Дорогим становится само обновление Array p.",
						"Память Prefix Sum равна O(n): при n = 10⁵ это 10⁵ + 1 чисел, менее 1 МБ, и пересчёт на месте новую память не копит.",
						"Список list в Python изменяемый: проблема не в языке, а в том, что менять придётся до n элементов p на каждое обновление a[i].",
					},
				},
				{
					ID:     "ps1-overflow",
					Type:   "choice",
					Prompt: "В задаче с ограничениями n ≤ 10⁵ и 1 ≤ a[i] ≤ 10⁹ (как в Codeforces 433B) нужно отвечать на запросы суммы отрезков на языках со строгими размерами целых типов. Какой тип нужен для Prefix Sum и почему?",
					Options: []string{
						"Хватит 32-битного целого типа, если ответ одного запроса меньше 2 · 10⁹",
						"Хватит 32-битного целого типа, потому что n ≤ 10⁵ помещается в 32 бита",
						"Нужен 64-битный целый тип: сумма всех элементов доходит до 10¹⁴, что вызывает переполнение 32-битного типа",
						"Нужен тип float, чтобы хранить большие целые суммы без потери точности",
					},
					Answer:  2,
					Explain: "1. Наибольшая сумма префикса достигается, когда все n = 10⁵ чисел равны 10⁹: получаем 10⁵ · 10⁹ = 10¹⁴. 2. Наибольшее 32-битное знаковое целое число равно 2 147 483 647 ≈ 2,15 · 10⁹. 3. Так как 10¹⁴ сильно больше 2,15 · 10⁹, 32-битная сумма переполнится и испортит значение. 4. 64-битный целый тип вмещает до 9,22 · 10¹⁸ (а в Python целые числа не переполняются автоматически).",
					OptionExplains: []string{
						"Даже для одного длинного запроса сумма легко достигает 10¹⁴; кроме того, весь список Prefix Sum хранит префиксы до p[n], и при переполнении p[r + 1] или p[l] испортится даже короткий запрос.",
						"Размер n ≤ 10⁵ задаёт длину списка, но в ячейках Prefix Sum хранятся суммы до 10⁵ · 10⁹ = 10¹⁴, а не индексы.",
						"",
						"Тип float хранит целые числа точно только до 2⁵³ ≈ 9 · 10¹⁵, а при больших значениях округляет младшие разряды; для точных сумм нужен 64-битный целый тип.",
					},
				},
				{
					ID:       "ps1-odd",
					Type:     "code",
					Prompt:   "Codeforces 1807D (номера с 1): a = [4, 1, 2, 5, 3], total = 15, p = [0, 4, 5, 7, 12, 15]. Запрос l = 2, r = 4, k = 5 заменяет a[2..4] на 5 и проверяет нечётность суммы. Что напечатает этот код с ошибкой?",
					Language: "python",
					Code: `s = total - (p[r] - p[l - 1]) + k * (r - l)
print("YES" if s % 2 == 1 else "NO")`,
					Options: []string{
						"NO, потому что новая сумма равна 22",
						"NO, потому что k * (r - l) чётное",
						"YES, потому что старая сумма total = 15 нечётная",
						"YES, потому что формула взяла r - l = 2 числа вместо 3 и получила 17",
					},
					Answer:  3,
					Explain: "1. На отрезке с 2-го по 4-й элемент стоят a[2], a[3] и a[4]: это 4 − 2 + 1 = 3 числа, их старая сумма p[4] − p[1] = 12 − 4 = 8. 2. Верная новая сумма равна 15 − 8 + 5 · 3 = 22 (чётная, верный ответ NO). 3. Код умножает k = 5 на r − l = 4 − 2 = 2 вместо r − l + 1 = 3. 4. Получаем s = 15 − 8 + 5 · 2 = 17, это нечётное число, поэтому код ошибочно печатает YES.",
					OptionExplains: []string{
						"22 это верная новая сумма при замене всех трёх чисел отрезка [2, 4] на 5. Но код умножает k на r − l = 2, а не на 3, поэтому получает 17.",
						"Здесь k = 5 и r − l = 2, их произведение 10 действительно чётное, но 15 − 8 = 7 нечётное, и 7 + 10 = 17 даёт остаток 1.",
						"Сама исходная сумма total = 15 не определяет ответ после замены: если бы на отрезке стояли 3 числа по 5, сумма стала бы 22 и ответ был бы NO.",
						"",
					},
				},
				{
					ID:      "ps1-pivot",
					Type:    "short",
					Prompt:  "LeetCode 724. Опорный индекс i это самый левый индекс, где сумма строго слева от i равна сумме строго справа от i. Для nums = [2, 3, −1, 8, 4] какой индекс вернёт решение?",
					Answer:  "3",
					Explain: "1. Сумма всех чисел total = 2 + 3 + (−1) + 8 + 4 = 16, перед i = 0 сумма слева left = 0. 2. Для каждого i сумма справа равна total − left − nums[i]. 3. i = 0: слева 0, справа 16 − 0 − 2 = 14. i = 1: слева 2, справа 16 − 2 − 3 = 11. i = 2: слева 5, справа 16 − 5 − (−1) = 12. 4. i = 3: слева 4, справа 16 − 4 − 8 = 4. Суммы равны, ответ 3.",
					CommonMistakes: map[string]string{
						"-1": "−1 получается, если сравнивать left с total − left и забыть вычесть сам элемент nums[i]: на i = 3 слева 4, а total − left = 12.",
						"4":  "4 это значение суммы слева (и справа) на опорном индексе, а задача просит вернуть сам индекс i = 3.",
						"2":  "При i = 2 сумма строго слева равна 2 + 3 = 5, а строго справа 8 + 4 = 12: индекс 2 не даёт равенства.",
						"0":  "При i = 0 слева 0, но справа 3 + (−1) + 8 + 4 = 14 ≠ 0.",
					},
					WrongHint: "Выпишите для каждого индекса i пару (left, total − left − nums[i]). Не забудьте исключить само число nums[i] из суммы справа и вернуть индекс, а не сумму.",
				},
				{
					ID:       "ps1-product",
					Type:     "code",
					Prompt:   "LeetCode 238 (Prefix Product без деления). Во втором проходе ученик перепутал порядок двух строк внутри цикла. Что напечатает этот код для nums = [2, 3, 4, 5]?",
					Language: "python",
					Code: `nums = [2, 3, 4, 5]
n = len(nums)
ans = [1] * n
left = 1
for i in range(n):
    ans[i] = left
    left *= nums[i]
right = 1
for i in range(n - 1, -1, -1):
    right *= nums[i]
    ans[i] *= right
print(ans)`,
					Options: []string{"[60, 40, 30, 24]", "[120, 120, 120, 120]", "[24, 20, 15, 12]", "[1, 2, 6, 24]"},
					Answer:  1,
					Explain: "1. Первый проход записывает в ans произведения элементов строго слева: ans = [1, 2, 6, 24]. 2. Во втором проходе строка right *= nums[i] стоит раньше ans[i] *= right, поэтому к моменту умножения right уже включает само nums[i]. 3. На шаге i = 3: right = 5, ans[3] = 24 · 5 = 120. На i = 2: right = 20, ans[2] = 6 · 20 = 120. На i = 1: 2 · 60 = 120. На i = 0: 1 · 120 = 120. 4. На каждом месте оказалось произведение всех чисел [120, 120, 120, 120], потому что само nums[i] не исключили.",
					OptionExplains: []string{
						"[60, 40, 30, 24] это верный ответ задачи, но он получается только когда ans[i] *= right идёт до right *= nums[i].",
						"",
						"Умножение right на nums[i] раньше времени не сдвигает ответ, а умножает произведение всех остальных чисел на само nums[i], превращая каждый элемент в общее произведение 120.",
						"[1, 2, 6, 24] это промежуточный список ans после первого прохода, но второй проход всё же меняет каждый его элемент.",
					},
				},
				{
					ID:       "ps1-sorted",
					Type:     "code",
					Prompt:   "Codeforces 433B: нужно отвечать на вопросы суммы по исходному списку v (1-индексация) и по упорядоченному u. Вместо sorted(v) ученик написал u = v и u.sort(). Что напечатает запрос суммы первых двух исходных камней pv[2] - pv[0]?",
					Language: "python",
					Code: `v = [8, 5, 1, 4]
u = v
u.sort()
pv = [0]
for x in v:
    pv.append(pv[-1] + x)
print(pv[2] - pv[0])`,
					Options: []string{"13", "6", "5", "9"},
					Answer:  2,
					Explain: "1. Строка u = v не копирует список: u и v указывают на один и тот же список в памяти. 2. Вызов u.sort() упорядочивает этот общий список на месте, поэтому v становится [1, 4, 5, 8]. 3. По изменённому v строится pv = [0, 1, 5, 10, 18]. 4. Тогда pv[2] − pv[0] = 5 − 0 = 5 вместо исходных 8 + 5 = 13. Чтобы не портить v, нужно u = sorted(v).",
					OptionExplains: []string{
						"13 = 8 + 5 было бы верно, если бы u = sorted(v) создало новый список и не изменило v. Но u = v создаёт ссылку на тот же список, и u.sort() меняет v.",
						"6 = 5 + 1 это сумма элементов исходного v с индексами 1 и 2 при 0-индексации. Здесь v уже отсортирован, и pv[2] − pv[0] берёт первые два элемента [1, 4].",
						"",
						"9 = 4 + 5 это сумма элементов отсортированного списка с индексами 1 и 2, а pv[2] − pv[0] складывает первые два элемента (индексы 0 и 1).",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Prefix Sum: сумма на отрезке", URL: "https://ru.algorithmica.org/cs/range-queries/prefix-sum/", Source: "Алгоритмика"},
				{Title: "Prefix Sum и запросы суммы", URL: "https://brestprog.by/topics/prefixsums/", Source: "brestprog"},
				{Title: "Prefix Sum и суффиксные суммы на Python", URL: "https://notes.algoprog.ru/shortideas/03_x_prefix_sums.html", Source: "Заметки П. Калинина (algoprog)"},
				{Title: "itertools.accumulate", URL: "https://docs.python.org/3/library/itertools.html#itertools.accumulate", Source: "Python docs (англ.)"},
				{Title: "Prefix Sum: Static Range Sum", URL: "https://usaco.guide/silver/prefix-sums", Source: "USACO Guide (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "ps1-build",
					Title: "Prefix Sum: a = [3, 1, 4, 1, 5, 9, 2, 6]",
					Frames: []sets.FigureFrame{
						{Caption: "p[0] = 0: сумма пустого начала. Сложений пока 0. В p будет n + 1 = 9 чисел.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 4, 1, 5, 9, 2, 6}},
							{Label: "p", Cells: []any{0, "", "", "", "", "", "", "", ""}, Marked: []int{0}},
						}},
						{Caption: "p[1] = p[0] + a[0] = 0 + 3 = 3. Сложений 1.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{0}},
							{Label: "p", Cells: []any{0, 3, "", "", "", "", "", "", ""}, Marked: []int{1}},
						}},
						{Caption: "p[2] = p[1] + a[1] = 3 + 1 = 4. Сложений 2.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{1}},
							{Label: "p", Cells: []any{0, 3, 4, "", "", "", "", "", ""}, Marked: []int{2}},
						}},
						{Caption: "p[3] = p[2] + a[2] = 4 + 4 = 8. Сложений 3.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{2}},
							{Label: "p", Cells: []any{0, 3, 4, 8, "", "", "", "", ""}, Marked: []int{3}},
						}},
						{Caption: "p[4] = p[3] + a[3] = 8 + 1 = 9. Сложений 4.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{3}},
							{Label: "p", Cells: []any{0, 3, 4, 8, 9, "", "", "", ""}, Marked: []int{4}},
						}},
						{Caption: "p[5] = p[4] + a[4] = 9 + 5 = 14. Сложений 5.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{4}},
							{Label: "p", Cells: []any{0, 3, 4, 8, 9, 14, "", "", ""}, Marked: []int{5}},
						}},
						{Caption: "p[6] = p[5] + a[5] = 14 + 9 = 23. Сложений 6.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{5}},
							{Label: "p", Cells: []any{0, 3, 4, 8, 9, 14, 23, "", ""}, Marked: []int{6}},
						}},
						{Caption: "p[7] = p[6] + a[6] = 23 + 2 = 25. Сложений 7.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{6}},
							{Label: "p", Cells: []any{0, 3, 4, 8, 9, 14, 23, 25, ""}, Marked: []int{7}},
						}},
						{Caption: "p[8] = p[7] + a[7] = 25 + 6 = 31. Сложений 8. Готово: 8 сложений, 9 чисел в p. Время O(n), дополнительная память O(n).", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{7}},
							{Label: "p", Cells: []any{0, 3, 4, 8, 9, 14, 23, 25, 31}, Marked: []int{8}},
						}},
					},
				},
				{
					ID:    "ps1-query",
					Title: "Сумма отрезка: p[r + 1] − p[l]",
					Frames: []sets.FigureFrame{
						{Caption: "a[2..5] = 4 + 1 + 5 + 9 = 19. p[6] − p[2] = 23 − 4 = 19: одно вычитание.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{2, 3, 4, 5}, Pointers: &sets.Pointers{{Name: "l", Cell: 2}, {Name: "r", Cell: 5}}, Window: &[2]int{2, 5}},
							{Label: "p", Cells: []any{0, 3, 4, 8, 9, 14, 23, 25, 31}, Marked: []int{2, 6}, Pointers: &sets.Pointers{{Name: "p[l]", Cell: 2}, {Name: "p[r + 1]", Cell: 6}}},
						}},
						{Caption: "a[0..7] = 3 + 1 + 4 + 1 + 5 + 9 + 2 + 6 = 31. p[8] − p[0] = 31 − 0 = 31: одно вычитание. p[0] = 0 убирает отдельный случай l = 0.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{0, 1, 2, 3, 4, 5, 6, 7}, Pointers: &sets.Pointers{{Name: "l", Cell: 0}, {Name: "r", Cell: 7}}, Window: &[2]int{0, 7}},
							{Label: "p", Cells: []any{0, 3, 4, 8, 9, 14, 23, 25, 31}, Marked: []int{0, 8}, Pointers: &sets.Pointers{{Name: "p[l]", Cell: 0}, {Name: "p[r + 1]", Cell: 8}}},
						}},
						{Caption: "a[3..3] = 1. p[4] − p[3] = 9 − 8 = 1: одно вычитание. Один элемент: l = r.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "l", Cell: 3}, {Name: "r", Cell: 3}}, Window: &[2]int{3, 3}},
							{Label: "p", Cells: []any{0, 3, 4, 8, 9, 14, 23, 25, 31}, Marked: []int{3, 4}, Pointers: &sets.Pointers{{Name: "p[l]", Cell: 3}, {Name: "p[r + 1]", Cell: 4}}},
						}},
					},
				},
				{
					ID:    "ps1-pivot",
					Title: "Опорный индекс: nums = [1, 7, 3, 6, 5, 6], total = 28",
					Frames: []sets.FigureFrame{
						{Caption: "i = 0: слева 0, справа 28 − 0 − 1 = 27. Не равны: left += 1.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 7, 3, 6, 5, 6}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 0}}},
							{Label: "слева, справа", Cells: []any{0, 27}},
						}},
						{Caption: "i = 1: слева 1, справа 28 − 1 − 7 = 20. Не равны: left += 7.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 7, 3, 6, 5, 6}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}, Window: &[2]int{0, 0}},
							{Label: "слева, справа", Cells: []any{1, 20}},
						}},
						{Caption: "i = 2: слева 8, справа 28 − 8 − 3 = 17. Не равны: left += 3.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 7, 3, 6, 5, 6}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}, Window: &[2]int{0, 1}},
							{Label: "слева, справа", Cells: []any{8, 17}},
						}},
						{Caption: "i = 3: слева 11, справа 28 − 11 − 6 = 11. Равны: ответ 3. Проверено 4 индекса, хранились только total и left.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 7, 3, 6, 5, 6}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}, Window: &[2]int{0, 2}},
							{Label: "слева, справа", Cells: []any{11, 11}, Marked: []int{0, 1}},
						}},
					},
				},
				{
					ID:    "ps1-product",
					Title: "Prefix Product: nums = [1, 2, 3, 4]",
					Frames: []sets.FigureFrame{
						{Caption: "После прохода слева: ans[i] = произведение чисел до i, ans = [1, 1, 2, 6]. 4 умножения.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 2, 3, 4}},
							{Label: "ans", Cells: []any{1, 1, 2, 6}, Marked: []int{0, 1, 2, 3}},
							{Label: "right", Cells: []any{1}},
						}},
						{Caption: "i = 3: ans[3] = 6 · 1 = 6, затем right = 1 · 4 = 4.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 2, 3, 4}, Marked: []int{3}},
							{Label: "ans", Cells: []any{1, 1, 2, 6}, Marked: []int{3}},
							{Label: "right", Cells: []any{4}},
						}},
						{Caption: "i = 2: ans[2] = 2 · 4 = 8, затем right = 4 · 3 = 12.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 2, 3, 4}, Marked: []int{2}},
							{Label: "ans", Cells: []any{1, 1, 8, 6}, Marked: []int{2}},
							{Label: "right", Cells: []any{12}},
						}},
						{Caption: "i = 1: ans[1] = 1 · 12 = 12, затем right = 12 · 2 = 24.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 2, 3, 4}, Marked: []int{1}},
							{Label: "ans", Cells: []any{1, 12, 8, 6}, Marked: []int{1}},
							{Label: "right", Cells: []any{24}},
						}},
						{Caption: "i = 0: ans[0] = 1 · 24 = 24, затем right = 24 · 1 = 24. Ответ [24, 12, 8, 6] без деления. Дополнительно хранились только left и right: O(1).", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, 2, 3, 4}, Marked: []int{0}},
							{Label: "ans", Cells: []any{24, 12, 8, 6}, Marked: []int{0}},
							{Label: "right", Cells: []any{24}},
						}},
					},
				},
			},
		},
		{
			Title:         "Prefix Sum и Hash Table",
			Summary:       "Сумма Subarray равна разности двух префиксов. Поэтому поиск Subarray с суммой k превращается в поиск уже встреченного префикса в Hash Table. Вы считаете такие Subarray, ищете самый длинный Subarray с равным числом 0 и 1 и проверяете, есть ли Subarray с нулевой суммой.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 1}, {Set: "two-pointers", Chapter: 4}},
			Lesson:        lesson2,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/contains-duplicate/",
					Number:     number(217),
					Title:      "Contains Duplicate",
					Difficulty: "easy",
					Topics:     []string{"Array", "Hash Table", "Sorting"},
					Note:       "set seen хранит уже встреченные числа. Для каждого x сначала проверьте x in seen, потом добавьте x. n - длина nums. Время: ожидаемое O(n), до n проверок и n добавлений в set. Память: O(n) для seen, ответ True или False. Для [1, 2, 3, 1]: числа 1, 2 и 3 новые, второе 1 уже в seen, ответ True после 4 проверок. Sorting с проверкой соседей стоит O(n log n). Brute Force по всем парам стоит O(n²), при n = 10⁵ почти 5 · 10⁹ пар.",
					Statement: `<p>Дан Array целых чисел <code>nums</code>. Верните <code>True</code>, если какое-то значение встречается в Array <strong>хотя бы два раза</strong>, и <code>False</code>, если все элементы разные.</p><p>Метод класса <code>Solution</code>: <code>def containsDuplicate(self, nums: list[int]) -&gt; bool</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,3,1]
<strong>Выход:</strong> True
<strong>Пояснение:</strong>
Элемент 1 стоит на индексах 0 и 3.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,2,3,4]
<strong>Выход:</strong> False
<strong>Пояснение:</strong>
Все элементы разные.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [1,1,1,3,3,4,3,2,4,2]
<strong>Выход:</strong> True</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>-10<sup>9</sup> ≤ nums[i] ≤ 10<sup>9</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "containsDuplicate"}, Cases: []sets.TestCase{
						{Input: "[[1,2,3,1]]", Expected: text("True")},
						{Input: "[[1,2,3,4]]", Expected: text("False")},
						{Input: "[[1,1,1,3,3,4,3,2,4,2]]", Expected: text("True")},
						{Input: "[[7]]", Expected: text("False")},
						{Input: "[[5,5]]", Expected: text("True")},
						{Input: "[[-1000000000,1000000000,0,-1000000000]]", Expected: text("True")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/subarray-sum-equals-k/",
					Number:     number(560),
					Title:      "Subarray Sum Equals K",
					Difficulty: "medium",
					Topics:     []string{"Array", "Hash Table", "Prefix Sum"},
					Note:       "cnt хранит, сколько раз встретилась каждая Prefix Sum; начните с {0: 1}. Перед записью s прибавьте cnt[s − k]: так каждый Subarray считается один раз, на шаге его правого конца. n - длина nums. Время: ожидаемое O(n), n поисков и n записей в dict. Память: O(n), до n + 1 разных префиксов; ответ одно число до n(n + 1)/2. Для [1, −1, 1, 1, −1], k = 1: ответ 7. Sliding Window из главы 4 лекции Two Pointers здесь не работает из-за отрицательных чисел. Brute Force по всем началам с бегущей суммой стоит O(n²).",
					Statement: `<p>Дан Array целых чисел <code>nums</code> и целое число <code>k</code>. Верните <em>общее число Subarray, сумма которых равна</em> <code>k</code>.</p><p>Subarray это <strong>непустая</strong> последовательность соседних элементов Array.</p><p>Метод класса <code>Solution</code>: <code>def subarraySum(self, nums: list[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,1,1], k = 2
<strong>Выход:</strong> 2</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,2,3], k = 3
<strong>Выход:</strong> 2</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 2 · 10<sup>4</sup></code></li><li><code>-1000 ≤ nums[i] ≤ 1000</code></li><li><code>-10<sup>7</sup> ≤ k ≤ 10<sup>7</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "subarraySum"}, Cases: []sets.TestCase{
						{Input: "[[1,1,1],2]", Expected: text("2")},
						{Input: "[[1,2,3],3]", Expected: text("2")},
						{Input: "[[1,-1,1,1,-1],1]", Expected: text("7")},
						{Input: "[[0,0,0],0]", Expected: text("6")},
						{Input: "[[1,-2,1,-2],-1]", Expected: text("3")},
						{Input: "[[5],-5]", Expected: text("0")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/contiguous-array/",
					Number:     number(525),
					Title:      "Contiguous Array",
					Difficulty: "medium",
					Topics:     []string{"Array", "Hash Table", "Prefix Sum"},
					Note:       "Замените 0 на −1: равное число 0 и 1 значит сумму 0. Храните первую позицию каждого баланса и не обновляйте её. n - длина nums. Время: ожидаемое O(n) с dict; list из 2n + 1 мест со сдвигом n даёт O(n) и в худшем случае. Память: O(n), до n + 1 балансов; ответ одно число. Для [0, 1, 1, 1, 1, 1, 0, 0, 0]: баланс 1 впервые на позиции 3 и снова на 9, длина 6. Brute Force по всем Subarray стоит O(n²).",
					Statement: `<p>Дан Array <code>nums</code> из нулей и единиц. Верните <em>наибольшую длину Subarray, в котором поровну</em> <code>0</code> <em>и</em> <code>1</code>.</p><p>Метод класса <code>Solution</code>: <code>def findMaxLength(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [0,1]
<strong>Выход:</strong> 2
<strong>Пояснение:</strong> [0, 1] это самый длинный Subarray, в котором поровну 0 и 1.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [0,1,0]
<strong>Выход:</strong> 2
<strong>Пояснение:</strong> [0, 1] (или [1, 0]) это самый длинный Subarray, в котором поровну 0 и 1.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [0,1,1,1,1,1,0,0,0]
<strong>Выход:</strong> 6
<strong>Пояснение:</strong> [1,1,1,0,0,0] это самый длинный Subarray, в котором поровну 0 и 1.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>nums[i]</code> равно <code>0</code> или <code>1</code>.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "findMaxLength"}, Cases: []sets.TestCase{
						{Input: "[[0,1]]", Expected: text("2")},
						{Input: "[[0,1,0]]", Expected: text("2")},
						{Input: "[[0,1,1,1,1,1,0,0,0]]", Expected: text("6")},
						{Input: "[[1]]", Expected: text("0")},
						{Input: "[[1,1,1,0]]", Expected: text("2")},
						{Input: "[[0,0,1,0,0,0,1,1]]", Expected: text("6")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1915/E",
					Title:      "Romantic Glasses",
					Difficulty: "medium",
					Topics:     []string{"Array", "Hash Table", "Prefix Sum"},
					Note:       "Codeforces, рейтинг 1300. Задача сложнее других задач главы, кроме Codeforces 1398C. Нечётные стаканы со знаком +, чётные со знаком −. Равный сок на [l, r] значит повтор префикса со знаками. set хранит встреченные префиксы, начиная с 0. n - число стаканов набора. Время: ожидаемое O(n) на набор, по всем наборам O(Σn). Память: O(n) для set, ответ одна строка на набор. Для [1, 3, 2]: префиксы 0, 1, −2, 0, повтор 0 даёт YES. Brute Force по всем парам l, r стоит O(n²).",
					Statement: `<p>У Юлии <code>n</code> стаканов, они стоят в ряд. В <code>i</code>-м стакане <code>a<sub>i</sub></code> единиц сока. Юлия пьёт только из стаканов с нечётными номерами, а её спутник пьёт только из стаканов с чётными номерами.</p><p>Юлия хочет произвести впечатление на спутника. Для этого она хочет найти Subarray этих стаканов, в котором она и спутник выпьют одинаковое количество сока, если учитывать только стаканы этого Subarray. Помогите ей.</p><p>Точнее: узнайте, есть ли два индекса <code>l</code>, <code>r</code>, такие что <code>1 ≤ l ≤ r ≤ n</code> и <code>a<sub>l</sub> + a<sub>l+2</sub> + a<sub>l+4</sub> + ... + a<sub>r</sub> = a<sub>l+1</sub> + a<sub>l+3</sub> + ... + a<sub>r−1</sub></code>, если <code>l</code> и <code>r</code> одной чётности, и <code>a<sub>l</sub> + a<sub>l+2</sub> + a<sub>l+4</sub> + ... + a<sub>r−1</sub> = a<sub>l+1</sub> + a<sub>l+3</sub> + ... + a<sub>r</sub></code> в другом случае.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>): число наборов входных данных.</p><p>В первой строке каждого набора записано одно целое число <code>n</code> (<code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>): число стаканов.</p><p>Во второй строке набора записаны <code>n</code> целых чисел <code>a<sub>1</sub>, ..., a<sub>n</sub></code> (<code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code>): количество сока в каждом стакане.</p><p>Сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите <code>YES</code>, если такой Subarray есть, и <code>NO</code> в другом случае.</p><p>Ответ можно выводить в любом регистре. Например, строки <code>yEs</code>, <code>yes</code>, <code>Yes</code> и <code>YES</code> считаются положительным ответом.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>6
3
1 3 2
6
1 1 1 1 1 1
10
1 6 9 8 55 3 14 2 7 2
8
1 2 11 4 1 5 1 2
6
2 6 1 5 7 8
9
2 5 10 4 4 9 6 7 8</pre><p><strong>Выходные данные:</strong></p><pre>YES
YES
NO
YES
NO
YES</pre><h3>Примечание</h3><p>В первом наборе Юлия может выбрать <code>l = 1</code> и <code>r = 3</code>. Тогда она выпьет <code>a<sub>1</sub> + a<sub>3</sub> = 1 + 2 = 3</code> единицы сока, а спутник выпьет <code>a<sub>2</sub> = 3</code> единицы.</p><p>Во втором наборе Юлия может выбрать <code>l = 2</code> и <code>r = 5</code>. Тогда она выпьет <code>a<sub>3</sub> + a<sub>5</sub> = 1 + 1 = 2</code> единицы сока, а спутник выпьет <code>a<sub>2</sub> + a<sub>4</sub> = 1 + 1 = 2</code> единицы.</p><p>В третьем наборе такого Subarray нет.</p><p>В четвёртом наборе Юлия может выбрать <code>l = 2</code> и <code>r = 8</code>. Тогда она выпьет <code>a<sub>3</sub> + a<sub>5</sub> + a<sub>7</sub> = 11 + 1 + 1 = 13</code> единиц сока, а спутник выпьет <code>a<sub>2</sub> + a<sub>4</sub> + a<sub>6</sub> + a<sub>8</sub> = 2 + 4 + 5 + 2 = 13</code> единиц.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>1 ≤ n ≤ 2 · 10<sup>5</sup></code></li><li><code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 1 секунда на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio", IgnoreCase: true}, Cases: []sets.TestCase{
						{Input: `6
3
1 3 2
6
1 1 1 1 1 1
10
1 6 9 8 55 3 14 2 7 2
8
1 2 11 4 1 5 1 2
6
2 6 1 5 7 8
9
2 5 10 4 4 9 6 7 8
`, Expected: text(`YES
YES
NO
YES
NO
YES
`)},
						{Input: `1
1
5
`, Expected: text(`NO
`)},
						{Input: `1
2
7 7
`, Expected: text(`YES
`)},
						{Input: `1
4
1 2 3 2
`, Expected: text(`YES
`)},
						{Input: `2
3
1 2 4
2
3 5
`, Expected: text(`NO
NO
`)},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1398/C",
					Title:      "Good Subarrays",
					Difficulty: "medium",
					Topics:     []string{"String", "Hash Table", "Prefix Sum", "Counting"},
					Note:       "Codeforces, рейтинг 1600. Задача сложнее других задач главы. Вычтите 1 из каждой цифры: у хорошего Subarray сумма 0. Считайте пары равных префиксов: перед записью s прибавьте cnt[s]. Значение, которое встречается c раз, так даёт 0 + 1 + ... + (c − 1) = c(c − 1)/2 пар. n - длина строки набора. Время: ожидаемое O(n) на набор, по всем наборам O(Σn). Память: O(n) для cnt, ответ одно число до n(n + 1)/2 = 5 000 050 000 при n = 10⁵. Для 120: префиксы 0, 0, 1, 0, ответ 3. Brute Force по всем Subarray стоит O(n²).",
					Statement: `<p>Дан Array <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> из целых чисел от <code>0</code> до <code>9</code>. Subarray <code>a<sub>l</sub>, a<sub>l+1</sub>, a<sub>l+2</sub>, ..., a<sub>r−1</sub>, a<sub>r</sub></code> называется хорошим, если сумма его элементов равна его длине (<code>a<sub>l</sub> + a<sub>l+1</sub> + ... + a<sub>r</sub> = r − l + 1</code>).</p><p>Например, для <code>a = [1, 2, 0]</code> есть <code>3</code> хороших Subarray: <code>a<sub>1...1</sub> = [1]</code>, <code>a<sub>2...3</sub> = [2, 0]</code> и <code>a<sub>1...3</sub> = [1, 2, 0]</code>.</p><p>Посчитайте число хороших Subarray в Array <code>a</code>.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 1000</code>): число наборов входных данных.</p><p>В первой строке каждого набора записано одно целое число <code>n</code> (<code>1 ≤ n ≤ 10<sup>5</sup></code>): длина Array <code>a</code>.</p><p>Во второй строке набора записана строка из <code>n</code> десятичных цифр. <code>i</code>-я цифра равна <code>a<sub>i</sub></code>.</p><p>Гарантируется, что сумма <code>n</code> по всем наборам не больше <code>10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите одно целое число: число хороших Subarray в Array <code>a</code>.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3
3
120
5
11011
6
600005</pre><p><strong>Выходные данные:</strong></p><pre>3
6
1</pre><h3>Примечание</h3><p>Первый набор разобран в условии.</p><p>Во втором наборе <code>6</code> хороших Subarray: <code>a<sub>1...1</sub></code>, <code>a<sub>2...2</sub></code>, <code>a<sub>1...2</sub></code>, <code>a<sub>4...4</sub></code>, <code>a<sub>5...5</sub></code> и <code>a<sub>4...5</sub></code>.</p><p>В третьем наборе только один хороший Subarray: <code>a<sub>2...6</sub></code>.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 1000</code></li><li><code>1 ≤ n ≤ 10<sup>5</sup></code></li><li>строка набора состоит из <code>n</code> десятичных цифр</li><li>сумма <code>n</code> по всем наборам не больше <code>10<sup>5</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `3
3
120
5
11011
6
600005
`, Expected: text(`3
6
1
`)},
						{Input: `1
1
1
`, Expected: text(`1
`)},
						{Input: `1
1
0
`, Expected: text(`0
`)},
						{Input: `1
4
1201
`, Expected: text(`6
`)},
						{Input: `1
5
11111
`, Expected: text(`15
`)},
						{Input: `2
2
20
3
111
`, Expected: text(`1
6
`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:       "ps2-empty",
					Type:     "code",
					Prompt:   "LeetCode 560 считает число Subarray с суммой k. Ученик начал с пустого словаря cnt = {} вместо {0: 1}. Что вернёт код для nums = [3, 4, 2, 5] и k = 7?",
					Language: "python",
					Code: `def count_subarrays(nums, k):
    cnt = {}
    s = 0
    ans = 0
    for x in nums:
        s += x
        ans += cnt.get(s - k, 0)
        cnt[s] = cnt.get(s, 0) + 1
    return ans

print(count_subarrays([3, 4, 2, 5], 7))`,
					Options: []string{
						"1 вместо 2: потерян Subarray [3, 4], начинающийся с индекса 0",
						"2: при положительных числах пустой префикс не нужен",
						"KeyError на шаге x = 4 при поиске ключа 0",
						"0: без начального ключа 0 словарь cnt не сохранит остальные префиксы",
					},
					Answer:  0,
					Explain: "1. Сумму 7 имеют два Subarray: [3, 4] и [2, 5]. 2. На шаге x = 3 сумма s = 3, в cnt записывается {3: 1}. На шаге x = 4 сумма s = 7, код ищет s − k = 0, но ключа 0 в cnt нет, поэтому cnt.get(0, 0) = 0 и Subarray [3, 4] теряется. 3. Затем на x = 2 имеем s = 9, на x = 5 имеем s = 14: поиск s − k = 7 находит префикс 7 (Subarray [2, 5]) и прибавляет 1. 4. Код вернёт 1 вместо 2.",
					OptionExplains: []string{
						"",
						"Знак чисел не отменяет пустой префикс p[0] = 0: любой Subarray с левым концом l = 0 задаётся условием p[r + 1] − p[0] = k, поэтому ключ 0 нужен всегда.",
						"Вызов cnt.get(s − k, 0) возвращает 0 по умолчанию, если ключа нет, и не вызывает KeyError.",
						"Ключ 0 нужен только для вычитания p[0] = 0. Префиксы s = 3, 7, 9, 14 всё равно записываются в cnt, поэтому Subarray [2, 5] внутри Array код находит.",
					},
				},
				{
					ID:       "ps2-check-first",
					Type:     "code",
					Prompt:   "LeetCode 560. В цикле сначала увеличили счётчик cnt[s], а потом прибавили к ответу cnt.get(s - k, 0). Что вернёт функция для nums = [2, −2, 1] и k = 0?",
					Language: "python",
					Code: `def count_subarrays(nums, k):
    cnt = {0: 1}
    s = 0
    ans = 0
    for x in nums:
        s += x
        cnt[s] = cnt.get(s, 0) + 1
        ans += cnt.get(s - k, 0)
    return ans

print(count_subarrays([2, -2, 1], 0))`,
					Options: []string{"1", "2", "3", "4"},
					Answer:  3,
					Explain: "1. При k = 0 строка поиска проверяет s − 0 = s после того, как сам текущий префикс s уже добавлен в cnt, поэтому каждый префикс находит сам себя (пустой Subarray). 2. x = 2: s = 2, cnt[2] = 1, ans += 1 → ans = 1. 3. x = −2: s = 0, cnt[0] = 2 (была запись 1 от p[0]), ans += 2 → ans = 3. 4. x = 1: s = 1, cnt[1] = 1, ans += 1 → ans = 4. Верный ответ задачи равен 1 ([2, −2]).",
					OptionExplains: []string{
						"1 это истинный ответ для [2, −2, 1] и k = 0, но из-за смены порядка строк в цикле каждый из трёх шагов лишний раз засчитывает сам текущий префикс.",
						"2 получается, если забыть либо о первом шаге x = 2 (где ans становится 1), либо о последнем x = 1 (где ans растёт с 3 до 4).",
						"3 это ответ после первых двух элементов (x = 2 и x = −2), но на третьем шаге x = 1 префикс s = 1 тоже успевает попасть в cnt до поиска и добавляет ещё 1.",
						"",
					},
				},
				{
					ID:       "ps2-negatives",
					Type:     "code",
					Prompt:   "Для поиска числа Subarray с суммой k = 3 ученик применил Sliding Window на nums = [1, 3, −2, 1]. Что напечатает этот код и почему он не подходит при отрицательных числах?",
					Language: "python",
					Code: `nums = [1, 3, -2, 1]
k = 3
l = s = ans = 0
for r, x in enumerate(nums):
    s += x
    while l <= r and s > k:
        s -= nums[l]
        l += 1
    if s == k:
        ans += 1
print(ans)`,
					Options: []string{
						"Напечатает 2: цикл while сжимает окно только при превышении k",
						"Напечатает 0: Sliding Window не находит ни одного ответа при отрицательных числах",
						"Напечатает 1 вместо 2: при r = 1 окно выбросило 1, не зная о будущем −2",
						"Зациклится в while, потому что отрицательное число −2 не даёт уменьшить сумму",
					},
					Answer:  2,
					Explain: "1. Сумму 3 имеют два Subarray: [3] и весь Array [1, 3, −2, 1]. 2. На шаге r = 0 сумма s = 1. На r = 1 сумма s = 1 + 3 = 4 > 3, и цикл while убирает nums[0] = 1: остаётся окно [3] с суммой 3, ans становится 1. 3. Затем на r = 2 прибавляется −2 (s = 1), на r = 3 прибавляется 1 (s = 2), но выброшенная единица nums[0] уже не вернётся. 4. Код напечатает 1 вместо 2. С отрицательными числами сумма при расширении может падать, поэтому нужна Hash Table префиксов.",
					OptionExplains: []string{
						"Именно сжатие при r = 1 отбросило nums[0] = 1, когда сумма временно выросла до 4 > 3; без него дальнейшее −2 вернуло бы сумму к 3 для всего Array.",
						"При r = 1 окно нашло Subarray [3] (ans = 1), поэтому ответ не 0, а 1. Ошибка в том, что потерян отрезок [1, 3, −2, 1].",
						"",
						"Цикл while ограничен условием l <= r, а при r = 1 вычитается положительное nums[0] = 1, поэтому цикл завершается за 1 шаг.",
					},
				},
				{
					ID:      "ps2-zero",
					Type:    "short",
					Prompt:  "LeetCode 560. Дан Array nums = [1, −1, 2, −1, 1] и k = 2. Сколько непустых Subarray имеют сумму ровно 2?",
					Answer:  "4",
					Explain: "1. Выпишем префиксы от p[0] = 0: 0, 1, 0, 2, 1, 2. 2. Подсчитаем пары с разностью p[r + 1] − p[l] = 2 (ищем p[l] = s − 2 среди более ранних). 3. Для p[3] = 2 нужен 0: он уже встретился 2 раза (p[0] и p[2]), это +2 Subarray ([1, −1, 2] и [2]). Для p[4] = 1 нужен −1: его нет. 4. Для p[5] = 2 снова нужен 0: всё те же 2 более ранних нуля, это ещё +2 Subarray ([1, −1, 2, −1, 1] и [2, −1, 1]). Итого 2 + 2 = 4.",
					CommonMistakes: map[string]string{
						"2": "2 получается, если применить Sliding Window (потеряются длинные отрезки из-за −1) или забыть один из концов, дающих сумму 2.",
						"3": "3 бывает, если забыть пустой префикс p[0] = 0 (тогда теряются [1, −1, 2] и [1, −1, 2, −1, 1], остаётся 2) или пропустить весь Array [1, −1, 2, −1, 1].",
						"5": "5 получается, если учитывать само совпадение без сдвига на k или дважды посчитать [2].",
						"1": "1 это только сам элемент [2], но отрицательные числа −1 позволяют продлить его как влево, так и вправо.",
					},
					WrongHint: "Выпишите все 6 префиксов от p[0] = 0 до p[5] и для каждого префикса s подсчитайте, сколько раз слева от него уже встречался префикс s − 2.",
				},
				{
					ID:       "ps2-first",
					Type:     "code",
					Prompt:   "LeetCode 525 ищет наибольшую длину Subarray с равным числом 0 и 1 (заменяя 0 на −1). Ученик забыл else и записывает first[b] = i на каждом шаге. Что напечатает код для nums = [1, 1, 0, 0, 1, 0]?",
					Language: "python",
					Code: `nums = [1, 1, 0, 0, 1, 0]
first = {0: 0}
b = best = 0
for i, x in enumerate(nums, 1):
    b += 1 if x == 1 else -1
    if b in first:
        best = max(best, i - first[b])
    first[b] = i
print(best)`,
					Options: []string{"6", "4", "2", "5"},
					Answer:  1,
					Explain: "1. Балансы на позициях 0..6 равны: 0, 1, 2, 1, 0, 1, 0. 2. При i = 4 (после [1, 1, 0, 0]) баланс b = 0 уже есть в first[0] = 0, поэтому best становится 4 − 0 = 4. Но следующая строка без else перезаписывает first[0] = 4. 3. При i = 5 баланс b = 1 перезаписывает first[1] = 3 на first[1] = 5. 4. На i = 6 (b = 0) вычисляется 6 − first[0] = 6 − 4 = 2, и best остаётся равным 4 вместо истинной длины всего Array 6.",
					OptionExplains: []string{
						"6 это верный ответ задачи (весь Array имеет по три 1 и 0), но из-за перезаписи first[0] = 4 на шаге i = 4 код в конце вычитает 6 − 4 = 2.",
						"",
						"2 это длина i − first[b] на последних шагах (i = 3, 5, 6), но best хранит максимум: 4, найденное на шаге i = 4, не теряется.",
						"5 это нечётная длина: в Subarray с поровну 0 и 1 общее число элементов всегда чётно.",
					},
				},
				{
					ID:     "ps2-romantic",
					Type:   "choice",
					Prompt: "Codeforces 1915E: в задаче t наборов, нужно проверить, есть ли Subarray с равным соком на нечётных и чётных местах (знаки + и −, повтор префикса в set seen). Программист создал seen = {0} один раз до цикла по t наборам. Что выведет код для двух наборов a₁ = [2, 1] и a₂ = [5, 3]?",
					Options: []string{
						"NO и NO: во втором наборе суммы знаков не пересекаются",
						"YES и YES: начальный 0 вызывает совпадение в каждом наборе",
						"NO и YES: префикс 2 из первого набора остался в seen и совпал во втором",
						"KeyError на втором наборе при проверке s in seen",
					},
					Answer:  2,
					Explain: "1. В первом наборе [2, 1] префиксы со знаками равны 0, +2, +1: повторов нет, ответ NO, а в seen остаются {0, 2, 1}. 2. Во втором наборе [5, 3] верный ответ тоже NO (5 ≠ 3). 3. Но при обходе второго набора на первом шаге s = 5, на втором s = 5 − 3 = 2. 4. Число 2 уже лежит в seen с первого набора, поэтому s in seen срабатывает и программа ошибочно выводит YES.",
					OptionExplains: []string{
						"Во втором наборе префиксы равны +5 и +2: само по себе [5, 3] не имеет повтора, но +2 совпадает со значением 2, оставшимся в seen после первого набора.",
						"Начальный 0 не даёт ложного YES в первом наборе: там префиксы 0, 2, 1 все разные, поэтому первый ответ NO.",
						"",
						"Проверка s in seen для set никогда не вызывает KeyError, она просто возвращает True или False.",
					},
				},
				{
					ID:      "ps2-good",
					Type:    "short",
					Prompt:  `Codeforces 1398C: Subarray строки цифр хорош, если сумма его цифр равна его длине. Сколько хороших непустых Subarray в строке "1201"?`,
					Answer:  "6",
					Explain: `1. Вычтем 1 из каждой цифры: получаем [0, 1, −1, 0]. Теперь у хорошего Subarray сумма равна 0. 2. Построим все 5 префиксов от p[0] = 0: 0, 0, 1, 0, 0. 3. Нулю равны 4 префикса (на позициях 0, 1, 3, 4), а значению 1 только один. 4. Каждая пара равных префиксов задаёт один хороший Subarray: число пар для четырёх нулей равно C₄² = 4 · 3 / 2 = 6 (это "1" в начале, "120", "20", "1201", "201" и "1" в конце).`,
					CommonMistakes: map[string]string{
						"3":  `3 получается, если забыть начальный префикс p[0] = 0: остаются 3 нуля (C₃² = 3), и теряются отрезки от начала строки ("1", "120", "1201").`,
						"4":  "4 это количество префиксов, равных 0, а не количество пар позиций i < j с равными префиксами: C₄² = 6.",
						"10": `10 = 4 · 5 / 2 это общее число всех Subarray длины 4, но подходят только те, где сумма цифр равна длине (например, у "12" сумма 3 ≠ 2).`,
						"5":  `Один из хороших Subarray пропущен (чаще всего забывают всю строку "1201" длиной 4 и суммой 1 + 2 + 0 + 1 = 4).`,
					},
					WrongHint: `Вычтите 1 из каждой цифры строки "1201", запишите 5 префиксов от p[0] = 0 до p[4] и посчитайте, сколько пар позиций i < j имеют равные префиксы.`,
				},
			},
			Links: []sets.Link{
				{Title: "Subarray с нулевой суммой", URL: "https://peltorator.org/posts/prefix_sums/#продвинутые-применения", Source: "peltorator"},
				{Title: "Hash Table: устройство", URL: "https://neerc.ifmo.ru/wiki/index.php?title=%D0%A5%D0%B5%D1%88-%D1%82%D0%B0%D0%B1%D0%BB%D0%B8%D1%86%D0%B0", Source: "Викиконспекты ИТМО"},
				{Title: "Число Subarray с суммой x", URL: "https://usaco.guide/problems/cses-1661-subarray-sums-ii/solution", Source: "USACO Guide (англ.)"},
				{Title: "dict.get: значение по умолчанию", URL: "https://docs.python.org/3/builtins/stdtypes.html#dict.get", Source: "Python docs (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "ps2-count",
					Title: "Subarray с суммой k = 1: nums = [1, −1, 1, 1, −1]",
					Frames: []sets.FigureFrame{
						{Caption: "Начало: cnt = {0: 1}, это пустой префикс. Ответ 0.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, -1, 1, 1, -1}},
							{Label: "s, s − k, +, ответ", Cells: []any{0, "", "", 0}},
							{Label: "ключ s", Cells: []any{0, "", ""}, Marked: []int{0}},
							{Label: "встреч", Cells: []any{1, "", ""}, Marked: []int{0}},
						}},
						{Caption: "x = 1: s = 1, ищем s − k = 0: прибавляем 1, ответ 1. Потом cnt[1] = 1.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, -1, 1, 1, -1}, Marked: []int{0}},
							{Label: "s, s − k, +, ответ", Cells: []any{1, 0, 1, 1}, Marked: []int{2}},
							{Label: "ключ s", Cells: []any{0, 1, ""}, Marked: []int{0, 1}},
							{Label: "встреч", Cells: []any{1, 1, ""}, Marked: []int{0, 1}},
						}},
						{Caption: "x = −1: s = 0, ищем s − k = −1: прибавляем 0, ответ 1. Потом cnt[0] = 2.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, -1, 1, 1, -1}, Marked: []int{1}},
							{Label: "s, s − k, +, ответ", Cells: []any{0, -1, 0, 1}, Marked: []int{2}},
							{Label: "ключ s", Cells: []any{0, 1, ""}, Marked: []int{0}},
							{Label: "встреч", Cells: []any{2, 1, ""}, Marked: []int{0}},
						}},
						{Caption: "x = 1: s = 1, ищем s − k = 0: прибавляем 2, ответ 3. Потом cnt[1] = 2.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, -1, 1, 1, -1}, Marked: []int{2}},
							{Label: "s, s − k, +, ответ", Cells: []any{1, 0, 2, 3}, Marked: []int{2}},
							{Label: "ключ s", Cells: []any{0, 1, ""}, Marked: []int{0, 1}},
							{Label: "встреч", Cells: []any{2, 2, ""}, Marked: []int{0, 1}},
						}},
						{Caption: "x = 1: s = 2, ищем s − k = 1: прибавляем 2, ответ 5. Потом cnt[2] = 1.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, -1, 1, 1, -1}, Marked: []int{3}},
							{Label: "s, s − k, +, ответ", Cells: []any{2, 1, 2, 5}, Marked: []int{2}},
							{Label: "ключ s", Cells: []any{0, 1, 2}, Marked: []int{1, 2}},
							{Label: "встреч", Cells: []any{2, 2, 1}, Marked: []int{1, 2}},
						}},
						{Caption: "x = −1: s = 1, ищем s − k = 0: прибавляем 2, ответ 7. Потом cnt[1] = 3. Итог 7: 5 поисков и 5 записей в dict, пик 3 ключа; в худшем случае n + 1 = 6.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, -1, 1, 1, -1}, Marked: []int{4}},
							{Label: "s, s − k, +, ответ", Cells: []any{1, 0, 2, 7}, Marked: []int{2}},
							{Label: "ключ s", Cells: []any{0, 1, 2}, Marked: []int{0, 1}},
							{Label: "встреч", Cells: []any{2, 3, 1}, Marked: []int{0, 1}},
						}},
					},
				},
				{
					ID:    "ps2-balance",
					Title: "Баланс 0 и 1: nums = [0, 1, 1, 1, 1, 1, 0, 0, 0]",
					Frames: []sets.FigureFrame{
						{Caption: "Позиция 1: баланс −1 впервые, запоминаем позицию 1. Лучший 0.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{0, 1, 1, 1, 1, 1, 0, 0, 0}, Marked: []int{0}},
							{Label: "баланс", Cells: []any{0, -1, "", "", "", "", "", "", "", ""}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "сейчас", Cell: 1}}},
						}},
						{Caption: "Позиция 2: баланс 0 уже был на позиции 0. Длина 2 − 0 = 2, лучший 2.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{0, 1, 1, 1, 1, 1, 0, 0, 0}, Marked: []int{1}, Window: &[2]int{0, 1}},
							{Label: "баланс", Cells: []any{0, -1, 0, "", "", "", "", "", "", ""}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "первый", Cell: 0}, {Name: "сейчас", Cell: 2}}},
						}},
						{Caption: "Позиция 3: баланс 1 впервые, запоминаем позицию 3. Лучший 2.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{0, 1, 1, 1, 1, 1, 0, 0, 0}, Marked: []int{2}},
							{Label: "баланс", Cells: []any{0, -1, 0, 1, "", "", "", "", "", ""}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "сейчас", Cell: 3}}},
						}},
						{Caption: "Позиция 4: баланс 2 впервые, запоминаем позицию 4. Лучший 2.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{0, 1, 1, 1, 1, 1, 0, 0, 0}, Marked: []int{3}},
							{Label: "баланс", Cells: []any{0, -1, 0, 1, 2, "", "", "", "", ""}, Marked: []int{4}, Pointers: &sets.Pointers{{Name: "сейчас", Cell: 4}}},
						}},
						{Caption: "Позиция 5: баланс 3 впервые, запоминаем позицию 5. Лучший 2.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{0, 1, 1, 1, 1, 1, 0, 0, 0}, Marked: []int{4}},
							{Label: "баланс", Cells: []any{0, -1, 0, 1, 2, 3, "", "", "", ""}, Marked: []int{5}, Pointers: &sets.Pointers{{Name: "сейчас", Cell: 5}}},
						}},
						{Caption: "Позиция 6: баланс 4 впервые, запоминаем позицию 6. Лучший 2.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{0, 1, 1, 1, 1, 1, 0, 0, 0}, Marked: []int{5}},
							{Label: "баланс", Cells: []any{0, -1, 0, 1, 2, 3, 4, "", "", ""}, Marked: []int{6}, Pointers: &sets.Pointers{{Name: "сейчас", Cell: 6}}},
						}},
						{Caption: "Позиция 7: баланс 3 уже был на позиции 5. Длина 7 − 5 = 2, лучший 2.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{0, 1, 1, 1, 1, 1, 0, 0, 0}, Marked: []int{6}, Window: &[2]int{5, 6}},
							{Label: "баланс", Cells: []any{0, -1, 0, 1, 2, 3, 4, 3, "", ""}, Marked: []int{7}, Pointers: &sets.Pointers{{Name: "первый", Cell: 5}, {Name: "сейчас", Cell: 7}}},
						}},
						{Caption: "Позиция 8: баланс 2 уже был на позиции 4. Длина 8 − 4 = 4, лучший 4.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{0, 1, 1, 1, 1, 1, 0, 0, 0}, Marked: []int{7}, Window: &[2]int{4, 7}},
							{Label: "баланс", Cells: []any{0, -1, 0, 1, 2, 3, 4, 3, 2, ""}, Marked: []int{8}, Pointers: &sets.Pointers{{Name: "первый", Cell: 4}, {Name: "сейчас", Cell: 8}}},
						}},
						{Caption: "Позиция 9: баланс 1 уже был на позиции 3. Длина 9 − 3 = 6, лучший 6. Итог 6: 9 шагов, в first 6 ключей.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{0, 1, 1, 1, 1, 1, 0, 0, 0}, Marked: []int{8}, Window: &[2]int{3, 8}},
							{Label: "баланс", Cells: []any{0, -1, 0, 1, 2, 3, 4, 3, 2, 1}, Marked: []int{9}, Pointers: &sets.Pointers{{Name: "первый", Cell: 3}, {Name: "сейчас", Cell: 9}}},
						}},
					},
				},
			},
		},
		{
			Title:         "Difference Array",
			Summary:       "Difference Array прибавляет число ко всему отрезку двумя изменениями, а одна Prefix Sum в конце восстанавливает все значения. Вы считаете население по годам и места на рейсах, проверяете, сколько рецептов покрывают температуру, и применяете Difference Array два раза подряд.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "prefix-sums", Chapter: 1}},
			Lesson:        lesson3,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/maximum-population-year/",
					Number:     number(1854),
					Title:      "Maximum Population Year",
					Difficulty: "easy",
					Topics:     []string{"Array", "Counting", "Prefix Sum"},
					Note:       "Difference Array по годам: d[birth - 1950] += 1, d[death - 1950] -= 1, год смерти не считаем. n - число людей, Y = 101 год. Время: O(n + Y). Память: O(Y) для d, ответ одно число. Для [[1950, 1961], [1960, 1971], [1970, 1981]]: население 2 впервые в 1960. Проверка каждого года по всем людям стоит O(n · Y); при этих ограничениях она тоже быстрая.",
					Statement: `<p>Дан двумерный Array целых чисел <code>logs</code>. Каждый элемент <code>logs[i] = [birth<sub>i</sub>, death<sub>i</sub>]</code> задаёт год рождения и год смерти <code>i</code>-го человека.</p><p><strong>Население</strong> года <code>x</code> это число людей, которые жили в этом году. <code>i</code>-го человека считают в населении года <code>x</code>, если <code>x</code> лежит в отрезке <code>[birth<sub>i</sub>, death<sub>i</sub> − 1]</code> <strong>включительно</strong>. Обратите внимание: человека <strong>не</strong> считают в году его смерти.</p><p>Верните <em><strong>самый ранний</strong> год с <strong>наибольшим населением</strong></em>.</p><p>Метод класса <code>Solution</code>: <code>def maximumPopulation(self, logs: list[list[int]]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> logs = [[1993,1999],[2000,2010]]
<strong>Выход:</strong> 1993
<strong>Пояснение:</strong> Наибольшее население равно 1, и 1993 это самый ранний год с таким населением.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> logs = [[1950,1961],[1960,1971],[1970,1981]]
<strong>Выход:</strong> 1960
<strong>Пояснение:</strong>
Наибольшее население равно 2, так было в 1960 и в 1970 году.
Более ранний из этих двух годов 1960.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ logs.length ≤ 100</code></li><li><code>1950 ≤ birth<sub>i</sub> &lt; death<sub>i</sub> ≤ 2050</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "maximumPopulation"}, Cases: []sets.TestCase{
						{Input: "[[[1993,1999],[2000,2010]]]", Expected: text("1993")},
						{Input: "[[[1950,1961],[1960,1971],[1970,1981]]]", Expected: text("1960")},
						{Input: "[[[1950,2050]]]", Expected: text("1950")},
						{Input: "[[[2000,2001],[2001,2002]]]", Expected: text("2000")},
						{Input: "[[[2040,2050],[2045,2050],[2049,2050]]]", Expected: text("2049")},
						{Input: "[[[1980,1990],[1985,1995],[1985,1987],[1990,2000]]]", Expected: text("1985")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/corporate-flight-bookings/",
					Number:     number(1109),
					Title:      "Corporate Flight Bookings",
					Difficulty: "medium",
					Topics:     []string{"Array", "Prefix Sum"},
					Note:       "Difference Array длины n + 1: d[first - 1] += seats, d[last] -= seats. n - число рейсов, m - число бронирований. Время: O(n + m): 2 изменения на бронирование и n сложений Prefix Sum. Память: O(n) для d, ответ O(n). Для первого примера d = [10, 45, −10, −20, 0, −25]. Цикл по всем рейсам каждого бронирования стоит O(n · m), до 4 · 10⁸ прибавлений.",
					Statement: `<p>Есть <code>n</code> рейсов, они пронумерованы от <code>1</code> до <code>n</code>.</p><p>Дан Array бронирований <code>bookings</code>, где <code>bookings[i] = [first<sub>i</sub>, last<sub>i</sub>, seats<sub>i</sub>]</code> означает бронирование рейсов с <code>first<sub>i</sub></code> по <code>last<sub>i</sub></code> (<strong>включительно</strong>): на <strong>каждом рейсе</strong> этого отрезка забронировано <code>seats<sub>i</sub></code> мест.</p><p>Верните <em>Array</em> <code>answer</code> <em>длины</em> <code>n</code><em>, где</em> <code>answer[i]</code> <em>это общее число мест, забронированных на рейс</em> <code>i</code>.</p><p>Метод класса <code>Solution</code>: <code>def corpFlightBookings(self, bookings: list[list[int]], n: int) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> bookings = [[1,2,10],[2,3,20],[2,5,25]], n = 5
<strong>Выход:</strong> [10,55,45,25,25]
<strong>Пояснение:</strong>
Номера рейсов:    1   2   3   4   5
Бронирование 1:  10  10
Бронирование 2:      20  20
Бронирование 3:      25  25  25  25
Всего мест:      10  55  45  25  25
Поэтому answer = [10,55,45,25,25]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> bookings = [[1,2,10],[2,2,15]], n = 2
<strong>Выход:</strong> [10,25]
<strong>Пояснение:</strong>
Номера рейсов:    1   2
Бронирование 1:  10  10
Бронирование 2:      15
Всего мест:      10  25
Поэтому answer = [10,25]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 2 · 10<sup>4</sup></code></li><li><code>1 ≤ bookings.length ≤ 2 · 10<sup>4</sup></code></li><li><code>bookings[i].length == 3</code></li><li><code>1 ≤ first<sub>i</sub> ≤ last<sub>i</sub> ≤ n</code></li><li><code>1 ≤ seats<sub>i</sub> ≤ 10<sup>4</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "corpFlightBookings"}, Cases: []sets.TestCase{
						{Input: "[[[1,2,10],[2,3,20],[2,5,25]],5]", Expected: text("[10,55,45,25,25]")},
						{Input: "[[[1,2,10],[2,2,15]],2]", Expected: text("[10,25]")},
						{Input: "[[[1,1,7]],1]", Expected: text("[7]")},
						{Input: "[[[3,3,5],[1,3,2]],4]", Expected: text("[2,2,7,0]")},
						{Input: "[[[1,5,10000],[5,5,10000]],5]", Expected: text("[10000,10000,10000,10000,20000]")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/816/B",
					Title:      "Karen and Coffee",
					Difficulty: "medium",
					Topics:     []string{"Array", "Prefix Sum"},
					Note:       "Codeforces, рейтинг 1400. Задача сложнее других задач главы, кроме Codeforces 295A. Difference Array даёт число рецептов для каждой температуры. Затем 1 для температуры с числом не меньше k, 0 для остальных, и Prefix Sum по этим числам. T = 200 000 температур, n рецептов, q вопросов. Время: O(n + T + q). Память: O(T) для d и префиксов, ответ q чисел. В первом примере подходят 92, 93, 94 и 97. Подсчёт по каждой температуре каждого вопроса стоит O(q · T).",
					Statement: `<p>Чтобы не спать и быть внимательной на уроках, Карен нужен кофе!</p><p>Карен знает толк в кофе и хочет узнать лучшую температуру, чтобы заварить идеальную чашку. Она прочитала несколько книг рецептов, в том числе всеми признанную «The Art of the Covfefe».</p><p>Карен знает <code>n</code> рецептов кофе. <code>i</code>-й рецепт советует заваривать кофе при температуре от <code>l<sub>i</sub></code> до <code>r<sub>i</sub></code> градусов включительно: так получится лучший вкус.</p><p>Карен считает температуру допустимой, если её рекомендуют не меньше <code>k</code> рецептов.</p><p>Карен часто меняет решения, поэтому она задаёт <code>q</code> вопросов. В каждом вопросе она хочет готовить кофе только при температуре от <code>a</code> до <code>b</code> градусов включительно. Скажите ей, сколько допустимых целых температур лежит в этом отрезке.</p><h3>Входные данные</h3><p>В первой строке записаны три целых числа <code>n</code>, <code>k</code> (<code>1 ≤ k ≤ n ≤ 200000</code>) и <code>q</code> (<code>1 ≤ q ≤ 200000</code>): число рецептов, наименьшее число рецептов, которые должны рекомендовать температуру, чтобы она была допустимой, и число вопросов Карен.</p><p>Следующие <code>n</code> строк описывают рецепты. <code>i</code>-я из этих строк содержит два целых числа <code>l<sub>i</sub></code> и <code>r<sub>i</sub></code> (<code>1 ≤ l<sub>i</sub> ≤ r<sub>i</sub> ≤ 200000</code>): <code>i</code>-й рецепт советует заваривать кофе при температуре от <code>l<sub>i</sub></code> до <code>r<sub>i</sub></code> градусов включительно.</p><p>Следующие <code>q</code> строк описывают вопросы. Каждая из них содержит два целых числа <code>a</code> и <code>b</code> (<code>1 ≤ a ≤ b ≤ 200000</code>): Карен хочет знать число допустимых целых температур от <code>a</code> до <code>b</code> градусов включительно.</p><h3>Выходные данные</h3><p>Для каждого вопроса выведите одно целое число в отдельной строке: число допустимых целых температур от <code>a</code> до <code>b</code> градусов включительно.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3 2 4
91 94
92 97
97 99
92 94
93 97
95 96
90 100</pre><p><strong>Выходные данные:</strong></p><pre>3
3
0
4</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>2 1 1
1 1
200000 200000
90 100</pre><p><strong>Выходные данные:</strong></p><pre>0</pre><h3>Примечание</h3><p>В первом примере Карен знает 3 рецепта.</p><ol><li>Первый советует заваривать кофе при температуре от 91 до 94 градусов включительно.</li><li>Второй советует заваривать кофе при температуре от 92 до 97 градусов включительно.</li><li>Третий советует заваривать кофе при температуре от 97 до 99 градусов включительно.</li></ol><p>Температура допустима, если её рекомендуют не меньше 2 рецептов.</p><p>Карен задаёт 4 вопроса.</p><p>В первом вопросе она хочет знать число допустимых целых температур от 92 до 94 градусов включительно. Их 3: температуры 92, 93 и 94 градуса допустимы.</p><p>Во втором вопросе она хочет знать число допустимых целых температур от 93 до 97 градусов включительно. Их 3: температуры 93, 94 и 97 градусов допустимы.</p><p>В третьем вопросе она хочет знать число допустимых целых температур от 95 до 96 градусов включительно. Таких температур нет.</p><p>В последнем вопросе она хочет знать число допустимых целых температур от 90 до 100 градусов включительно. Их 4: температуры 92, 93, 94 и 97 градусов допустимы.</p><p>Во втором примере Карен знает 2 рецепта.</p><ol><li>Первый, «wikiHow to make Cold Brew Coffee», советует заваривать кофе ровно при 1 градусе.</li><li>Второй, «What good is coffee that isn't brewed at at least 36.3306 times the temperature of the surface of the sun?», советует заваривать кофе ровно при 200000 градусах.</li></ol><p>Температура допустима, если её рекомендует хотя бы 1 рецепт.</p><p>В первом и единственном вопросе она хочет знать число допустимых целых температур, которые на самом деле разумны. Таких температур нет.</p><h3>Ограничения</h3><ul><li><code>1 ≤ k ≤ n ≤ 200000</code></li><li><code>1 ≤ q ≤ 200000</code></li><li><code>1 ≤ l<sub>i</sub> ≤ r<sub>i</sub> ≤ 200000</code></li><li><code>1 ≤ a ≤ b ≤ 200000</code></li><li>Ограничение по времени: 2,5 секунды на тест.</li><li>Ограничение по памяти: 512 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `3 2 4
91 94
92 97
97 99
92 94
93 97
95 96
90 100
`, Expected: text(`3
3
0
4
`)},
						{Input: `2 1 1
1 1
200000 200000
90 100
`, Expected: text(`0
`)},
						{Input: `1 1 1
1 200000
1 200000
`, Expected: text(`200000
`)},
						{Input: `3 3 2
1 10
5 6
6 20
1 20
6 6
`, Expected: text(`1
1
`)},
						{Input: `2 2 2
199999 200000
200000 200000
1 200000
199999 199999
`, Expected: text(`1
0
`)},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/295/A",
					Title:      "Greg and Array",
					Difficulty: "medium",
					Topics:     []string{"Array", "Prefix Sum"},
					Note:       "Codeforces, рейтинг 1400. Задача сложнее других задач главы, кроме Codeforces 816B. Первый Difference Array по номерам операций считает cnt[i], сколько запросов применяют операцию i. Второй прибавляет d · cnt[i] на [l, r] этой операции. n, m и k - размеры входа. Время: O(n + m + k). Память: O(n + m) для двух списков разностей, ответ n чисел. Для первого примера cnt = [2, 3, 2], ответ 9 18 17. Прямое применение операций стоит O(k · m · n) в худшем случае.",
					Statement: `<p>У Грега есть Array <code>a = a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> и <code>m</code> операций. Каждая операция имеет вид <code>l<sub>i</sub>, r<sub>i</sub>, d<sub>i</sub></code> (<code>1 ≤ l<sub>i</sub> ≤ r<sub>i</sub> ≤ n</code>). Применить операцию <code>i</code> к Array значит увеличить все элементы Array с номерами <code>l<sub>i</sub>, l<sub>i</sub> + 1, ..., r<sub>i</sub></code> на значение <code>d<sub>i</sub></code>.</p><p>Грег записал на листке бумаги <code>k</code> запросов. Каждый запрос имеет вид <code>x<sub>i</sub>, y<sub>i</sub></code> (<code>1 ≤ x<sub>i</sub> ≤ y<sub>i</sub> ≤ m</code>). Это значит, что к Array нужно применить операции с номерами <code>x<sub>i</sub>, x<sub>i</sub> + 1, ..., y<sub>i</sub></code>.</p><p>Теперь Грегу интересно, каким будет Array <code>a</code> после выполнения всех запросов. Помогите Грегу.</p><h3>Входные данные</h3><p>В первой строке записаны целые числа <code>n</code>, <code>m</code>, <code>k</code> (<code>1 ≤ n, m, k ≤ 10<sup>5</sup></code>). Во второй строке записаны <code>n</code> целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> (<code>0 ≤ a<sub>i</sub> ≤ 10<sup>5</sup></code>): начальный Array.</p><p>Следующие <code>m</code> строк содержат операции. Операция с номером <code>i</code> записана тремя целыми числами <code>l<sub>i</sub>, r<sub>i</sub>, d<sub>i</sub></code> (<code>1 ≤ l<sub>i</sub> ≤ r<sub>i</sub> ≤ n</code>), (<code>0 ≤ d<sub>i</sub> ≤ 10<sup>5</sup></code>).</p><p>Следующие <code>k</code> строк содержат запросы. Запрос с номером <code>i</code> записан двумя целыми числами <code>x<sub>i</sub>, y<sub>i</sub></code> (<code>1 ≤ x<sub>i</sub> ≤ y<sub>i</sub> ≤ m</code>).</p><p>Числа в строках разделены одиночными пробелами.</p><h3>Выходные данные</h3><p>В одной строке выведите <code>n</code> целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code>: Array после выполнения всех запросов. Разделяйте выведенные числа пробелами.</p><p>Не используйте <code>%lld</code> для чтения и записи 64-битных целых чисел в C++. Лучше использовать <code>cin</code> и <code>cout</code> или <code>%I64d</code>.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3 3 3
1 2 3
1 2 1
1 3 2
2 3 4
1 2
1 3
2 3</pre><p><strong>Выходные данные:</strong></p><pre>9 18 17</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>1 1 1
1
1 1 1
1 1</pre><p><strong>Выходные данные:</strong></p><pre>2</pre><h3>Пример 3</h3><p><strong>Входные данные:</strong></p><pre>4 3 6
1 2 3 4
1 2 1
2 3 2
3 4 4
1 2
1 3
2 3
1 2
1 3
2 3</pre><p><strong>Выходные данные:</strong></p><pre>5 18 31 20</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n, m, k ≤ 10<sup>5</sup></code></li><li><code>0 ≤ a<sub>i</sub> ≤ 10<sup>5</sup></code></li><li><code>1 ≤ l<sub>i</sub> ≤ r<sub>i</sub> ≤ n</code>, <code>0 ≤ d<sub>i</sub> ≤ 10<sup>5</sup></code></li><li><code>1 ≤ x<sub>i</sub> ≤ y<sub>i</sub> ≤ m</code></li><li>Ограничение по времени: 1,5 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `3 3 3
1 2 3
1 2 1
1 3 2
2 3 4
1 2
1 3
2 3
`, Expected: text(`9 18 17
`)},
						{Input: `1 1 1
1
1 1 1
1 1
`, Expected: text(`2
`)},
						{Input: `4 3 6
1 2 3 4
1 2 1
2 3 2
3 4 4
1 2
1 3
2 3
1 2
1 3
2 3
`, Expected: text(`5 18 31 20
`)},
						{Input: `2 1 1
5 6
1 2 0
1 1
`, Expected: text(`5 6
`)},
						{Input: `2 2 3
0 0
1 1 100000
2 2 100000
1 2
1 2
2 2
`, Expected: text(`200000 300000
`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:       "ps3-marks",
					Type:     "code",
					Prompt:   "Array a из n = 5 нулей (номера с 0). Ученик хочет прибавить 4 ко всем элементам отрезка a[1..3], но поставил вторую отметку в d[3] вместо d[r + 1]. Что напечатает код?",
					Language: "python",
					Code: `d = [0] * 6
d[1] += 4
d[3] -= 4
a = []
s = 0
for i in range(5):
    s += d[i]
    a.append(s)
print(a)`,
					Options: []string{"[0, 4, 4, 4, 0]", "[0, 4, 4, 0, 0]", "[0, 4, 4, -4, 0]", "[4, 4, 4, 0, 0]"},
					Answer:  1,
					Explain: "1. После отметок d = [0, 4, 0, −4, 0, 0]. 2. При восстановлении префиксной суммой s += d[i]: на i = 0 получаем 0; на i = 1 получаем 4; на i = 2 получаем 4 + 0 = 4. 3. На i = 3 вычитание d[3] = −4 отменяет +4 прямо на месте 3: s становится 4 − 4 = 0, затем на i = 4 тоже 0. 4. Код напечатает [0, 4, 4, 0, 0]: элемент a[3] потерял прибавку, потому что минус ставится сразу после конца отрезка, в d[4].",
					OptionExplains: []string{
						"[0, 4, 4, 4, 0] получилось бы с отметкой d[4] -= 4. При d[3] -= 4 сам элемент a[3] уже включает отметку −4 и остаётся нулём.",
						"",
						"Число −4 стоит в самом d[3], но a[3] равно накопленной сумме d[0] + d[1] + d[2] + d[3] = 0 + 4 + 0 − 4 = 0.",
						"[4, 4, 4, 0, 0] получается, если сдвинуть обе отметки на 0..2 (d[0] += 4, d[3] -= 4).",
					},
				},
				{
					ID:       "ps3-size",
					Type:     "code",
					Prompt:   "При n = 5 и списке операций ops = [(1, 2, 3), (2, 4, 7)] в 0-индексации ученик создал d размера n вместо n + 1. Что произойдёт при запуске?",
					Language: "python",
					Code: `n = 5
ops = [(1, 2, 3), (2, 4, 7)]
d = [0] * n
for l, r, v in ops:
    d[l] += v
    d[r + 1] -= v`,
					Options: []string{
						"IndexError на операции (2, 4, 7): обращение к d[5] при длине списка 5",
						"Код не упадёт, но на элементе a[4] прибавка 7 обнулится",
						"IndexError уже на первой операции (1, 2, 3) при обращении к d[3]",
						"Ошибки не будет, потому что d[5] в ответе не используется",
					},
					Answer:  0,
					Explain: "1. Список d = [0] * 5 имеет только индексы 0, 1, 2, 3 и 4. 2. Первая операция (1, 2, 3) пишет в d[1] и d[3]: оба индекса существуют. 3. Вторая операция заканчивается в последнем элементе r = 4 = n − 1, поэтому d[r + 1] обращается к d[5]. 4. Индекса 5 в списке длины 5 нет, программа падает с IndexError. Чтобы закрывать отрезки до n − 1, нужен размер n + 1.",
					OptionExplains: []string{
						"",
						"Python не игнорирует выход за правую границу списка и не записывает в d[4]: обращение d[5] -= 7 сразу вызывает IndexError.",
						"На первой операции r = 2, значит r + 1 = 3 < 5: элемент d[3] существует в списке длины 5.",
						"Элемент d[5] действительно не входит в сумму a[0..4], но цикл всё равно пытается выполнить запись d[5] -= 7 и падает без шестой ячейки.",
					},
				},
				{
					ID:      "ps3-restore",
					Type:    "short",
					Prompt:  "Начальный Array a состоит из n = 6 нулей (номера с 0). После всех прибавлений получился Difference Array d = [3, −1, 4, −3, 2, −2, −3]. Чему равно a[4]?",
					Answer:  "5",
					Explain: "1. Значение a[i] после всех операций равно префиксной сумме d[0] + d[1] + ... + d[i], включая сам элемент d[i]. 2. Сложим первые 5 элементов d (от индекса 0 до индекса 4): a[0] = 3, a[1] = 3 − 1 = 2, a[2] = 2 + 4 = 6, a[3] = 6 − 3 = 3, a[4] = 3 + 2 = 5. 3. Последнее число d[6] = −3 стоит за границей a и закрывает отрезки, заканчивающиеся на индексе 5.",
					CommonMistakes: map[string]string{
						"2":  "2 это само значение d[4] (разность a[4] − a[3]), а не восстановленное значение a[4] = d[0] + ... + d[4].",
						"3":  "3 это значение a[3] (если остановиться раньше, приняв a[4] за четвёртый элемент в 1-индексации) или a[5] = 5 − 2 = 3.",
						"0":  "0 получается, если сложить все элементы d до d[6] включительно: положительные и отрицательные отметки в сумме дают 0.",
						"-2": "−2 это само значение d[5], стоящее после индекса 4.",
					},
					WrongHint: "Восстановите a[4] как сумму d[0] + d[1] + d[2] + d[3] + d[4], учитывая знак каждого слагаемого.",
				},
				{
					ID:       "ps3-rebuild",
					Type:     "code",
					Prompt:   "Для n = 2 · 10⁴ элементов и m = 2 · 10⁴ операций прибавления (как в LeetCode 1109) цикл восстановления a поставили внутрь цикла операций вместо одного прохода в конце. Что пойдёт не так?",
					Language: "python",
					Code: `d = [0] * (n + 1)
a = [0] * n
for l, r, v in ops:
    d[l] += v
    d[r + 1] -= v
    s = 0
    for i in range(n):
        s += d[i]
        a[i] = s`,
					Options: []string{
						"Повторная запись a[i] = s исказит итоговый Array, сложив старые операции несколько раз",
						"Отметка d[r + 1] -= v сломает префиксные суммы на следующих операциях",
						"Время вырастет с O(m + n) до O(m · n) = 4 · 10⁸ шагов, код не уложится по времени",
						"Список a длины n упадёт с IndexError, так как не хватает ячейки n",
					},
					Answer:  2,
					Explain: "1. Внутри цикла для каждой из m операций выполняется полный проход по всем n элементам d: всего m · n = 20 000 · 20 000 = 4 · 10⁸ сложений. 2. При скорости Python ~10⁷ шагов в секунду это около 40 с при лимите 3 с. 3. При этом итоговый ответ получился бы верным (a[i] = s просто перезаписывает значения), но лишние пересчёты убивают смысл Difference Array. 4. Нужно сделать все 2m отметок и один раз восстановить a в конце за O(m + n) = 60 000 действий.",
					OptionExplains: []string{
						"Операция a[i] = s (а не +=) каждый раз заново перезаписывает a свежей префиксной суммой от d, поэтому ответ в конце был бы верным, но слишком медленным.",
						"Обе отметки в d независимы и не портятся от чтения d в цикле восстановления.",
						"",
						"Цикл восстановления идёт по range(n), то есть по индексам 0..n − 1, и к d[n] не обращается.",
					},
				},
				{
					ID:       "ps3-death",
					Type:     "code",
					Prompt:   "LeetCode 1854: человек жив в [birth, death − 1], нужен самый ранний год с наибольшим населением. В условии выбора лучшего года написали s >= best вместо s > best. Что напечатает код для входа [[1950, 1960], [1960, 1970], [1965, 1975]]?",
					Language: "python",
					Code: `logs = [[1950, 1960], [1960, 1970], [1965, 1975]]
d = [0] * 101
for b, e in logs:
    d[b - 1950] += 1
    d[e - 1950] -= 1
best = s = 0
year = 1950
for i in range(101):
    s += d[i]
    if s >= best:
        best, year = s, 1950 + i
print(year, best)`,
					Options: []string{"1965 2", "1960 2", "1970 2", "1969 2"},
					Answer:  3,
					Explain: "1. Население по годам: в 1950..1959 жив первый человек (1), в 1960..1964 только второй (1, так как первый умер в 1960), в 1965..1969 живут второй и третий (2), в 1970..1974 только третий (1), с 1975 никого (0). 2. Наибольшее население равно 2 в годы 1965, 1966, 1967, 1968 и 1969. 3. Из-за нестрогого знака >= переменная year обновляется в каждом году, где s == best == 2. 4. Последний такой год 1969, поэтому код напечатает 1969 2 вместо верного самого раннего 1965 2.",
					OptionExplains: []string{
						"1965 2 это верный ответ задачи при строгом s > best, но при s >= best равенство 2 >= 2 обновляет year и в 1966, 1967, 1968 и 1969 годах.",
						"В 1960 году первый человек уже умер (−1 в d[1960 − 1950]), а второй родился (+1), поэтому население в 1960 году равно 1, а не 2.",
						"В 1970 году второй человек уже умер (отметка −1 в 1970), остаётся только третий человек и население падает до 1.",
						"",
					},
				},
				{
					ID:      "ps3-coffee",
					Type:    "short",
					Prompt:  "Codeforces 816B: три рецепта советуют температуры [1, 4], [2, 5] и [4, 6]. Температура допустима, если её рекомендуют не меньше k = 2 рецептов. Сколько допустимых целых температур лежит на отрезке [3, 6]?",
					Answer:  "3",
					Explain: "1. Считаем, сколько рецептов покрывает каждую температуру от 1 до 6 через Difference Array: 1 → 1, 2 → 2, 3 → 2, 4 → 3, 5 → 2, 6 → 1. 2. Условию не меньше k = 2 удовлетворяют температуры 2, 3, 4 и 5 (отметим их как 1, остальные как 0). 3. На отрезке [3, 6] лежат 3 допустимые температуры: 3, 4 и 5. (Для q вопросов по ним строят вторую Prefix Sum c и берут c[6] − c[2].)",
					CommonMistakes: map[string]string{
						"4": "4 это число допустимых температур на всём диапазоне [1, 6] (2, 3, 4, 5), но вопрос спрашивает только про отрезок [3, 6], куда температура 2 не входит.",
						"1": "1 получается при проверке строго > k вместо ≥ k: ровно больше 2 рецептов только у температуры 4.",
						"8": "8 = 2 + 3 + 2 + 1 это сумма количеств рецептов на [3, 6]: пропустили шаг перевода покрытий в 0 и 1 перед второй Prefix Sum.",
						"2": "2 бывает, если забыть одну из границ отрезка (например, взять c[6] − c[3] вместо c[6] − c[2], потеряв температуру 3).",
					},
					WrongHint: "Сначала найдите число рецептов для каждой температуры от 1 до 6, затем замените числа ≥ 2 на 1 (остальные на 0) и сложите единицы на отрезке [3, 6].",
				},
				{
					ID:     "ps3-greg",
					Type:   "choice",
					Prompt: "Codeforces 295A: дано n ≤ 10⁵ чисел, m ≤ 10⁵ операций (l, r, d) и k ≤ 10⁵ запросов [x, y]. Через первый Difference Array мы уже нашли cnt[i] (сколько раз применяется операция i). Как применить все операции к Array a за O(n + m)?",
					Options: []string{
						"Для каждой операции i выполнить вложенный цикл из cnt[i] итераций с отметками +d и −d",
						"Поставить во второй Difference Array ad отметки +d · cnt[i] в l − 1 и −d · cnt[i] в r, затем сделать одну Prefix Sum",
						"Умножить каждый элемент исходного Array a на число применений и сложить с d",
						"Сложить все cnt[i] в одно число total_cnt и прибавить d · total_cnt ко всему Array a",
					},
					Answer:  1,
					Explain: "1. Все действия задачи являются прибавлениями, поэтому их порядок не важен. 2. Если операция i прибавляет d на отрезке [l, r] ровно cnt[i] раз, её суммарный вклад в каждую точку этого отрезка равен d · cnt[i]. 3. Поэтому достаточно один раз поставить отметки +d · cnt[i] в ad[l − 1] и −d · cnt[i] в ad[r] (всего 2m отметок) и одной Prefix Sum получить итоговые прибавки для a. 4. Повторный запуск цикла из cnt[i] шагов сделал бы до k · m = 10¹⁰ операций и не уложился по времени.",
					OptionExplains: []string{
						"Если каждый из 10⁵ запросов применяет до 10⁵ операций, сумма cnt[i] достигает 10¹⁰, и цикл по cnt[i] получит превышение времени.",
						"",
						"Исходный Array a не умножается на число операций: каждая операция лишь прибавляет своё d к элементам отрезка [l, r].",
						"У разных операций свои отрезки [l, r] и свои значения d, поэтому смешивать их в одно общее число нельзя.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Difference Array", URL: "https://peltorator.org/posts/prefix_sums/#разностный-массив", Source: "peltorator"},
				{Title: "Спортивное программирование: глава о Difference Array", URL: "https://peltorator.ru/cp_book.pdf#page=19", Source: "peltorator, книга"},
				{Title: "Difference Arrays", URL: "https://usaco.guide/silver/more-prefix-sums#difference-arrays", Source: "USACO Guide (англ.)"},
				{Title: "Difference Array", URL: "https://labuladong.online/en/algo/data-structure/diff-array/", Source: "labuladong (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "ps3-marks",
					Title: "Difference Array: n = 6, три прибавления",
					Frames: []sets.FigureFrame{
						{Caption: "n = 6, d длины n + 1 = 7, все нули. Три прибавления: +2 на [1, 3], +5 на [2, 5], +1 на [0, 0].", Rows: []sets.FigureRow{
							{Label: "d", Cells: []any{0, 0, 0, 0, 0, 0, 0}},
							{Label: "a", Cells: []any{"", "", "", "", "", ""}},
						}},
						{Caption: "+2 на [1, 3]: d[1] += 2, d[4] -= 2. Два изменения вместо 3 прибавлений.", Rows: []sets.FigureRow{
							{Label: "d", Cells: []any{0, 2, 0, 0, -2, 0, 0}, Marked: []int{1, 4}},
							{Label: "a", Cells: []any{"", "", "", "", "", ""}, Window: &[2]int{1, 3}},
						}},
						{Caption: "+5 на [2, 5]: d[2] += 5, d[6] -= 5. Два изменения вместо 4 прибавлений.", Rows: []sets.FigureRow{
							{Label: "d", Cells: []any{0, 2, 5, 0, -2, 0, -5}, Marked: []int{2, 6}},
							{Label: "a", Cells: []any{"", "", "", "", "", ""}, Window: &[2]int{2, 5}},
						}},
						{Caption: "+1 на [0, 0]: d[0] += 1, d[1] -= 1. Два изменения вместо одного прибавления.", Rows: []sets.FigureRow{
							{Label: "d", Cells: []any{1, 1, 5, 0, -2, 0, -5}, Marked: []int{0, 1}},
							{Label: "a", Cells: []any{"", "", "", "", "", ""}, Window: &[2]int{0, 0}},
						}},
						{Caption: "Prefix Sum по d даёт a = [1, 2, 7, 7, 5, 5]. Всего 6 изменений d и 6 сложений; прямой цикл сделал бы 3 + 4 + 1 = 8 прибавлений.", Rows: []sets.FigureRow{
							{Label: "d", Cells: []any{1, 1, 5, 0, -2, 0, -5}, Dimmed: []int{6}},
							{Label: "a", Cells: []any{1, 2, 7, 7, 5, 5}, Marked: []int{0, 1, 2, 3, 4, 5}},
						}},
					},
				},
				{
					ID:    "ps3-coffee",
					Title: "Karen and Coffee: k = 2, температуры 90..100",
					Frames: []sets.FigureFrame{
						{Caption: "Рецепты [91, 94], [92, 97], [97, 99]: d[l] += 1, d[r + 1] -= 1. Отметка d[100] от [97, 99] видна в последней клетке.", Rows: []sets.FigureRow{
							{Label: "°C", Cells: []any{90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100}},
							{Label: "d", Cells: []any{0, 1, 1, 0, 0, -1, 0, 1, -1, 0, -1}, Marked: []int{1, 2, 5, 7, 8, 10}},
						}},
						{Caption: "Prefix Sum по d: число рецептов для каждой температуры. Пик 2.", Rows: []sets.FigureRow{
							{Label: "°C", Cells: []any{90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100}},
							{Label: "d", Cells: []any{0, 1, 1, 0, 0, -1, 0, 1, -1, 0, -1}},
							{Label: "рецептов", Cells: []any{0, 1, 2, 2, 2, 1, 1, 2, 1, 1, 0}, Marked: []int{2, 3, 4, 7}},
						}},
						{Caption: "k = 2: подходят 92, 93, 94 и 97. Ставим 1 для подходящей температуры.", Rows: []sets.FigureRow{
							{Label: "°C", Cells: []any{90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100}},
							{Label: "рецептов", Cells: []any{0, 1, 2, 2, 2, 1, 1, 2, 1, 1, 0}},
							{Label: "подходит", Cells: []any{0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 0}, Marked: []int{2, 3, 4, 7}},
						}},
						{Caption: "Вторая Prefix Sum по числам 0 и 1. Вопрос [93, 97]: c[97] − c[92] = 4 − 1 = 3.", Rows: []sets.FigureRow{
							{Label: "°C", Cells: []any{90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100}},
							{Label: "подходит", Cells: []any{0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 0}, Window: &[2]int{3, 7}},
							{Label: "c", Cells: []any{0, 0, 1, 2, 3, 3, 3, 4, 4, 4, 4}, Marked: []int{2, 7}, Pointers: &sets.Pointers{{Name: "c[a − 1]", Cell: 2}, {Name: "c[b]", Cell: 7}}},
						}},
					},
				},
				{
					ID:    "ps3-greg",
					Title: "Greg and Array: два Difference Array",
					Frames: []sets.FigureFrame{
						{Caption: "Запросы [1, 2], [1, 3], [2, 3] по номерам операций: Difference Array cd длины m + 1 = 4. Prefix Sum даёт cnt = [2, 3, 2].", Rows: []sets.FigureRow{
							{Label: "cd", Cells: []any{2, 1, -1, -2}, Marked: []int{0, 1, 2, 3}},
							{Label: "cnt", Cells: []any{2, 3, 2}, Marked: []int{0, 1, 2}},
						}},
						{Caption: "Операция i прибавляет d · cnt[i]: 1 · 2 = 2 на [1, 2], 2 · 3 = 6 на [1, 3], 4 · 2 = 8 на [2, 3]. Второй Difference Array по номерам элементов.", Rows: []sets.FigureRow{
							{Label: "cnt", Cells: []any{2, 3, 2}},
							{Label: "d · cnt", Cells: []any{2, 6, 8}},
							{Label: "ad", Cells: []any{8, 8, -2, -14}, Marked: []int{0, 1, 2, 3}},
						}},
						{Caption: "Prefix Sum по ad даёт прибавки [8, 16, 14], ответ a = [9, 18, 17]. Всего 2k + 2m = 12 изменений, m + n = 6 сложений Prefix Sum и n = 3 прибавления к a.", Rows: []sets.FigureRow{
							{Label: "ad", Cells: []any{8, 8, -2, -14}, Dimmed: []int{3}},
							{Label: "прибавка", Cells: []any{8, 16, 14}},
							{Label: "a", Cells: []any{9, 18, 17}, Marked: []int{0, 1, 2}},
						}},
					},
				},
			},
		},
		{
			Title:         "Prefix Sum на Matrix",
			Summary:       "Двумерная Prefix Sum хранит суммы прямоугольников от левого верхнего угла, и сумма любого прямоугольника получается из четырёх чисел. Вы считаете суммы окон с обрезкой по краям, прибавляете 1 к прямоугольникам через двумерный Difference Array и отвечаете на запросы по таблице размеров.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 1}, {Set: "prefix-sums", Chapter: 1}},
			Lesson:        lesson4,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/image-smoother/",
					Number:     number(661),
					Title:      "Image Smoother",
					Difficulty: "easy",
					Topics:     []string{"Array", "Matrix", "Prefix Sum"},
					Note:       "Сумма окна 3 × 3 с обрезкой по краям: из двумерной Prefix Sum или прямым обходом до 9 клеток окна. Число клеток окна (r2 − r1 + 1)(c2 − c1 + 1), ответ sum // count. m × n - размер img. Время: O(mn). Память: O(mn) для P или O(1) при прямом обходе; ответ O(mn). Для клетки (0, 0) второго примера: 550 // 4 = 137.",
					Statement: `<p><strong>Сглаживание изображения</strong> это фильтр размера <code>3 × 3</code>. Его применяют к каждой клетке изображения: новое значение клетки равно среднему значению самой клетки и восьми клеток вокруг неё, округлённому вниз (floor). Это среднее девяти клеток окна 3 × 3. Если одной или нескольких клеток вокруг нет, их не учитывают в среднем: например, в окне у угла изображения есть только 4 клетки.</p><p>Дана Matrix целых чисел <code>img</code> размера <code>m × n</code>: оттенки серого цвета изображения. Верните <em>изображение после сглаживания каждой его клетки</em>.</p><p>Метод класса <code>Solution</code>: <code>def imageSmoother(self, img: list[list[int]]) -&gt; list[list[int]]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> img = [[1,1,1],[1,0,1],[1,1,1]]
<strong>Выход:</strong> [[0,0,0],[0,0,0],[0,0,0]]
<strong>Пояснение:</strong>
Для клеток (0,0), (0,2), (2,0), (2,2): floor(3/4) = floor(0.75) = 0
Для клеток (0,1), (1,0), (1,2), (2,1): floor(5/6) = floor(0.83333333) = 0
Для клетки (1,1): floor(8/9) = floor(0.88888889) = 0</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> img = [[100,200,100],[200,50,200],[100,200,100]]
<strong>Выход:</strong> [[137,141,137],[141,138,141],[137,141,137]]
<strong>Пояснение:</strong>
Для клеток (0,0), (0,2), (2,0), (2,2): floor((100+200+200+50)/4) = floor(137.5) = 137
Для клеток (0,1), (1,0), (1,2), (2,1): floor((200+200+50+200+100+100)/6) = floor(141.666667) = 141
Для клетки (1,1): floor((50+200+200+200+200+100+100+100+100)/9) = floor(138.888889) = 138</pre><h3>Ограничения</h3><ul><li><code>m == img.length</code></li><li><code>n == img[i].length</code></li><li><code>1 ≤ m, n ≤ 200</code></li><li><code>0 ≤ img[i][j] ≤ 255</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "imageSmoother"}, Cases: []sets.TestCase{
						{Input: "[[[1,1,1],[1,0,1],[1,1,1]]]", Expected: text("[[0,0,0],[0,0,0],[0,0,0]]")},
						{Input: "[[[100,200,100],[200,50,200],[100,200,100]]]", Expected: text("[[137,141,137],[141,138,141],[137,141,137]]")},
						{Input: "[[[7]]]", Expected: text("[[7]]")},
						{Input: "[[[1,2,3,4]]]", Expected: text("[[1,2,3,3]]")},
						{Input: "[[[255,0],[0,255]]]", Expected: text("[[127,127],[127,127]]")},
						{Input: "[[[0],[5],[10]]]", Expected: text("[[2],[5],[7]]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/matrix-block-sum/",
					Number:     number(1314),
					Title:      "Matrix Block Sum",
					Difficulty: "medium",
					Topics:     []string{"Array", "Matrix", "Prefix Sum"},
					Note:       "Двумерная Prefix Sum с нулевой строкой и столбцом. Для клетки (i, j): r1 = max(0, i − k), r2 = min(m − 1, i + k), так же для столбцов. m × n - размер mat. Время: O(mn): построение P и по 4 обращения на клетку. Память: O(mn) для P, ответ O(mn). Для первого примера answer[0][0] = 12. Brute Force складывает до min(m, 2k + 1) · min(n, 2k + 1) клеток на клетку ответа: при 100 × 100 и k = 100 это 10⁴ · 10⁴ = 10⁸ сложений.",
					Statement: `<p>Дана Matrix <code>mat</code> размера <code>m × n</code> и целое число <code>k</code>. Верните <em>Matrix</em> <code>answer</code>, <em>где каждое</em> <code>answer[i][j]</code> <em>это сумма всех элементов</em> <code>mat[r][c]</code>, <em>для которых</em>:</p><ul><li><code>i − k ≤ r ≤ i + k</code>,</li><li><code>j − k ≤ c ≤ j + k</code>, и</li><li><code>(r, c)</code> это допустимая позиция в Matrix.</li></ul><p>Метод класса <code>Solution</code>: <code>def matrixBlockSum(self, mat: list[list[int]], k: int) -&gt; list[list[int]]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> mat = [[1,2,3],[4,5,6],[7,8,9]], k = 1
<strong>Выход:</strong> [[12,21,16],[27,45,33],[24,39,28]]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> mat = [[1,2,3],[4,5,6],[7,8,9]], k = 2
<strong>Выход:</strong> [[45,45,45],[45,45,45],[45,45,45]]</pre><h3>Ограничения</h3><ul><li><code>m == mat.length</code></li><li><code>n == mat[i].length</code></li><li><code>1 ≤ m, n, k ≤ 100</code></li><li><code>1 ≤ mat[i][j] ≤ 100</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "matrixBlockSum"}, Cases: []sets.TestCase{
						{Input: "[[[1,2,3],[4,5,6],[7,8,9]],1]", Expected: text("[[12,21,16],[27,45,33],[24,39,28]]")},
						{Input: "[[[1,2,3],[4,5,6],[7,8,9]],2]", Expected: text("[[45,45,45],[45,45,45],[45,45,45]]")},
						{Input: "[[[5]],100]", Expected: text("[[5]]")},
						{Input: "[[[1,2,3,4]],1]", Expected: text("[[3,6,9,7]]")},
						{Input: "[[[1,1,1,1],[1,2,2,1],[1,1,1,1]],1]", Expected: text("[[5,8,8,5],[7,11,11,7],[5,8,8,5]]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/increment-submatrices-by-one/",
					Number:     number(2536),
					Title:      "Increment Submatrices by One",
					Difficulty: "medium",
					Topics:     []string{"Array", "Matrix", "Prefix Sum"},
					Note:       "Двумерный Difference Array размера (n + 1) × (n + 1): 4 изменения на запрос, затем Prefix Sum по строкам и по столбцам. n - размер Matrix, q - число запросов. Время: O(q + n²). Память: O(n²) для D, ответ n² чисел. Для первого примера ответ [[1, 1, 0], [1, 2, 1], [0, 1, 1]]. Прибавление по всем клеткам каждого запроса стоит O(q · n²) в худшем случае. Одна отметка в (r, c) после двух проходов меняет все клетки (i, j) с i ≥ r и j ≥ c.",
					Statement: `<p>Дано целое положительное число <code>n</code>. Сначала есть Matrix целых чисел <code>mat</code> размера <code>n × n</code> с <strong>номерами с 0</strong>, заполненная нулями.</p><p>Также дан двумерный Array целых чисел <code>queries</code>. Для каждого <code>queries[i] = [row1<sub>i</sub>, col1<sub>i</sub>, row2<sub>i</sub>, col2<sub>i</sub>]</code> выполните такую операцию:</p><ul><li>Прибавьте <code>1</code> к <strong>каждому элементу</strong> прямоугольной части Matrix с <strong>левым верхним</strong> углом <code>(row1<sub>i</sub>, col1<sub>i</sub>)</code> и <strong>правым нижним</strong> углом <code>(row2<sub>i</sub>, col2<sub>i</sub>)</code>. То есть прибавьте <code>1</code> к <code>mat[x][y]</code> для всех <code>row1<sub>i</sub> ≤ x ≤ row2<sub>i</sub></code> и <code>col1<sub>i</sub> ≤ y ≤ col2<sub>i</sub></code>.</li></ul><p>Верните <em>Matrix</em> <code>mat</code> <em>после выполнения всех запросов</em>.</p><p>Метод класса <code>Solution</code>: <code>def rangeAddQueries(self, n: int, queries: list[list[int]]) -&gt; list[list[int]]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 3, queries = [[1,1,2,2],[0,0,1,1]]
<strong>Выход:</strong> [[1,1,0],[1,2,1],[0,1,1]]
<strong>Пояснение:</strong> Matrix в начале [[0,0,0],[0,0,0],[0,0,0]], после первого запроса [[0,0,0],[0,1,1],[0,1,1]], после второго запроса [[1,1,0],[1,2,1],[0,1,1]].
- Первый запрос прибавляет 1 к каждому элементу прямоугольной части с левым верхним углом (1, 1) и правым нижним углом (2, 2).
- Второй запрос прибавляет 1 к каждому элементу прямоугольной части с левым верхним углом (0, 0) и правым нижним углом (1, 1).</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 2, queries = [[0,0,1,1]]
<strong>Выход:</strong> [[1,1],[1,1]]
<strong>Пояснение:</strong> Matrix в начале [[0,0],[0,0]], после первого запроса [[1,1],[1,1]].
- Первый запрос прибавляет 1 к каждому элементу Matrix.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 500</code></li><li><code>1 ≤ queries.length ≤ 10<sup>4</sup></code></li><li><code>0 ≤ row1<sub>i</sub> ≤ row2<sub>i</sub> &lt; n</code></li><li><code>0 ≤ col1<sub>i</sub> ≤ col2<sub>i</sub> &lt; n</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "rangeAddQueries"}, Cases: []sets.TestCase{
						{Input: "[3,[[1,1,2,2],[0,0,1,1]]]", Expected: text("[[1,1,0],[1,2,1],[0,1,1]]")},
						{Input: "[2,[[0,0,1,1]]]", Expected: text("[[1,1],[1,1]]")},
						{Input: "[1,[[0,0,0,0],[0,0,0,0]]]", Expected: text("[[2]]")},
						{Input: "[3,[[0,2,2,2],[2,0,2,2]]]", Expected: text("[[0,0,1],[0,0,1],[1,1,2]]")},
						{Input: "[4,[[1,1,2,2],[0,0,3,3],[2,2,2,2]]]", Expected: text("[[1,1,1,1],[1,2,2,1],[1,2,3,1],[1,1,1,1]]")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1722/E",
					Title:      "Counting Rectangles",
					Difficulty: "medium",
					Topics:     []string{"Matrix", "Prefix Sum"},
					Note:       "Codeforces, рейтинг 1600. Задача сложнее других задач главы. Таблица A[h][w] хранит сумму площадей прямоугольников h × w, P - двумерная Prefix Sum по A. Строгие неравенства дают строки h_s + 1..h_b − 1 и столбцы w_s + 1..w_b − 1. C = 1000. Время: O(C² + n + q) на набор, по всем наборам O(t · C² + Σn + Σq). Память: O(C²) для P, ответ q чисел. Стройте P один раз на набор, а не на запрос. В первом наборе подходит только 2 × 3, ответ 6. Проверка всех прямоугольников для каждого запроса стоит O(n · q).",
					Statement: `<p>У вас есть <code>n</code> прямоугольников, у <code>i</code>-го прямоугольника высота <code>h<sub>i</sub></code> и ширина <code>w<sub>i</sub></code>.</p><p>Вам задают <code>q</code> запросов вида <code>h<sub>s</sub> w<sub>s</sub> h<sub>b</sub> w<sub>b</sub></code>.</p><p>Для каждого запроса выведите общую площадь ваших прямоугольников, в которые помещается прямоугольник высоты <code>h<sub>s</sub></code> и ширины <code>w<sub>s</sub></code> и которые сами помещаются в прямоугольник высоты <code>h<sub>b</sub></code> и ширины <code>w<sub>b</sub></code>. Другими словами, выведите сумму <code>h<sub>i</sub> · w<sub>i</sub></code> по всем <code>i</code>, для которых <code>h<sub>s</sub> &lt; h<sub>i</sub> &lt; h<sub>b</sub></code> и <code>w<sub>s</sub> &lt; w<sub>i</sub> &lt; w<sub>b</sub></code>.</p><p>Обратите внимание: если у двух прямоугольников одинаковая высота или одинаковая ширина, то ни один из них не помещается в другой. Также прямоугольники нельзя поворачивать.</p><p>Обратите внимание: ответ в некоторых тестах не помещается в 32-битный целый тип, поэтому нужен хотя бы 64-битный целый тип вашего языка программирования (например, <code>long long</code> в C++).</p><h3>Входные данные</h3><p>В первой строке записано целое число <code>t</code> (<code>1 ≤ t ≤ 100</code>): число наборов входных данных.</p><p>В первой строке каждого набора записаны два целых числа <code>n, q</code> (<code>1 ≤ n ≤ 10<sup>5</sup></code>; <code>1 ≤ q ≤ 10<sup>5</sup></code>): число ваших прямоугольников и число запросов.</p><p>Затем идут <code>n</code> строк, в каждой два целых числа <code>h<sub>i</sub>, w<sub>i</sub></code> (<code>1 ≤ h<sub>i</sub>, w<sub>i</sub> ≤ 1000</code>): высота и ширина <code>i</code>-го прямоугольника.</p><p>Затем идут <code>q</code> строк, в каждой четыре целых числа <code>h<sub>s</sub>, w<sub>s</sub>, h<sub>b</sub>, w<sub>b</sub></code> (<code>1 ≤ h<sub>s</sub> &lt; h<sub>b</sub> ≤ 1000</code>, <code>1 ≤ w<sub>s</sub> &lt; w<sub>b</sub> ≤ 1000</code>): описание запроса.</p><p>Сумма <code>q</code> по всем наборам не больше <code>10<sup>5</sup></code>, и сумма <code>n</code> по всем наборам не больше <code>10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите <code>q</code> строк: в <code>i</code>-й строке ответ на <code>i</code>-й запрос.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3
2 1
2 3
3 2
1 1 3 4
5 5
1 1
2 2
3 3
4 4
5 5
3 3 6 6
2 1 4 5
1 1 2 10
1 1 100 100
1 1 3 3
3 1
999 999
999 999
999 998
1 1 1000 1000</pre><p><strong>Выходные данные:</strong></p><pre>6
41
9
0
54
4
2993004</pre><h3>Примечание</h3><p>В первом наборе только один запрос. Нужно найти сумму площадей всех прямоугольников, в которые помещается прямоугольник <code>1 × 1</code> и которые сами помещаются в прямоугольник <code>3 × 4</code>.</p><p>Подходит только прямоугольник <code>2 × 3</code>: <code>1 &lt; 2</code> (сравниваем высоты) и <code>1 &lt; 3</code> (сравниваем ширины), поэтому прямоугольник <code>1 × 1</code> помещается в него; <code>2 &lt; 3</code> (сравниваем высоты) и <code>3 &lt; 4</code> (сравниваем ширины), поэтому он помещается в прямоугольник <code>3 × 4</code>. Прямоугольник <code>3 × 2</code> слишком высокий для прямоугольника <code>3 × 4</code>. Общая площадь <code>2 · 3 = 6</code>.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 100</code></li><li><code>1 ≤ n ≤ 10<sup>5</sup></code>, <code>1 ≤ q ≤ 10<sup>5</sup></code></li><li><code>1 ≤ h<sub>i</sub>, w<sub>i</sub> ≤ 1000</code></li><li><code>1 ≤ h<sub>s</sub> &lt; h<sub>b</sub> ≤ 1000</code>, <code>1 ≤ w<sub>s</sub> &lt; w<sub>b</sub> ≤ 1000</code></li><li>сумма <code>n</code> по всем наборам не больше <code>10<sup>5</sup></code>, сумма <code>q</code> по всем наборам не больше <code>10<sup>5</sup></code></li><li>Ограничение по времени: 6 секунд на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `3
2 1
2 3
3 2
1 1 3 4
5 5
1 1
2 2
3 3
4 4
5 5
3 3 6 6
2 1 4 5
1 1 2 10
1 1 100 100
1 1 3 3
3 1
999 999
999 999
999 998
1 1 1000 1000
`, Expected: text(`6
41
9
0
54
4
2993004
`)},
						{Input: `1
1 2
5 5
4 4 6 6
5 5 6 6
`, Expected: text(`25
0
`)},
						{Input: `1
2 1
999 999
1000 1000
1 1 1000 1000
`, Expected: text(`998001
`)},
						{Input: `1
3 1
2 3
2 3
2 4
1 2 3 4
`, Expected: text(`12
`)},
						{Input: `2
1 1
10 10
9 9 11 11
1 1
20 20
9 9 11 11
`, Expected: text(`100
0
`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:       "ps4-build",
					Type:     "code",
					Prompt:   "При построении двумерной Prefix Sum P по mat = [[1, 2], [3, 4]] ученик забыл вычесть общую часть - P[i][j]. Что напечатает этот код?",
					Language: "python",
					Code: `mat = [[1, 2], [3, 4]]
P = [[0] * 3 for _ in range(3)]
for i in range(2):
    for j in range(2):
        P[i + 1][j + 1] = mat[i][j] + P[i][j + 1] + P[i + 1][j]
print(P[2][2])`,
					Options: []string{"10", "11", "12", "9"},
					Answer:  1,
					Explain: "1. Сумма всех четырёх клеток mat равна 1 + 2 + 3 + 4 = 10. 2. Код вычисляет: P[1][1] = 1, P[1][2] = 2 + 0 + 1 = 3, P[2][1] = 3 + 1 + 0 = 4. 3. На клетке (1, 1) вычисляется P[2][2] = 4 + 3 + 4 = 11. 4. Клетка mat[0][0] = 1 входит и в верхний прямоугольник P[1][2], и в левый P[2][1], поэтому без − P[1][1] по формуле включений и исключений она посчиталась дважды: 10 + 1 = 11.",
					OptionExplains: []string{
						"10 это настоящая сумма всей Matrix, но без − P[1][1] общая часть P[1][1] = 1 (клетка (0, 0)) складывается два раза.",
						"",
						"12 получилось бы, если бы P[1][1] = 1 прибавили ещё раз вместо вычитания (10 + 2 = 12).",
						"9 получилось бы при лишнем вычитании 10 − 1, но здесь − P[i][j] наоборот пропустили.",
					},
				},
				{
					ID:       "ps4-rows",
					Type:     "code",
					Prompt:   "Чтобы создать таблицу P для двумерной Prefix Sum, ученик написал P = [[0] * 3] * 3 вместо списочного включения. Что напечатает этот код?",
					Language: "python",
					Code: `P = [[0] * 3] * 3
P[1][1] = 5
print(P[0][1])`,
					Options: []string{"5", "0", "IndexError", "None"},
					Answer:  0,
					Explain: "1. Выражение [[0] * 3] * 3 создаёт один список [0, 0, 0] и три ссылки на эту же строку внутри P. 2. Изменение P[1][1] = 5 меняет единственный общий список-строку. 3. Поэтому при чтении P[0][1] мы читаем тот же элемент и получаем 5 вместо ожидаемого нуля. 4. Каждую строку нужно создавать отдельно: [[0] * (n + 1) for _ in range(m + 1)].",
					OptionExplains: []string{
						"",
						"0 было бы только при трёх независимых списках-строках. Умножение [[0] * 3] * 3 копирует ссылки на одну строку, а не создаёт новые списки.",
						"Индексы 0, 1, 2 допустимы для таблицы размера 3 × 3, поэтому IndexError не возникает.",
						"В ячейках P хранятся целые числа (после присваивания 5 там число 5), а не None.",
					},
				},
				{
					ID:       "ps4-corners",
					Type:     "code",
					Prompt:   "Дана Matrix mat = [[5, 1, 2], [3, 5, 1], [2, 6, 3]] и верная таблица P размера 4 × 4 (с нулевой строкой и нулевым столбцом). Для суммы строк 1..2 и столбцов 1..2 ученик забыл четвёртое слагаемое + P[1][1]. Что выведет код?",
					Language: "python",
					Code: `# P[3][3] = 28, P[1][3] = 8, P[3][1] = 10, P[1][1] = 5
res = P[3][3] - P[1][3] - P[3][1]
print(res)`,
					Options: []string{"15", "5", "10", "20"},
					Answer:  2,
					Explain: "1. Нужные клетки: mat[1][1] + mat[1][2] + mat[2][1] + mat[2][2] = 5 + 1 + 6 + 3 = 15. 2. Проверим неполную формулу: 28 − 8 − 10 = 10. 3. По формуле включений и исключений клетка (0, 0) = 5 вошла в P[3][3] (+1), в − P[1][3] (−1) и в − P[3][1] (−1): итого она вычтена дважды (вклад −1). 4. Чтобы вернуть вклад (0, 0) к нулю, прибавляют угол + P[1][1] = 5: 10 + 5 = 15.",
					OptionExplains: []string{
						"15 это верная сумма прямоугольника, но она получается только с + P[1][1], чтобы компенсировать двойное вычитание угла (0, 0).",
						"5 = 10 − 5 получилось бы, если бы угол P[1][1] = 5 вычли ещё раз вместо прибавления.",
						"",
						"20 = 15 + 5 получилось бы, если бы угол прибавили дважды.",
					},
				},
				{
					ID:      "ps4-value",
					Type:    "short",
					Prompt:  "Дана Matrix mat = [[3, 1, 4, 2], [2, 5, 1, 6], [7, 0, 3, 2]]. Двумерная Prefix Sum P имеет нулевую строку и нулевой столбец (P[i][j] хранит сумму строк 0..i − 1 и столбцов 0..j − 1). Чему равно P[2][3]?",
					Answer:  "16",
					Explain: "1. По определению P[2][3] равно сумме клеток в строках 0..1 (первые 2 строки) и столбцах 0..2 (первые 3 столбца). 2. Выпишем эти 6 клеток: в строке 0 это 3 + 1 + 4 = 8; в строке 1 это 2 + 5 + 1 = 8. 3. Сложим: P[2][3] = 8 + 8 = 16.",
					CommonMistakes: map[string]string{
						"24": "24 это P[2][4]: вы взяли все 4 столбца 0..3 вместо первых трёх столбцов 0..2.",
						"26": "26 это P[3][3]: вы захватили строку 2, хотя P[2][3] берёт только строки 0..1.",
						"18": "18 это P[3][2]: вы перепутали строки и столбцы (3 строки 0..2 и 2 столбца 0..1).",
						"36": "36 это P[3][4]: сумма всей Matrix 3 × 4 целиком.",
						"2":  "2 это значение самой клетки mat[2][3], а не сумма прямоугольника P[2][3].",
					},
					WrongHint: "P[i][j] не включает строку i и столбец j: сложите клетки в строках 0..1 и столбцах 0..2.",
				},
				{
					ID:       "ps4-clip",
					Type:     "code",
					Prompt:   "LeetCode 1314 (k = 1): ученик забыл обрезку max(0, ...) и для клетки (0, 2) получил отрицательный индекс r1 = −1. Что вернёт этот код на положительной Matrix?",
					Language: "python",
					Code: `# mat = [[2, 1, 1], [1, 3, 1], [1, 1, 1]]
P = [[0, 0, 0, 0], [0, 2, 3, 4], [0, 3, 7, 9], [0, 4, 9, 12]]
r1, r2 = 0 - 1, min(2, 0 + 1)
c1, c2 = max(0, 2 - 1), min(2, 2 + 1)
print(P[r2 + 1][c2 + 1] - P[r1][c2 + 1] - P[r2 + 1][c1] + P[r1][c1])`,
					Options: []string{"6", "IndexError", "10", "-2"},
					Answer:  3,
					Explain: "1. Границы после вычисления: r1 = −1, r2 = 1, c1 = 1, c2 = 2. 2. В Python индекс r1 = −1 не вызывает ошибку, а молча берёт последнюю строку P[3] = [0, 4, 9, 12]. 3. Подставим в выражение: P[2][3] − P[−1][3] − P[2][1] + P[−1][1] = 9 − 12 − 3 + 4 = −2. 4. На положительных числах получили отрицательную сумму −2 вместо верной 1 + 1 + 3 + 1 = 6.",
					OptionExplains: []string{
						"6 это верный ответ при обрезке r1 = max(0, −1) = 0: тогда P[0][3] = 0 и P[0][1] = 0, и 9 − 0 − 3 + 0 = 6.",
						"В Python отрицательный индекс −1 не вызывает IndexError, а обращается к последней строке списка P[3], скрывая ошибку.",
						"10 получилось бы при ошибке в формуле включений и исключений, а при r1 = −1 берутся числа из последней строки P[3].",
						"",
					},
				},
				{
					ID:      "ps4-smoother",
					Type:    "short",
					Prompt:  "LeetCode 661 (сглаживание окном 3 × 3 с округлением вниз, только существующие клетки). Дана Matrix img = [[10, 20, 30], [40, 50, 60], [70, 80, 90]]. Какое число получится для клетки (0, 1)?",
					Answer:  "35",
					Explain: "1. Для клетки (0, 1) окно 3 × 3 обрезается по краям: строки от max(0, −1) = 0 до min(2, 1) = 1 (всего 2 строки), столбцы от max(0, 0) = 0 до min(2, 2) = 2 (всего 3 столбца). 2. Сложим эти 2 · 3 = 6 клеток: (10 + 20 + 30) + (40 + 50 + 60) = 210. 3. Применим целочисленное деление на число существующих клеток: 210 // 6 = 35.",
					CommonMistakes: map[string]string{
						"23": "23 = 210 // 9: вы разделили на 9 вместо числа существующих клеток 6, учтя отсутствующие клетки выше строки 0.",
						"52": "52 = 210 // 4: вы разделили на 4, как для угловой клетки (0, 0), хотя у клетки (0, 1) с краю строки 6 соседей с самой собой.",
						"20": "20 = 60 // 3: в окно не включили строку 1 (остановились на строке 0).",
						"50": "50 = 450 // 9: это среднее для центральной клетки (1, 1) или всей таблицы, а не для клетки (0, 1).",
					},
					WrongHint: "Обрежьте окно 3 × 3 вокруг клетки (0, 1): сколько строк (0..1) и столбцов (0..2) попадает в Matrix? Разделите сумму этих 6 клеток нацело на 6.",
				},
				{
					ID:       "ps4-diff",
					Type:     "code",
					Prompt:   "В двумерном Difference Array D размера 5 × 5 для Matrix 4 × 4 нужно прибавить 1 на строках 0..1 и столбцах 0..1. Ученик забыл четвёртую отметку D[2][2] += 1. Что напечатает код после двух проходов Prefix Sum?",
					Language: "python",
					Code: `D = [[0] * 5 for _ in range(5)]
D[0][0] += 1
D[0][2] -= 1
D[2][0] -= 1
for i in range(4):
    for j in range(1, 4):
        D[i][j] += D[i][j - 1]
for i in range(1, 4):
    for j in range(4):
        D[i][j] += D[i - 1][j]
print(D[2][2], D[3][3])`,
					Options: []string{"0 0", "-1 0", "-1 -1", "1 1"},
					Answer:  2,
					Explain: "1. Проход по строкам даёт в строке 0 значения [1, 1, 0, 0], в строке 1 нули, в строке 2 значения [−1, −1, −1, −1], в строке 3 нули. 2. Проход по столбцам складывает сверху вниз: в клетках (0..1, 0..1) стоит +1, в строках 2..3 столбцов 0..1 стоит 1 − 1 = 0. 3. Но все клетки с i ≥ 2 и j ≥ 2 получили +1 из D[0][0], −1 из D[0][2] и ещё −1 из D[2][0]: итого 1 − 1 − 1 = −1. 4. Без отметки D[2][2] += 1 обе клетки (2, 2) и (3, 3) равны −1, код напечатает −1 −1.",
					OptionExplains: []string{
						"Минусы D[0][2] и D[2][0] оба распространяются вправо и вниз после двух проходов Prefix Sum, поэтому в правом нижнем углу остаётся лишний −1 вместо 0.",
						"Пропуск D[2][2] += 1 портит не одну клетку (2, 2), а весь нижний правый сектор (строки ≥ 2, столбцы ≥ 2), включая (3, 3).",
						"",
						"В секторе i ≥ 2, j ≥ 2 действуют один плюс из (0, 0) и два минуса из (0, 2) и (2, 0), поэтому сумма равна −1, а не +1.",
					},
				},
				{
					ID:     "ps4-strict",
					Type:   "choice",
					Prompt: "Codeforces 1722E: в таблице A[h][w] накоплены суммы площадей h · w, а P[i][j] хранит сумму строк 0..i − 1 и столбцов 0..j − 1 таблицы A. Какое выражение даёт ответ на запрос h_s < h < h_b и w_s < w < w_b?",
					Options: []string{
						"P[h_b][w_b] - P[h_s + 1][w_b] - P[h_b][w_s + 1] + P[h_s + 1][w_s + 1]",
						"P[h_b + 1][w_b + 1] - P[h_s][w_b + 1] - P[h_b + 1][w_s] + P[h_s][w_s]",
						"P[h_b - 1][w_b - 1] - P[h_s + 1][w_b - 1] - P[h_b - 1][w_s + 1] + P[h_s + 1][w_s + 1]",
						"P[h_b][w_b] - P[h_s][w_b] - P[h_b][w_s] + P[h_s][w_s]",
					},
					Answer:  0,
					Explain: "1. Из-за строгих неравенств подходят целые высоты от r1 = h_s + 1 до r2 = h_b − 1 и ширины от c1 = w_s + 1 до c2 = w_b − 1. 2. В таблице P правый конец сдвигается на +1: r2 + 1 = (h_b − 1) + 1 = h_b и c2 + 1 = w_b. 3. Левый конец берётся без сдвига: r1 = h_s + 1 и c1 = w_s + 1. 4. Подстановка в P[r2 + 1][c2 + 1] − P[r1][c2 + 1] − P[r2 + 1][c1] + P[r1][c1] даёт P[h_b][w_b] − P[h_s + 1][w_b] − P[h_b][w_s + 1] + P[h_s + 1][w_s + 1].",
					OptionExplains: []string{
						"",
						"Эта формула отвечает нестрогим границам h_s ≤ h ≤ h_b и w_s ≤ w ≤ w_b: в неё ошибочно попадут прямоугольники со сторонами h_s, w_s, h_b и w_b.",
						"Здесь перепутали правый индекс: P[h_b − 1] кончается строкой h_b − 2 и теряет прямоугольники с высотой h_b − 1 (и шириной w_b − 1).",
						"Здесь в левой границе взяли h_s и w_s без +1, поэтому в сумму лишними попадут прямоугольники с высотой h_s или шириной w_s.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Prefix Sum на Matrix", URL: "https://brestprog.by/topics/prefixsums/#префиксные-суммы-в-матрицах", Source: "brestprog"},
				{Title: "Двумерная Prefix Sum на Python", URL: "https://habr.com/ru/articles/901190/", Source: "Хабр"},
				{Title: "Двумерный Difference Array", URL: "https://peltorator.org/posts/prefix_sums/#двумерный-разностный-массив", Source: "peltorator"},
				{Title: "2D Prefix Sums", URL: "https://usaco.guide/silver/more-prefix-sums#2d-prefix-sums", Source: "USACO Guide (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "ps4-table",
					Title: "Двумерная Prefix Sum: Matrix 3 × 4",
					Frames: []sets.FigureFrame{
						{Caption: "Строка 1 P готова: P[1][j + 1] = mat[0][j] + сверху + слева − угол. Пример: P[1][2] = 2 + 0 + 1 − 0 = 3.", Rows: []sets.FigureRow{
							{Label: "mat 0", Cells: []any{1, 2, 3, 4}, Marked: []int{0, 1, 2, 3}},
							{Label: "mat 1", Cells: []any{5, 6, 7, 8}},
							{Label: "mat 2", Cells: []any{9, 10, 11, 12}},
							{Label: "P 0", Cells: []any{0, 0, 0, 0, 0}},
							{Label: "P 1", Cells: []any{0, 1, 3, 6, 10}, Marked: []int{1, 2, 3, 4}},
							{Label: "P 2", Cells: []any{"", "", "", "", ""}},
							{Label: "P 3", Cells: []any{"", "", "", "", ""}},
						}},
						{Caption: "Строка 2 P готова: P[2][j + 1] = mat[1][j] + сверху + слева − угол. Пример: P[2][2] = 6 + 3 + 6 − 1 = 14.", Rows: []sets.FigureRow{
							{Label: "mat 0", Cells: []any{1, 2, 3, 4}},
							{Label: "mat 1", Cells: []any{5, 6, 7, 8}, Marked: []int{0, 1, 2, 3}},
							{Label: "mat 2", Cells: []any{9, 10, 11, 12}},
							{Label: "P 0", Cells: []any{0, 0, 0, 0, 0}},
							{Label: "P 1", Cells: []any{0, 1, 3, 6, 10}},
							{Label: "P 2", Cells: []any{0, 6, 14, 24, 36}, Marked: []int{1, 2, 3, 4}},
							{Label: "P 3", Cells: []any{"", "", "", "", ""}},
						}},
						{Caption: "Строка 3 P готова: P[3][j + 1] = mat[2][j] + сверху + слева − угол. Пример: P[3][2] = 10 + 14 + 15 − 6 = 33.", Rows: []sets.FigureRow{
							{Label: "mat 0", Cells: []any{1, 2, 3, 4}},
							{Label: "mat 1", Cells: []any{5, 6, 7, 8}},
							{Label: "mat 2", Cells: []any{9, 10, 11, 12}, Marked: []int{0, 1, 2, 3}},
							{Label: "P 0", Cells: []any{0, 0, 0, 0, 0}},
							{Label: "P 1", Cells: []any{0, 1, 3, 6, 10}},
							{Label: "P 2", Cells: []any{0, 6, 14, 24, 36}},
							{Label: "P 3", Cells: []any{0, 15, 33, 54, 78}, Marked: []int{1, 2, 3, 4}},
						}},
					},
				},
				{
					ID:    "ps4-query",
					Title: "Сумма прямоугольника: строки 1..2, столбцы 1..2",
					Frames: []sets.FigureFrame{
						{Caption: "Сумма строк 1..2 и столбцов 1..2: P[3][3] − P[1][3] − P[3][1] + P[1][1] = 54 − 6 − 15 + 1 = 34. Четыре обращения к P на любой прямоугольник.", Rows: []sets.FigureRow{
							{Label: "mat 0", Cells: []any{1, 2, 3, 4}},
							{Label: "mat 1", Cells: []any{5, 6, 7, 8}, Marked: []int{1, 2}, Window: &[2]int{1, 2}},
							{Label: "mat 2", Cells: []any{9, 10, 11, 12}, Marked: []int{1, 2}, Window: &[2]int{1, 2}},
							{Label: "P 0", Cells: []any{0, 0, 0, 0, 0}},
							{Label: "P 1", Cells: []any{0, 1, 3, 6, 10}, Marked: []int{1, 3}},
							{Label: "P 2", Cells: []any{0, 6, 14, 24, 36}},
							{Label: "P 3", Cells: []any{0, 15, 33, 54, 78}, Marked: []int{1, 3}},
						}},
						{Caption: "P[1][3] вычел строку 0, столбцы 0..2. P[3][1] вычел столбец 0, строки 0..2. Клетка (0, 0) вычтена два раза, поэтому + P[1][1] = 1.", Rows: []sets.FigureRow{
							{Label: "mat 0", Cells: []any{1, 2, 3, 4}, Marked: []int{0}, Dimmed: []int{1, 2}},
							{Label: "mat 1", Cells: []any{5, 6, 7, 8}, Dimmed: []int{0}},
							{Label: "mat 2", Cells: []any{9, 10, 11, 12}, Dimmed: []int{0}},
						}},
					},
				},
				{
					ID:    "ps4-clip",
					Title: "Matrix Block Sum: обрезка окна по краям",
					Frames: []sets.FigureFrame{
						{Caption: "Клетка (0, 0), k = 1: строки 0..1, столбцы 0..1 после обрезки. Сумма 12, клеток 4.", Rows: []sets.FigureRow{
							{Label: "mat 0", Cells: []any{1, 2, 3}, Marked: []int{0}, Window: &[2]int{0, 1}},
							{Label: "mat 1", Cells: []any{4, 5, 6}, Window: &[2]int{0, 1}},
							{Label: "mat 2", Cells: []any{7, 8, 9}},
						}},
						{Caption: "Клетка (1, 1), k = 1: строки 0..2, столбцы 0..2 после обрезки. Сумма 45, клеток 9.", Rows: []sets.FigureRow{
							{Label: "mat 0", Cells: []any{1, 2, 3}, Window: &[2]int{0, 2}},
							{Label: "mat 1", Cells: []any{4, 5, 6}, Marked: []int{1}, Window: &[2]int{0, 2}},
							{Label: "mat 2", Cells: []any{7, 8, 9}, Window: &[2]int{0, 2}},
						}},
						{Caption: "Клетка (2, 2), k = 1: строки 1..2, столбцы 1..2 после обрезки. Сумма 28, клеток 4. Через P каждая клетка стоит 4 обращения, а не до 9 сложений.", Rows: []sets.FigureRow{
							{Label: "mat 0", Cells: []any{1, 2, 3}},
							{Label: "mat 1", Cells: []any{4, 5, 6}, Window: &[2]int{1, 2}},
							{Label: "mat 2", Cells: []any{7, 8, 9}, Marked: []int{2}, Window: &[2]int{1, 2}},
						}},
					},
				},
				{
					ID:    "ps4-diff",
					Title: "Двумерный Difference Array: n = 3, два запроса",
					Frames: []sets.FigureFrame{
						{Caption: "+1 на строках 1..2, столбцах 1..2: четыре изменения D, + в углах (1, 1) и (3, 3), − в двух других.", Rows: []sets.FigureRow{
							{Label: "D 0", Cells: []any{0, 0, 0, 0}},
							{Label: "D 1", Cells: []any{0, 1, 0, -1}, Marked: []int{1, 3}},
							{Label: "D 2", Cells: []any{0, 0, 0, 0}},
							{Label: "D 3", Cells: []any{0, -1, 0, 1}, Marked: []int{1, 3}},
						}},
						{Caption: "+1 на строках 0..1, столбцах 0..1: четыре изменения D, + в углах (0, 0) и (2, 2), − в двух других.", Rows: []sets.FigureRow{
							{Label: "D 0", Cells: []any{1, 0, -1, 0}, Marked: []int{0, 2}},
							{Label: "D 1", Cells: []any{0, 1, 0, -1}},
							{Label: "D 2", Cells: []any{-1, 0, 1, 0}, Marked: []int{0, 2}},
							{Label: "D 3", Cells: []any{0, -1, 0, 1}},
						}},
						{Caption: "Prefix Sum в строках 0..2, столбцы 0..2. Строка 3 нужна только для отметок.", Rows: []sets.FigureRow{
							{Label: "D 0", Cells: []any{1, 1, 0, 0}, Marked: []int{0, 1, 2}, Dimmed: []int{3}},
							{Label: "D 1", Cells: []any{0, 1, 1, -1}, Marked: []int{0, 1, 2}, Dimmed: []int{3}},
							{Label: "D 2", Cells: []any{-1, -1, 0, 0}, Marked: []int{0, 1, 2}, Dimmed: []int{3}},
							{Label: "D 3", Cells: []any{0, -1, 0, 1}, Dimmed: []int{3}},
						}},
						{Caption: "Prefix Sum в столбцах 0..2, строки 0..2. Клетки 0..2 дают ответ [[1, 1, 0], [1, 2, 1], [0, 1, 1]]. Работа: 4 изменения на запрос и 2n(n − 1) = 12 сложений.", Rows: []sets.FigureRow{
							{Label: "D 0", Cells: []any{1, 1, 0, 0}, Marked: []int{0, 1, 2}, Dimmed: []int{3}},
							{Label: "D 1", Cells: []any{1, 2, 1, -1}, Marked: []int{0, 1, 2}, Dimmed: []int{3}},
							{Label: "D 2", Cells: []any{0, 1, 1, 0}, Marked: []int{0, 1, 2}, Dimmed: []int{3}},
							{Label: "D 3", Cells: []any{0, -1, 0, 1}, Dimmed: []int{0, 1, 2, 3}},
						}},
					},
				},
			},
		},
	},
}
