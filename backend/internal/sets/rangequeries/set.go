// Package rangequeries is the learning set "Square Root Decomposition и Segment Tree".
package rangequeries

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

// Set is the content of the learning set.
var Set = sets.LearningSet{
	Slug:    "range-queries",
	Title:   "Square Root Decomposition и Segment Tree",
	Group:   "Запросы на отрезках",
	Summary: "Что делать, когда элементы меняются прямо между запросами на отрезке? Начнём с разбиения на блоки (Square Root Decomposition), ускорим до O(log n) в итеративном Segment Tree и освоим Lazy Propagation для массовых обновлений.",
	Topics:  []string{"Array", "Segment Tree", "Data Structures", "Range Minimum/Maximum Query"},
	Chapters: []sets.Chapter{
		{
			Title:         "Square Root Decomposition: блоки длины √n",
			Summary:       "Разобьём список на блоки длины √n, чтобы обрабатывать и точечные изменения, и запросы на отрезках (сумму, максимум, 26-битную маску и отложенную добавку на блок) за O(√n).",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "bitmasks", Chapter: 1}, {Set: "bitmasks", Chapter: 2}, {Set: "prefix-sums", Chapter: 1}, {Set: "prefix-sums", Chapter: 3}},
			Lesson:        lesson1,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/fruits-into-baskets-iii/",
					Number:     new(int64(3479)),
					Title:      "Fruits Into Baskets III",
					Difficulty: "medium",
					Topics:     []string{"Array", "Binary Search", "Segment Tree", "Ordered Set"},
					Note:       "Храните максимум каждого блока корзин длины B = isqrt(n). Для каждого фрукта пропустите блоки с b_max[blk] < f, найдите первую подходящую корзину внутри нужного блока, обнулите её и пересчитайте b_max[blk]. Время: O(n √n). Память: O(√n) для максимумов блоков.",
					Statement: `<p>Даны два Array целых чисел <code>fruits</code> и <code>baskets</code> одинаковой длины <code>n</code>: <code>fruits[i]</code> - количество плодов <code>i</code>-го вида, <code>baskets[j]</code> - вместимость <code>j</code>-й корзины.</p><p>Фрукты раскладывают слева направо по порядку: каждый вид <code>fruits[i]</code> нужно положить в <strong>самую левую свободную корзину</strong> с вместимостью не меньше <code>fruits[i]</code>. Каждая корзина вмещает не больше одного вида фруктов. Если подходящей корзины нет, этот вид остаётся неразложенным.</p><p>Верните количество видов фруктов, оставшихся без корзины.</p><p>Метод класса <code>Solution</code>: <code>def numOfUnplacedFruits(self, fruits: list[int], baskets: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> fruits = [4,2,5], baskets = [3,5,4]
<strong>Выход:</strong> 1</pre><p>4 кладём в корзину 1 (5), 2 кладём в корзину 0 (3), для 5 свободной корзины нет.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> fruits = [3,6,1], baskets = [6,4,7]
<strong>Выход:</strong> 0</pre><p>3 → корзина 0 (6), 6 → корзина 2 (7), 1 → корзина 1 (4).</p><h3>Ограничения</h3><ul><li><code>n == fruits.length == baskets.length</code>.</li><li><code>1 ≤ n ≤ 10<sup>5</sup></code>.</li><li><code>1 ≤ fruits[i], baskets[i] ≤ 10<sup>9</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "numOfUnplacedFruits", Cases: []sets.TestCase{
						{Input: "[[4,2,5],[3,5,4]]", Expected: new("1")},
						{Input: "[[3,6,1],[6,4,7]]", Expected: new("0")},
						{Input: "[[5],[4]]", Expected: new("1")},
						{Input: "[[4],[4]]", Expected: new("0")},
						{Input: "[[2,2,2],[1,2,3]]", Expected: new("1")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/peaks-in-array/",
					Number:     new(int64(3187)),
					Title:      "Peaks in Array",
					Difficulty: "hard",
					Topics:     []string{"Array", "Segment Tree"},
					Note:       "Храните флаги пиков peak[i] = 1 (если nums[i] > nums[i − 1] и nums[i] > nums[i + 1]) и суммы блоков b_sum длины √n. Запрос [1, l, r] суммирует peak на [l + 1 .. r − 1] (если r − l < 2, ответ 0), а обновление idx пересчитывает флаги только в idx − 1, idx и idx + 1. Время: O(n + q √n). Память: O(n).",
					Statement: `<p>Элемент называется <strong>пиком</strong>, если он строго больше обоих своих соседей. Первый и последний элементы списка или рассматриваемого Subarray пиками быть не могут.</p><p>Дан Array целых чисел <code>nums</code> и список запросов <code>queries</code> двух типов:</p><ul><li><code>[1, l, r]</code> - вернуть количество пиков в Subarray <code>nums[l..r]</code> (крайние позиции <code>l</code> и <code>r</code> не считаются пиками);</li><li><code>[2, index, val]</code> - изменить <code>nums[index] = val</code>.</li></ul><p>Верните список ответов на все запросы первого типа в порядке их появления.</p><p>Метод класса <code>Solution</code>: <code>def countOfPeaks(self, nums: list[int], queries: list[list[int]]) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [3,1,4,2,5], queries = [[2,3,4],[1,0,4]]
<strong>Выход:</strong> [0]</pre><p>После замены nums = [3, 1, 4, 4, 5]: строгого пика внутри [0..4] нет.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [4,1,4,2,1,5], queries = [[2,2,4],[1,0,2],[1,0,4]]
<strong>Выход:</strong> [0,1]</pre><p>В [0..2] индекс 2 крайний (не пик), а в [0..4] индекс 2 является пиком (4 &gt; 1 и 4 &gt; 2).</p><h3>Ограничения</h3><ul><li><code>3 ≤ nums.length ≤ 10<sup>5</sup></code>.</li><li><code>1 ≤ nums[i] ≤ 10<sup>5</sup></code>.</li><li><code>1 ≤ queries.length ≤ 10<sup>5</sup></code>.</li><li>Для типа 1: <code>0 ≤ l ≤ r ≤ nums.length − 1</code>; для типа 2: <code>0 ≤ index ≤ nums.length − 1</code>, <code>1 ≤ val ≤ 10<sup>5</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "countOfPeaks", Cases: []sets.TestCase{
						{Input: "[[3,1,4,2,5],[[2,3,4],[1,0,4]]]", Expected: new("[0]")},
						{Input: "[[4,1,4,2,1,5],[[2,2,4],[1,0,2],[1,0,4]]]", Expected: new("[0,1]")},
						{Input: "[[1,5,1],[[1,0,2],[2,1,1],[1,0,2]]]", Expected: new("[1,0]")},
						{Input: "[[1,3,2,4,1],[[1,0,4],[1,1,3],[2,2,5],[1,0,4]]]", Expected: new("[2,0,1]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/count-of-smaller-numbers-after-self/",
					Number:     new(int64(315)),
					Title:      "Count of Smaller Numbers After Self",
					Difficulty: "hard",
					Topics:     []string{"Array", "Divide and Conquer", "Segment Tree"},
					Note:       "Сдвиньте значения из [−10⁴..10⁴] на +10000 в диапазон 0..20000 (V = 20001) и разбейте список частот cnt на блоки длины B = 142. Идите справа налево: сумма частот на [0..v − 1] считается за O(√V), а увеличение cnt[v] и его блока работает за O(1). Время: O(n √V). Память: O(V).",
					Statement: `<p>Дан Array целых чисел <code>nums</code>. Верните новый список <code>counts</code> той же длины, где <code>counts[i]</code> равно количеству элементов справа от индекса <code>i</code>, которые <strong>строго меньше</strong> <code>nums[i]</code>.</p><p>Метод класса <code>Solution</code>: <code>def countSmaller(self, nums: list[int]) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [5,2,6,1]
<strong>Выход:</strong> [2,1,1,0]</pre><p>Справа от 5 два меньших числа (2 и 1), справа от 2 одно (1), справа от 6 одно (1), справа от 1 ни одного.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [-1]
<strong>Выход:</strong> [0]</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [-1,-1]
<strong>Выход:</strong> [0,0]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code>.</li><li><code>−10<sup>4</sup> ≤ nums[i] ≤ 10<sup>4</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "countSmaller", Cases: []sets.TestCase{
						{Input: "[[5,2,6,1]]", Expected: new("[2,1,1,0]")},
						{Input: "[[-1]]", Expected: new("[0]")},
						{Input: "[[-1,-1]]", Expected: new("[0,0]")},
						{Input: "[[4,3,2,1]]", Expected: new("[3,2,1,0]")},
						{Input: "[[1,2,3,4]]", Expected: new("[0,0,0,0]")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1234/D",
					Title:      "Distinct Characters Queries",
					Difficulty: "medium",
					Topics:     []string{"Data Structures", "String", "Bit Manipulation"},
					Note:       "Codeforces, рейтинг 1600. Закодируйте каждую букву битом 1 << (ord(c) − ord('a')) и храните 26-битную маску OR для каждого блока длины √n. При замене символа пересчитайте маску одного блока за O(√n), на запросе объедините маски хвостов и целых блоков через OR и верните bit_count(). Время: O((n + q) √n). Память: O(n).",
					Statement: `<p>Дана строка <code>s</code> из строчных английских букв и <code>q</code> запросов двух типов:</p><ul><li><code>1 pos c</code> - заменить <code>pos</code>-й символ строки (нумерация с <code>1</code>) на строчную букву <code>c</code>;</li><li><code>2 l r</code> - найти количество <strong>различных</strong> букв на отрезке <code>s[l..r]</code> включительно.</li></ul><h3>Входные данные</h3><p>В первой строке записана строка <code>s</code> (<code>1 ≤ |s| ≤ 10<sup>5</sup></code>). Во второй строке дано число <code>q</code> (<code>1 ≤ q ≤ 10<sup>5</sup></code>). Далее следуют <code>q</code> строк с запросами в описанном формате. Гарантируется хотя бы один запрос второго типа.</p><h3>Выходные данные</h3><p>Для каждого запроса второго типа выведите одно целое число в отдельной строке.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>abacaba
5
2 1 4
1 4 b
1 5 b
2 4 6
2 1 7</pre><p><strong>Выходные данные:</strong></p><pre>3
1
2</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>dfcbbcfeeedbaea
15
1 6 e
1 4 b
2 6 14
1 7 b
1 12 c
2 6 8
2 1 6
1 7 c
1 2 f
1 10 a
2 7 9
1 10 a
1 14 b
1 1 f
2 1 11</pre><p><strong>Выходные данные:</strong></p><pre>5
2
5
2
6</pre><h3>Ограничения</h3><ul><li><code>1 ≤ |s|, q ≤ 10<sup>5</sup></code>.</li><li><code>1 ≤ pos ≤ |s|</code>, <code>1 ≤ l ≤ r ≤ |s|</code>.</li><li>Ограничение по времени: 2 секунды, по памяти: 256 мегабайт.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "stdio", Cases: []sets.TestCase{
						{Input: "abacaba\n5\n2 1 4\n1 4 b\n1 5 b\n2 4 6\n2 1 7\n", Expected: new("3\n1\n2\n")},
						{Input: "dfcbbcfeeedbaea\n15\n1 6 e\n1 4 b\n2 6 14\n1 7 b\n1 12 c\n2 6 8\n2 1 6\n1 7 c\n1 2 f\n1 10 a\n2 7 9\n1 10 a\n1 14 b\n1 1 f\n2 1 11\n", Expected: new("5\n2\n5\n2\n6\n")},
						{Input: "aaaa\n3\n2 1 4\n1 2 b\n2 1 4\n", Expected: new("1\n2\n")},
						{Input: "abcde\n3\n2 2 4\n1 3 b\n2 2 4\n", Expected: new("3\n2\n")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "rq1-block-size", Type: "short", Prompt: "В списке n = 10 000 чисел. Какую длину блока B = isqrt(n) берут в Square Root Decomposition, чтобы уравнять длину хвостов и число блоков?", Answer: "100",
					Explain: "√10 000 = 100. Тогда и хвосты не длиннее 99 элементов, и целых блоков не больше 100.",
					CommonMistakes: map[string]string{
						"10":   "При B = 10 получится 1000 блоков - запрос будет просматривать почти 1000 блоков вместо 100.",
						"1000": "При B = 1000 хвосты достигнут 999 элементов каждый.",
					},
					WrongHint: "Извлеките квадратный корень из 10 000.",
				},
				{
					ID: "rq1-why-sqrt", Type: "choice", Prompt: "Почему обычный Prefix Sum не подходит, когда точечные изменения перемешаны с запросами суммы на отрезке?",
					Options: []string{
						"Prefix Sum умеет считать только минимумы, но не суммы",
						"После изменения a[0] приходится заново пересчитывать все n префиксных сумм, что даёт O(n · q)",
						"В Python нельзя изменять элементы списка",
					}, Answer: 1,
					Explain: "В Prefix Sum каждый элемент pref[k] зависит от всех a[0..k − 1]. Изменение начала списка сдвигает до n ячеек.",
					OptionExplains: []string{
						"Prefix Sum как раз создан для сумм (а минимумы вычитанием префиксов вообще не найти).",
						"",
						"Списки в Python изменяемы за O(1), проблема именно в O(n) пересчёте префиксов.",
					},
				},
				{
					ID: "rq1-same-block", Type: "choice", Prompt: "Что произойдёт в запросе Square Root Decomposition, если индексы l и r лежат в одном блоке (bl == br), а ветку if bl == br забыли написать?",
					Options: []string{
						"Ответ всегда получится равным нулю",
						"Цикл по целым блокам выполнится n раз",
						"Код сложит левый хвост до конца блока и правый хвост от начала того же блока, посчитав лишние элементы и дважды взяв [l..r]",
					}, Answer: 2,
					Explain: "При bl == br «хвост от l до конца блока» и «хвост от начала блока до r» перекрываются на отрезке [l..r] и захватывают весь блок целиком.",
					OptionExplains: []string{
						"Сумма наоборот окажется неверной, так как оба хвоста возьмут лишние элементы блока.",
						"range(bl + 1, br) при bl == br пуст, но оба хвоста всё равно выполнятся.",
						"",
					},
				},
				{
					ID: "rq1-sum-calc", Type: "short", Prompt: "Дан список a = [2, 5, 1, 4, 3, 7, 6, 2, 8] с блоками длины B = 3 (blocks = [8, 14, 16]). Чему равна сумма на [1..7]?", Answer: "28",
					Explain: "Левый хвост a[1] + a[2] = 5 + 1 = 6, целый блок blocks[1] = 14, правый хвост a[6] + a[7] = 6 + 2 = 8. Итого 6 + 14 + 8 = 28.",
					CommonMistakes: map[string]string{
						"38": "38 - это сумма всех 9 элементов; элементы a[0] = 2 и a[8] = 8 в отрезок [1..7] не входят.",
						"20": "Проверьте правый хвост: в него входят оба элемента a[6] = 6 и a[7] = 2.",
					},
					WrongHint: "Сложите левый хвост (5 + 1), целый средний блок (14) и правый хвост (6 + 2).",
				},
				{
					ID: "rq1-peaks-bounds", Type: "choice", Prompt: "В Peaks in Array запрос [1, l, r] ищет число пиков в Subarray nums[l..r]. По какому отрезку флагов peak[i] нужно брать сумму?",
					Options: []string{
						"[l + 1 .. r − 1] (и 0, если r − l < 2)",
						"[l .. r] включительно",
						"[l + 1 .. r]",
					}, Answer: 0,
					Explain: "По условию первый и последний элементы рассматриваемого Subarray (индексы l и r) не могут считаться пиками, даже если они были пиками во всём nums.",
					OptionExplains: []string{
						"",
						"Тогда крайние элементы l и r ошибочно войдут в ответ, если они были пиками в исходном nums.",
						"Правый край r также не может быть пиком внутри Subarray nums[l..r].",
					},
				},
				{
					ID: "rq1-fruits-bmax", Type: "code", Prompt: "В Fruits Into Baskets III нужно пропустить целый блок корзин, если в нём точно нет корзины для фрукта f. Какое условие стоит на месте ___?", Language: "python", Code: "for blk, mx in enumerate(b_max):\n    if mx ___ f:\n        continue",
					Options: []string{">=", "<", "=="}, Answer: 1,
					Explain: "Если максимум всего блока строго меньше f (mx < f), то ни одна корзина в этом блоке не вместит f, и блок можно пропустить за O(1).",
					OptionExplains: []string{
						"При mx >= f в блоке точно есть подходящая корзина - в него как раз нужно зайти.",
						"",
						"Корзина вместимости ровно f подходит (условие >= f), её пропускать нельзя.",
					},
				},
				{
					ID: "rq1-bitmask-or", Type: "choice", Prompt: "В Distinct Characters Queries почему при изменении одной буквы s[pos] нельзя просто убрать её бит из маски блока операцией XOR?",
					Options: []string{
						"Операция XOR не работает с 26-битными числами",
						"Бит старой буквы нельзя найти по её коду",
						"В том же блоке могла остаться другая копия старой буквы, поэтому маску блока нужно пересобрать по его B символам за O(√n)",
					}, Answer: 2,
					Explain: "Побитовая маска хранит лишь факт наличия буквы в блоке, но не число её вхождений. Пересборка маски по B элементам одного блока надёжно учитывает все оставшиеся копии.",
					OptionExplains: []string{
						"В Python целые числа произвольной длины без проблем поддерживают 26-битный XOR.",
						"Бит легко вычисляется как 1 << (ord(ch) - ord('a')), но без счётчика неясно, исчезла ли буква из блока полностью.",
						"",
					},
				},
				{
					ID: "rq1-range-add-val", Type: "short", Prompt: "После массового прибавления +5 на [1..7] в блоке 1 лежит элемент a[4] = 3 и отложенная добавка add[1] = 5. Чему равно настоящее значение четвёртого элемента?", Answer: "8",
					Explain: "Целый блок 1 не менял исходные ячейки a[3..5]: настоящее значение равно a[4] + add[1] = 3 + 5 = 8.",
					CommonMistakes: map[string]string{
						"3":  "3 - это старое значение без учёта отложенной добавки add[1] = 5.",
						"13": "Добавку add[1] = 5 нужно прибавлять ровно один раз, а не дважды.",
					},
					WrongHint: "Сложите хранимое значение a[4] и общую добавку блока add[1].",
				},
			},
			Links: []sets.Link{
				{Title: "Square Root Decomposition: корневые структуры", URL: "https://ru.algorithmica.org/cs/range-queries/sqrt-structures/", Source: "Алгоритмика"},
				{Title: "Square Root Decomposition: статистики на отрезках", URL: "https://neerc.ifmo.ru/wiki/index.php?title=%D0%A1%D1%82%D0%B0%D1%82%D0%B8%D1%81%D1%82%D0%B8%D0%BA%D0%B8_%D0%BD%D0%B0_%D0%BE%D1%82%D1%80%D0%B5%D0%B7%D0%BA%D0%B0%D1%85._%D0%9A%D0%BE%D1%80%D0%BD%D0%B5%D0%B2%D0%B0%D1%8F_%D1%8D%D0%B2%D1%80%D0%B8%D1%81%D1%82%D0%B8%D0%BA%D0%B0", Source: "Викиконспекты ИТМО"},
				{Title: "Square Root Decomposition", URL: "https://usaco.guide/plat/sqrt", Source: "USACO Guide (англ.)"},
				{Title: "Sqrt Decomposition: запросы и обновления", URL: "https://cp-algorithms.com/data_structures/sqrt_decomposition.html", Source: "cp-algorithms (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "rq1-blocks",
					Title: "Разбиение на блоки длины B = 3: запрос и обновление",
					Frames: []sets.FigureFrame{
						{Caption: "Разбиваем 9 чисел на 3 блока длины B = √9 = 3 и храним сумму каждого блока: blocks = [8, 14, 16].", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 1, 4, 3, 7, 6, 2, 8}},
							{Label: "blocks", Cells: []any{8, 14, 16}, Marked: []int{0, 1, 2}},
						}},
						{Caption: "Запрос суммы на [1..7]: левый хвост (5 + 1 = 6), целый блок 1 (14) и правый хвост (6 + 2 = 8). Итого 28.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 1, 4, 3, 7, 6, 2, 8}, Marked: []int{1, 2, 6, 7}, Window: &[2]int{1, 7}},
							{Label: "blocks", Cells: []any{8, 14, 16}, Marked: []int{1}},
						}},
						{Caption: "Точечное обновление a[4] = 10 (было 3): меняем ровно один элемент и blocks[1] += 7 → 21 за O(1).", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 1, 4, 10, 7, 6, 2, 8}, Marked: []int{4}, Pointers: &sets.Pointers{{Name: "i", Cell: 4}}},
							{Label: "blocks", Cells: []any{8, 21, 16}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "blk", Cell: 1}}},
						}},
						{Caption: "Повторный запрос суммы на [1..7]: левый хвост (6) + blocks[1] (21) + правый хвост (8) = 35.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 1, 4, 10, 7, 6, 2, 8}, Marked: []int{1, 2, 6, 7}, Window: &[2]int{1, 7}},
							{Label: "blocks", Cells: []any{8, 21, 16}, Marked: []int{1}},
						}},
					},
				},
				{
					ID:    "rq1-range-add",
					Title: "Добавление +5 на [1..7] с отложенной добавкой на блок",
					Frames: []sets.FigureFrame{
						{Caption: "Исходно a = [2, 5, 1, 4, 3, 7, 6, 2, 8], blocks = [8, 14, 16], отложенные добавки add = [0, 0, 0].", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 1, 4, 3, 7, 6, 2, 8}},
							{Label: "blocks", Cells: []any{8, 14, 16}},
							{Label: "add", Cells: []any{0, 0, 0}},
						}},
						{Caption: "Прибавляем +5 на [1..7]: в хвостах [1..2] и [6..7] меняем сами элементы, а в целом блоке 1 меняем только add[1] = 5 и blocks[1] += 15.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 10, 6, 4, 3, 7, 11, 7, 8}, Marked: []int{1, 2, 6, 7}, Window: &[2]int{1, 7}},
							{Label: "blocks", Cells: []any{18, 29, 26}, Marked: []int{0, 1, 2}},
							{Label: "add", Cells: []any{0, 5, 0}, Marked: []int{1}},
						}},
						{Caption: "Значение элемента в блоке 1 равно a[i] + add[1] (например a[4] + add[1] = 3 + 5 = 8), а сумма блока уже готова: blocks[1] = 29.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 10, 6, 4, 3, 7, 11, 7, 8}, Marked: []int{4}, Pointers: &sets.Pointers{{Name: "i", Cell: 4}}},
							{Label: "blocks", Cells: []any{18, 29, 26}, Marked: []int{1}},
							{Label: "add", Cells: []any{0, 5, 0}, Marked: []int{1}},
						}},
					},
				},
			},
		},
		{
			Title:         "Итеративное Segment Tree: запросы и обновления за O(log n)",
			Summary:       "Построим итеративное Segment Tree в одном плоском списке по схеме 2v и 2v + 1, научимся отвечать на запросы полуинтервалов [l, r) за O(log n) и сливать некоммутативные узлы.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "bitmasks", Chapter: 1}, {Set: "bitmasks", Chapter: 2}, {Set: "prefix-sums", Chapter: 1}, {Set: "heaps-and-queues", Chapter: 2}, {Set: "dynamic-programming", Chapter: 1}, {Set: "trees", Chapter: 1}},
			Lesson:        lesson2,
			Tasks: []sets.Task{
				{
					URL:        "https://codeforces.com/problemset/problem/339/D",
					Title:      "Xenia and Bit Operations",
					Difficulty: "medium",
					Topics:     []string{"Data Structures", "Tree", "Bit Manipulation", "Segment Tree"},
					Note:       "Codeforces, рейтинг 1700. Размер списка уже степень двойки 2ⁿ. Постройте итеративное Segment Tree снизу вверх, чередуя OR и XOR на каждом уровне от листьев к корню; на запросе (p, b) обновите лист и поднимитесь к корню tree[1]. Время: O(2ⁿ + m · n). Память: O(2ⁿ).",
					Statement: `<p>У Ксении есть последовательность из <code>2<sup>n</sup></code> неотрицательных целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>2<sup>n</sup></sub></code>. Она последовательно сжимает пары соседних чисел до одного числа <code>v</code>:</p><ul><li>на первом шаге каждую пару заменяет побитовым ИЛИ (<code>|</code>), получая <code>2<sup>n − 1</sup></code> чисел;</li><li>на втором шаге каждую пару заменяет побитовым исключающим ИЛИ (<code>^</code>);</li><li>далее операции <code>|</code> и <code>^</code> строго чередуются, пока не останется одно число <code>v</code>.</li></ul><p>Поступают <code>m</code> запросов вида <code>p b</code>: присвоить <code>a<sub>p</sub> = b</code> (изменение сохраняется для следующих запросов) и вывести текущее значение <code>v</code>.</p><h3>Входные данные</h3><p>В первой строке даны целые числа <code>n</code> и <code>m</code> (<code>1 ≤ n ≤ 17</code>, <code>1 ≤ m ≤ 10<sup>5</sup></code>). Во второй строке записаны <code>2<sup>n</sup></code> чисел <code>a<sub>i</sub></code> (<code>0 ≤ a<sub>i</sub> &lt; 2<sup>30</sup></code>). Далее следуют <code>m</code> строк с парами <code>p b</code> (<code>1 ≤ p ≤ 2<sup>n</sup></code>, <code>0 ≤ b &lt; 2<sup>30</sup></code>).</p><h3>Выходные данные</h3><p>Выведите <code>m</code> целых чисел - значение <code>v</code> после каждого запроса.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>2 4
1 6 3 5
1 4
3 4
1 2
1 2</pre><p><strong>Выходные данные:</strong></p><pre>1
3
3
3</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 17</code>, <code>1 ≤ m ≤ 10<sup>5</sup></code>.</li><li><code>0 ≤ a<sub>i</sub>, b &lt; 2<sup>30</sup></code>.</li><li>Ограничение по времени: 2 секунды, по памяти: 256 мегабайт.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "stdio", Cases: []sets.TestCase{
						{Input: "2 4\n1 6 3 5\n1 4\n3 4\n1 2\n1 2\n", Expected: new("1\n3\n3\n3\n")},
						{Input: "1 2\n1 2\n1 4\n2 1\n", Expected: new("6\n5\n")},
						{Input: "3 2\n1 2 3 4 5 6 7 8\n1 8\n8 1\n", Expected: new("13\n13\n")},
						{Input: "2 2\n0 0 0 0\n1 7\n3 7\n", Expected: new("7\n0\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/longest-increasing-subsequence-ii/",
					Number:     new(int64(2407)),
					Title:      "Longest Increasing Subsequence II",
					Difficulty: "hard",
					Topics:     []string{"Array", "Dynamic Programming", "Segment Tree"},
					Note:       "Постройте итеративное Segment Tree максимума по значениям 1..max(nums). Для каждого x найдите максимум dp на [max(1, x − k), x) и обновите dp[x] = max(dp[x], best + 1) за O(log M). Время: O(n log M), где M = max(nums). Память: O(M).",
					Statement: `<p>Дан Array целых чисел <code>nums</code> и целое число <code>k</code>. Найдите длину самой длинной <strong>строго возрастающей</strong> Subsequence списка <code>nums</code>, в которой разность любых двух соседних элементов не превышает <code>k</code>.</p><p>Метод класса <code>Solution</code>: <code>def lengthOfLIS(self, nums: list[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [4,2,1,4,3,4,5,8,15], k = 3
<strong>Выход:</strong> 5</pre><p>Подходит <code>[1, 3, 4, 5, 8]</code> (разности 2, 1, 1, 3 ≤ 3).</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [7,4,5,1,8,12,4,7], k = 5
<strong>Выход:</strong> 4</pre><p>Подходит <code>[4, 5, 8, 12]</code>.</p><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [1,5], k = 1
<strong>Выход:</strong> 1</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code>.</li><li><code>1 ≤ nums[i], k ≤ 10<sup>5</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "lengthOfLIS", Cases: []sets.TestCase{
						{Input: "[[4,2,1,4,3,4,5,8,15],3]", Expected: new("5")},
						{Input: "[[7,4,5,1,8,12,4,7],5]", Expected: new("4")},
						{Input: "[[1,5],1]", Expected: new("1")},
						{Input: "[[1,2,3,4,5],1]", Expected: new("5")},
						{Input: "[[5,4,3,2,1],5]", Expected: new("1")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/create-sorted-array-through-instructions/",
					Number:     new(int64(1649)),
					Title:      "Create Sorted Array through Instructions",
					Difficulty: "hard",
					Topics:     []string{"Array", "Divide and Conquer", "Segment Tree"},
					Note:       "Храните частоты уже вставленных значений в итеративном Segment Tree суммы по 1..max(instructions). Для очередного x сумма на [1, x) даёт число строго меньших, а сумма на [x + 1, max + 1) - число строго больших. Время: O(n log M). Память: O(M).",
					Statement: `<p>Дан Array целых чисел <code>instructions</code>. Изначально есть пустой список <code>nums</code>. Вы по порядку вставляете каждый элемент <code>x = instructions[i]</code> в <code>nums</code> так, чтобы <code>nums</code> оставался отсортированным.</p><p>Стоимость вставки числа <code>x</code> равна минимуму из двух величин: количества уже находящихся в <code>nums</code> чисел, <strong>строго меньших</strong> <code>x</code>, и количества чисел, <strong>строго больших</strong> <code>x</code>.</p><p>Верните суммарную стоимость всех вставок по модулю <code>10<sup>9</sup> + 7</code>.</p><p>Метод класса <code>Solution</code>: <code>def createSortedArray(self, instructions: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> instructions = [1,5,6,2]
<strong>Выход:</strong> 1</pre><p>Вставки 1, 5, 6 стоят 0; при вставке 2 меньше него 1 число (1), больше 2 числа (5, 6), стоимость min(1, 2) = 1.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> instructions = [1,2,3,6,5,4]
<strong>Выход:</strong> 3</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> instructions = [1,3,3,3,2,4,2,1,2]
<strong>Выход:</strong> 4</pre><h3>Ограничения</h3><ul><li><code>1 ≤ instructions.length ≤ 10<sup>5</sup></code>.</li><li><code>1 ≤ instructions[i] ≤ 10<sup>5</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "createSortedArray", Cases: []sets.TestCase{
						{Input: "[[1,5,6,2]]", Expected: new("1")},
						{Input: "[[1,2,3,6,5,4]]", Expected: new("3")},
						{Input: "[[1,3,3,3,2,4,2,1,2]]", Expected: new("4")},
						{Input: "[[5,5,5]]", Expected: new("0")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/380/C",
					Title:      "Sereja and Brackets",
					Difficulty: "hard",
					Topics:     []string{"Data Structures", "Segment Tree"},
					Note:       "Codeforces, рейтинг 2000. Эта задача сложнее других задач главы. В узле храните (пары m, лишние '(' o, лишние ')' c); при слиянии L и R добавляется t = min(L.o, R.c) пар. Поскольку слияние некоммутативно, в итеративном запросе ведите раздельные аккумуляторы res_l и res_r. Время: O(n + m log n). Память: O(n).",
					Statement: `<p>Дана скобочная строка <code>s</code> длины <code>n</code> из символов <code>'('</code> и <code>')'</code> и <code>m</code> запросов вида <code>l r</code> (нумерация с <code>1</code>).</p><p>Для каждого запроса найдите <strong>длину</strong> (число символов) самой длинной правильной скобочной <strong>Subsequence</strong> в отрезке <code>s[l..r]</code>.</p><h3>Входные данные</h3><p>В первой строке записана строка <code>s</code> (<code>1 ≤ |s| ≤ 10<sup>6</sup></code>). Во второй строке дано число <code>m</code> (<code>1 ≤ m ≤ 10<sup>5</sup></code>). Далее следуют <code>m</code> строк с парами <code>l r</code> (<code>1 ≤ l ≤ r ≤ |s|</code>).</p><h3>Выходные данные</h3><p>Выведите <code>m</code> целых чисел - ответы на запросы.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>())(())(())(
7
1 1
2 3
1 2
1 12
8 12
5 11
2 10</pre><p><strong>Выходные данные:</strong></p><pre>0
0
2
10
4
6
6</pre><h3>Ограничения</h3><ul><li><code>1 ≤ |s| ≤ 10<sup>6</sup></code>, <code>1 ≤ m ≤ 10<sup>5</sup></code>.</li><li><code>1 ≤ l ≤ r ≤ |s|</code>.</li><li>Ограничение по времени: 1 секунда, по памяти: 256 мегабайт.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "stdio", Cases: []sets.TestCase{
						{Input: "())(())(())(\n7\n1 1\n2 3\n1 2\n1 12\n8 12\n5 11\n2 10\n", Expected: new("0\n0\n2\n10\n4\n6\n6\n")},
						{Input: "(\n1\n1 1\n", Expected: new("0\n")},
						{Input: "()()\n3\n1 4\n2 3\n1 3\n", Expected: new("4\n0\n2\n")},
						{Input: "))((\n2\n1 4\n2 3\n", Expected: new("0\n0\n")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "rq2-size-pow2", Type: "short", Prompt: "В списке n = 5 элементов. Какую наименьшую степень двойки size берут для итеративного Segment Tree?", Answer: "8",
					Explain: "Степени двойки: 1, 2, 4, 8. Первая степень двойки, не меньшая 5, равна 8 (лишние 3 листа заполняют нейтральным элементом).",
					CommonMistakes: map[string]string{
						"5":  "5 не степень двойки; степень двойки гарантирует упорядоченность узлов слева направо и точные пути в Lazy Propagation.",
						"16": "16 больше необходимого: 8 уже вмещает 5 листьев.",
						"4":  "4 меньше 5 - один элемент не поместится в листья.",
					},
					WrongHint: "Найдите наименьшее число вида 2^k, которое больше или равно 5.",
				},
				{
					ID: "rq2-leaf-index", Type: "short", Prompt: "В 1-индексированном итеративном Segment Tree с size = 8 по какому индексу списка tree лежит исходный элемент a[3] (0-индексация)?", Answer: "11",
					Explain: "Листья начинаются с индекса size = 8, поэтому элемент a[i] хранится в ячейке tree[size + i] = tree[8 + 3] = tree[11].",
					CommonMistakes: map[string]string{
						"3":  "Индекс 3 - внутренний узел (правый ребёнок корня 1), а не лист.",
						"12": "Индексация a начинается с нуля: a[0] в 8, a[1] в 9, a[2] в 10, a[3] в 11.",
					},
					WrongHint: "Прибавьте индекс элемента i = 3 к смещению листьев size = 8.",
				},
				{
					ID: "rq2-update-loop", Type: "code", Prompt: "В точечном обновлении суммы после сдвига pos >>= 1 к родителю как пересчитывается узел tree[pos]?", Language: "python", Code: "while pos > 1:\n    pos >>= 1\n    tree[pos] = ___",
					Options: []string{
						"tree[2 * pos] + tree[2 * pos + 1]",
						"tree[pos - 1] + tree[pos + 1]",
						"tree[pos // 2] + tree[pos]",
					}, Answer: 0,
					Explain: "В 1-индексации дети узла pos всегда стоят в ячейках 2 * pos (левый) и 2 * pos + 1 (правый).",
					OptionExplains: []string{
						"",
						"Соседние индексы pos - 1 и pos + 1 лежат на том же уровне Segment Tree, а не являются детьми узла pos.",
						"pos // 2 - это родитель узла pos, а не его ребёнок.",
					},
				},
				{
					ID: "rq2-lc-odd", Type: "choice", Prompt: "В итеративном запросе по полуинтервалу [lc, rc) зачем при нечётном lc (lc & 1) узел tree[lc] сразу добавляют в ответ и делают lc += 1?",
					Options: []string{
						"Потому что нечётные индексы всегда являются листьями",
						"Чтобы сделать список короче",
						"Нечётный узел lc - правый ребёнок своего родителя, чей левый ребёнок lc − 1 уже левее отрезка, поэтому брать родителя целиком нельзя",
					}, Answer: 2,
					Explain: "Чётный индекс - левый ребёнок (2p), нечётный - правый (2p + 1). Если левый край стоит на правом ребёнке, его родитель вылезает влево за границу запроса.",
					OptionExplains: []string{
						"На каждом уровне половина узлов нечётна (например, внутренний узел 3 - правый ребёнок корня 1).",
						"Список tree вообще не меняется во время запроса.",
						"",
					},
				},
				{
					ID: "rq2-rc-halfopen", Type: "choice", Prompt: "Почему для правой границы полуинтервала [lc, rc) при нечётном rc сначала делают rc -= 1 и только потом берут tree[rc]?",
					Options: []string{
						"Потому что tree[rc] всегда равно нулю",
						"Граница rc не включена в полуинтервал: при нечётном rc последний входящий узел - чётный левый ребёнок rc − 1",
						"Так принято только для минимума, но не для суммы",
					}, Answer: 1,
					Explain: "В полуинтервале [lc, rc) сам индекс rc лежит уже за отрезком. Когда rc нечётно, узел rc − 1 чётный (левый ребёнок), а его брат rc не входит в отрезок, поэтому берём именно rc − 1.",
					OptionExplains: []string{
						"tree[rc] хранит реальную сумму соседнего правого отрезка, который нельзя включать в запрос.",
						"",
						"Полуинтервал [l, r) работает одинаково для любой ассоциативной операции (суммы, минимума, скобок).",
					},
				},
				{
					ID: "rq2-noncomm", Type: "choice", Prompt: "Зачем в Sereja and Brackets (CF 380C) в итеративном запросе заводят два отдельных аккумулятора res_l и res_r?",
					Options: []string{
						"Слияние скобочных отрезков некоммутативно (L + R ≠ R + L): узлы lc идут слева направо, а узлы rc - справа налево",
						"В Python нельзя вернуть кортеж из одного аккумулятора",
						"Чтобы ускорить время запроса с O(log n) до O(1)",
					}, Answer: 0,
					Explain: "Пара '()' образуется только когда '(' левее ')'. Раздельные res_l = merge(res_l, tree[lc]) и res_r = merge(tree[rc], res_r) сохраняют строгий порядок кусков слева направо.",
					OptionExplains: []string{
						"",
						"Проблема не в синтаксисе Python, а в том, что порядок склейки '(' и ')' важен.",
						"Время остаётся O(log n), меняются лишь точность и порядок слияния.",
					},
				},
				{
					ID: "rq2-xenia-root", Type: "choice", Prompt: "В Xenia and Bit Operations (CF 339D) при n = 3 (8 элементов) какая операция выполняется в самом корне tree[1]?",
					Options: []string{"Побитовое XOR (^)", "Побитовое OR (|)", "Сложение (+)"}, Answer: 1,
					Explain: "Уровни снизу вверх чередуются: шаг 1 (высота 1) - OR, шаг 2 - XOR, шаг 3 (корень при n = 3) - снова OR.",
					OptionExplains: []string{
						"XOR выполняется на чётных уровнях (при n = 2, 4, 6...), а при n = 3 корень на 3-м уровне.",
						"",
						"В задаче используются только побитовые операции OR и XOR.",
					},
				},
				{
					ID: "rq2-brackets-merge", Type: "short", Prompt: "В Sereja and Brackets левый отрезок имеет тройку (1, 2, 1) (1 пара, 2 лишних '(', 1 лишняя ')'), а правый - (1, 0, 3). Какова итоговая длина (число символов) правильной Subsequence после их слияния?", Answer: "8",
					Explain: "Новых пар t = min(L.o, R.c) = min(2, 3) = 2. Всего пар m = 1 + 1 + 2 = 4, а длина в символах равна 2 · 4 = 8.",
					CommonMistakes: map[string]string{
						"4": "4 - это количество пар скобок, а задача просит длину Subsequence в символах: 2 · 4 = 8.",
						"6": "Вы забыли умножить 4 на 2 или взяли неверный минимум для новых пар: min(2, 3) = 2.",
					},
					WrongHint: "Посчитайте t = min(L.o, R.c), сложите общее число пар L.m + R.m + t и умножьте на 2.",
				},
			},
			Links: []sets.Link{
				{Title: "Segment Tree: устройство и задачи", URL: "https://ru.algorithmica.org/cs/segment-tree/", Source: "Алгоритмика"},
				{Title: "Итеративное Segment Tree снизу вверх", URL: "https://neerc.ifmo.ru/wiki/index.php?title=%D0%A0%D0%B5%D0%B0%D0%BB%D0%B8%D0%B7%D0%B0%D1%86%D0%B8%D1%8F_%D0%B7%D0%B0%D0%BF%D1%80%D0%BE%D1%81%D0%B0_%D0%B2_%D0%B4%D0%B5%D1%80%D0%B5%D0%B2%D0%B5_%D0%BE%D1%82%D1%80%D0%B5%D0%B7%D0%BA%D0%BE%D0%B2_%D1%81%D0%BD%D0%B8%D0%B7%D1%83", Source: "Викиконспекты ИТМО"},
				{Title: "Point Update Range Sum", URL: "https://usaco.guide/gold/PURS", Source: "USACO Guide (англ.)"},
				{Title: "Segment Tree: теория и реализации", URL: "https://cp-algorithms.com/data_structures/segment_tree.html", Source: "cp-algorithms (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "rq2-build",
					Title: "Итеративное Segment Tree (size = 4): сборка и обновление",
					Frames: []sets.FigureFrame{
						{Caption: "size = 4: кладём элементы a = [2, 5, 1, 4] в листья tree[4..7] (1-индексация 1..7: дети узла v это 2v и 2v + 1).", Rows: []sets.FigureRow{
							{Label: "узел", Cells: []any{1, 2, 3, 4, 5, 6, 7}},
							{Label: "tree", Cells: []any{"?", "?", "?", 2, 5, 1, 4}, Marked: []int{3, 4, 5, 6}},
						}},
						{Caption: "Строим снизу вверх (i = 3, 2, 1): tree[3] = 1 + 4 = 5, tree[2] = 2 + 5 = 7, tree[1] = 7 + 5 = 12.", Rows: []sets.FigureRow{
							{Label: "узел", Cells: []any{1, 2, 3, 4, 5, 6, 7}},
							{Label: "tree", Cells: []any{12, 7, 5, 2, 5, 1, 4}, Marked: []int{0, 1, 2}},
						}},
						{Caption: "Обновляем a[2] = 6: записываем tree[6] = 6 и поднимаемся к корню через деление на 2 (6 → 3 → 1).", Rows: []sets.FigureRow{
							{Label: "узел", Cells: []any{1, 2, 3, 4, 5, 6, 7}},
							{Label: "tree", Cells: []any{12, 7, 5, 2, 5, 6, 4}, Marked: []int{5}, Pointers: &sets.Pointers{{Name: "pos", Cell: 5}}},
						}},
						{Caption: "Пересчитали только предков: tree[3] = 6 + 4 = 10 и tree[1] = 7 + 10 = 17. Изменилось O(log n) узлов.", Rows: []sets.FigureRow{
							{Label: "узел", Cells: []any{1, 2, 3, 4, 5, 6, 7}},
							{Label: "tree", Cells: []any{17, 7, 10, 2, 5, 6, 4}, Marked: []int{0, 2, 5}},
						}},
					},
				},
				{
					ID:    "rq2-query",
					Title: "Запрос суммы на [1..6] снизу вверх: 4 узла вместо 6 листьев",
					Frames: []sets.FigureFrame{
						{Caption: "size = 8, запрос суммы на [1..6] (полуинтервал [1, 7)): ставим lc = 1 + 8 = 9 и rc = 7 + 8 = 15 (правая граница не включена).", Rows: []sets.FigureRow{
							{Label: "узел", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15}},
							{Label: "tree", Cells: []any{31, 9, 22, 4, 5, 14, 8, 3, 1, 4, 1, 5, 9, 2, 6}, Pointers: &sets.Pointers{{Name: "lc", Cell: 8}, {Name: "rc", Cell: 14}}},
						}},
						{Caption: "Шаг 1: lc = 9 нечётен → берём tree[9] = 1 и lc = 10; rc = 15 нечётен → rc = 14, берём tree[14] = 2. Делим на 2: lc = 5, rc = 7. Сумма = 3.", Rows: []sets.FigureRow{
							{Label: "узел", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15}},
							{Label: "tree", Cells: []any{31, 9, 22, 4, 5, 14, 8, 3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{8, 13}, Pointers: &sets.Pointers{{Name: "lc", Cell: 4}, {Name: "rc", Cell: 6}}},
						}},
						{Caption: "Шаг 2: lc = 5 нечётен → берём tree[5] = 5 (сумма [2..3]), lc = 6; rc = 7 нечётен → rc = 6, берём tree[6] = 14 (сумма [4..5]). Делим на 2: lc = rc = 3, стоп! Итого 1 + 2 + 5 + 14 = 22.", Rows: []sets.FigureRow{
							{Label: "узел", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15}},
							{Label: "tree", Cells: []any{31, 9, 22, 4, 5, 14, 8, 3, 1, 4, 1, 5, 9, 2, 6}, Marked: []int{4, 5, 8, 13}},
						}},
					},
				},
			},
		},
		{
			Title:         "Lazy Propagation: массовые обновления на отрезке за O(log n)",
			Summary:       "Освоим отложенные метки (Lazy Propagation) в итеративном Segment Tree через три функции apply, push и pull для массового прибавления, инверсии битов и присваивания на отрезке.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "bitmasks", Chapter: 1}, {Set: "bitmasks", Chapter: 2}, {Set: "prefix-sums", Chapter: 3}, {Set: "range-queries", Chapter: 1}},
			Lesson:        lesson3,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/handling-sum-queries-after-update/",
					Number:     new(int64(2569)),
					Title:      "Handling Sum Queries After Update",
					Difficulty: "hard",
					Topics:     []string{"Array", "Segment Tree"},
					Note:       "Храните в итеративном Lazy Segment Tree число единиц ones[v], длину узла seg_len[v] и отложенный бит flip[v]. Запрос типа 1 инвертирует [l, r + 1) за O(log n), тип 2 прибавляет ones[1] · p к скалярной сумме sum2 за O(1), тип 3 добавляет sum2 в ответ. Время: O(n + q log n). Память: O(n).",
					Statement: `<p>Даны два Array целых чисел <code>nums1</code> (из нулей и единиц) и <code>nums2</code> одинаковой длины <code>n</code>, а также список запросов <code>queries</code> трёх типов:</p><ul><li><code>[1, l, r]</code> - инвертировать все биты <code>nums1[i]</code> (<code>0 ↔ 1</code>) на отрезке <code>l ≤ i ≤ r</code>;</li><li><code>[2, p, 0]</code> - для всех <code>0 ≤ i &lt; n</code> прибавить <code>nums1[i] · p</code> к <code>nums2[i]</code>;</li><li><code>[3, 0, 0]</code> - записать в ответ текущую сумму всех элементов <code>nums2</code>.</li></ul><p>Верните список ответов на все запросы третьего типа.</p><p>Метод класса <code>Solution</code>: <code>def handleQuery(self, nums1: list[int], nums2: list[int], queries: list[list[int]]) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums1 = [1,0,1], nums2 = [0,0,0], queries = [[1,1,1],[2,1,0],[3,0,0]]
<strong>Выход:</strong> [3]</pre><p>После инверсии индекса 1 список nums1 = [1, 1, 1], тип 2 прибавляет 3 · 1 = 3 к сумме nums2.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums1 = [1], nums2 = [5], queries = [[2,0,0],[3,0,0]]
<strong>Выход:</strong> [5]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums1.length == nums2.length ≤ 10<sup>5</sup></code>.</li><li><code>1 ≤ queries.length ≤ 10<sup>5</sup></code>, <code>queries[i].length == 3</code>.</li><li><code>0 ≤ nums1[i] ≤ 1</code>, <code>0 ≤ nums2[i] ≤ 10<sup>9</sup></code>, <code>0 ≤ p ≤ 10<sup>6</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "handleQuery", Cases: []sets.TestCase{
						{Input: "[[1,0,1],[0,0,0],[[1,1,1],[2,1,0],[3,0,0]]]", Expected: new("[3]")},
						{Input: "[[1],[5],[[2,0,0],[3,0,0]]]", Expected: new("[5]")},
						{Input: "[[1,0,1,0],[1,2,3,4],[[1,0,1],[2,3,0],[3,0,0],[1,1,2],[2,5,0],[3,0,0]]]", Expected: new("[16,16]")},
						{Input: "[[0,0,0],[10,20,30],[[1,0,2],[2,2,0],[3,0,0]]]", Expected: new("[66]")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/356/A",
					Title:      "Knight Tournament",
					Difficulty: "medium",
					Topics:     []string{"Data Structures", "Segment Tree", "Union Find"},
					Note:       "Codeforces, рейтинг 1500. Обрабатывайте бои в обратном порядке (m − 1 .. 0) в итеративном Lazy Segment Tree присваивания: каждый бой (l, r, x) делает push по краям и записывает x на [l − 1, x − 1) и [x, r), после чего один проход сверху вниз спускает метки в листья. Время: O(n + m log n). Память: O(n).",
					Statement: `<p>В турнире участвуют <code>n</code> рыцарей с номерами от <code>1</code> до <code>n</code> и проходит <code>m</code> боёв. В <code>i</code>-м бою сражаются все ещё не выбывшие рыцари с номерами от <code>l<sub>i</sub></code> до <code>r<sub>i</sub></code> включительно; победителем становится рыцарь <code>x<sub>i</sub></code> (<code>l<sub>i</sub> ≤ x<sub>i</sub> ≤ r<sub>i</sub></code>), а остальные участники боя выбывают.</p><p>Гарантируется, что в каждом бою участвуют хотя бы два рыцаря, и после всех боёв остаётся ровно один победитель турнира. Для каждого рыцаря выведите номер рыцаря, который его победил (или <code>0</code> для победителя турнира).</p><h3>Входные данные</h3><p>В первой строке даны целые числа <code>n</code> и <code>m</code> (<code>2 ≤ n ≤ 3 · 10<sup>5</sup></code>, <code>1 ≤ m ≤ 3 · 10<sup>5</sup></code>). Далее следуют <code>m</code> строк вида <code>l<sub>i</sub> r<sub>i</sub> x<sub>i</sub></code> (<code>1 ≤ l<sub>i</sub> &lt; r<sub>i</sub> ≤ n</code>, <code>l<sub>i</sub> ≤ x<sub>i</sub> ≤ r<sub>i</sub></code>).</p><h3>Выходные данные</h3><p>Выведите <code>n</code> чисел через пробел.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>4 3
1 2 1
1 3 3
1 4 4</pre><p><strong>Выходные данные:</strong></p><pre>3 1 4 0</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>8 4
3 5 4
3 7 6
2 8 8
1 8 1</pre><p><strong>Выходные данные:</strong></p><pre>0 8 4 6 4 8 6 1</pre><h3>Ограничения</h3><ul><li><code>2 ≤ n ≤ 3 · 10<sup>5</sup></code>, <code>1 ≤ m ≤ 3 · 10<sup>5</sup></code>.</li><li>Ограничение по времени: 3 секунды, по памяти: 256 мегабайт.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "stdio", Cases: []sets.TestCase{
						{Input: "4 3\n1 2 1\n1 3 3\n1 4 4\n", Expected: new("3 1 4 0\n")},
						{Input: "8 4\n3 5 4\n3 7 6\n2 8 8\n1 8 1\n", Expected: new("0 8 4 6 4 8 6 1\n")},
						{Input: "2 1\n1 2 1\n", Expected: new("0 1\n")},
						{Input: "3 2\n1 2 2\n2 3 3\n", Expected: new("2 3 0\n")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/52/C",
					Title:      "Circular RMQ",
					Difficulty: "hard",
					Topics:     []string{"Data Structures", "Segment Tree", "Range Minimum/Maximum Query"},
					Note:       "Codeforces, рейтинг 2200. Эта задача сложнее других задач главы. Итеративное Lazy Segment Tree с mn и add (0-индексация отрезков!). Читайте операции построчно (2 числа - rmq, 3 числа - inc); при lf > rg разбивайте циклический отрезок на [lf, n) и [0, rg + 1). Время: O(n + m log n). Память: O(n).",
					Statement: `<p>Дан циклический Array из <code>n</code> целых чисел <code>a<sub>0</sub>, a<sub>1</sub>, ..., a<sub>n − 1</sub></code> (индексация с нуля; за элементом <code>n − 1</code> следует элемент <code>0</code>).</p><p>Обработайте <code>m</code> операций двух видов:</p><ul><li><code>lf rg</code> (два числа в строке) - вывести минимум на циклическом отрезке от <code>lf</code> до <code>rg</code> включительно;</li><li><code>lf rg v</code> (три числа в строке) - прибавить целое число <code>v</code> ко всем элементам на циклическом отрезке от <code>lf</code> до <code>rg</code> включительно.</li></ul><p>Если <code>lf &gt; rg</code>, циклический отрезок состоит из двух частей: <code>[lf..n − 1]</code> и <code>[0..rg]</code>.</p><h3>Входные данные</h3><p>В первой строке дано <code>n</code> (<code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>), во второй - <code>n</code> целых чисел <code>a<sub>i</sub></code> (<code>−10<sup>6</sup> ≤ a<sub>i</sub> ≤ 10<sup>6</sup></code>), в третьей - <code>m</code> (<code>0 ≤ m ≤ 2 · 10<sup>5</sup></code>). Далее идут <code>m</code> строк с операциями (<code>0 ≤ lf, rg ≤ n − 1</code>, <code>−10<sup>6</sup> ≤ v ≤ 10<sup>6</sup></code>).</p><h3>Выходные данные</h3><p>Для каждой операции <code>rmq</code> выведите минимальное значение в отдельной строке.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>4
1 2 3 4
4
3 0
3 0 -1
0 1
2 1</pre><p><strong>Выходные данные:</strong></p><pre>1
0
0</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>, <code>0 ≤ m ≤ 2 · 10<sup>5</sup></code>.</li><li><code>−10<sup>6</sup> ≤ a<sub>i</sub>, v ≤ 10<sup>6</sup></code>.</li><li>Ограничение по времени: 1,5 секунды, по памяти: 256 мегабайт.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "stdio", Cases: []sets.TestCase{
						{Input: "4\n1 2 3 4\n4\n3 0\n3 0 -1\n0 1\n2 1\n", Expected: new("1\n0\n0\n")},
						{Input: "3\n5 1 3\n3\n0 2 2\n1 2\n2 0\n", Expected: new("3\n5\n")},
						{Input: "1\n-5\n2\n0 0 -10\n0 0\n", Expected: new("-15\n")},
						{Input: "5\n10 20 30 40 50\n4\n3 1 -15\n0 4\n2 3 5\n2 1\n", Expected: new("-5\n-5\n")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "rq3-why-lazy", Type: "choice", Prompt: "Что делает Lazy Propagation, когда отрезок обновления целиком покрывает внутренний узел v?",
					Options: []string{
						"Сразу спускается во все листья поддерева v и обновляет их по одному",
						"Удаляет узел v из Segment Tree",
						"Обновляет агрегат узла v за O(1) и сохраняет отложенную метку в lazy[v], не спускаясь в поддерево",
					}, Answer: 2,
					Explain: "Остановка на полностью накрытых узлах сокращает число посещённых вершин с O(n) до O(log n). Дети получат метку позже, только когда до них дойдёт push.",
					OptionExplains: []string{
						"Спуск до всех листьев занял бы O(n) на один запрос - в этом и была проблема обычного Segment Tree.",
						"Структура Segment Tree неизменна.",
						"",
					},
				},
				{
					ID: "rq3-push-dir", Type: "code", Prompt: "В каком порядке сдвигов shift функция push(node) должна проходить по предкам листа node, чтобы метки спускались сверху вниз?", Language: "python", Code: "for shift in ___:\n    p = node >> shift",
					Options: []string{
						"range(1, height + 1)",
						"range(height, 0, -1)",
						"range(0, height)",
					}, Answer: 1,
					Explain: "node >> height даёт корень 1, затем node >> (height - 1) - его ребёнка и так далее до родителя node >> 1. Сначала спускаются верхние (более старые) метки.",
					OptionExplains: []string{
						"Порядок от 1 до height идёт снизу вверх: старая метка в корне не успеет дойти до родителя до того, как мы спустим его собственную метку.",
						"",
						"Сдвиг shift = 0 даёт сам лист node (у листьев нет детей для спуска), и направление тоже снизу вверх.",
					},
				},
				{
					ID: "rq3-two-paths", Type: "choice", Prompt: "Зачем перед обновлением или запросом на [l0, r0) достаточно вызвать push ровно для двух листьев: push(l0) и push(r0 - 1)?",
					Options: []string{
						"Все строгие предки любого узла из разбиения [l0, r0) лежат на пути от корня к l0 или на пути от корня к r0 − 1",
						"Отложенные метки хранятся только в левом и правом листьях",
						"В Segment Tree всегда не больше двух внутренних узлов",
					}, Answer: 0,
					Explain: "Каждый узел, взятый на левой границе lc, имеет родителя, содержащего l0; каждый узел на правой границе rc имеет родителя, содержащего r0 − 1. Два спуска очищают всех предков сверху.",
					OptionExplains: []string{
						"",
						"Метки могут лежать в любом внутреннем узле, а не только в листьях (у листьев меток вообще нет).",
						"Внутренних узлов size − 1 (до сотен тысяч), но предков у границ ровно по O(log n).",
					},
				},
				{
					ID: "rq3-flip-ones", Type: "short", Prompt: "В Handling Sum Queries After Update узел отвечает за отрезок длины seg_len = 8 и содержит ones = 3 единицы. Сколько единиц окажется в этом узле после одной операции инверсии (flip)?", Answer: "5",
					Explain: "Все 3 единицы станут нулями, а оставшиеся 8 − 3 = 5 нулей станут единицами: ones = seg_len − ones = 8 − 3 = 5.",
					CommonMistakes: map[string]string{
						"3": "3 - это исходное число единиц до инверсии.",
						"8": "8 - это полная длина отрезка, но 3 бывшие единицы стали нулями.",
					},
					WrongHint: "Вычтите текущее число единиц (3) из длины отрезка узла (8).",
				},
				{
					ID: "rq3-flip-twice", Type: "choice", Prompt: "На один и тот же внутренний узел пришли две подряд отложенные инверсии битов (flip). Чему должна стать равна его метка flip[node]?",
					Options: []string{
						"2 (нужно будет инвертировать детей дважды)",
						"1 (вторая инверсия игнорируется)",
						"0 (две инверсии отменяют друг друга: flip[node] ^= 1)",
					}, Answer: 2,
					Explain: "Двойное переключение 0 → 1 → 0 возвращает исходный бит, поэтому накопление метки задаётся операцией XOR 1.",
					OptionExplains: []string{
						"Две инверсии ничего не меняют, хранить счётчик 2 и зря спускать его вниз не нужно.",
						"Если игнорировать вторую инверсию, биты останутся перевёрнутыми вместо исходных.",
						"",
					},
				},
				{
					ID: "rq3-knights-order", Type: "choice", Prompt: "В Knight Tournament (CF 356A) зачем обрабатывать бои в обратном порядке (от последнего m − 1 к первому 0)?",
					Options: []string{
						"Чтобы победитель последнего боя получил номер 1",
						"Чтобы более ранний бой пришёл позже и перезаписал более поздние присваивания на [l..x − 1] и [x + 1..r]",
						"Потому что входные данные отсортированы по убыванию",
					}, Answer: 1,
					Explain: "Рыцаря выбивает его первый бой. При обратном проходе более ранний бой выполняется последним и просто затирает поверх любой поздний бой, сводя задачу к обычному присваиванию на отрезке.",
					OptionExplains: []string{
						"Победитель турнира x_m ни в одном бою не попадает ни в [l..x − 1], ни в [x + 1..r], поэтому его ответ остаётся 0.",
						"",
						"Бои во входе идут в хронологическом порядке (от первого к последнему).",
					},
				},
				{
					ID: "rq3-circular-split", Type: "choice", Prompt: "В Circular RMQ (CF 52C) пришёл запрос с 0-индексами lf = 3 и rg = 0 при n = 4. На какие два обычных полуинтервала он распадается?",
					Options: []string{
						"[3, 4) и [0, 1)",
						"[0, 3) и [3, 4)",
						"[3, 4) и [0, 0)",
					}, Answer: 0,
					Explain: "При lf > rg циклический отрезок идёт от lf до конца списка ([lf, n) = [3, 4)) и от начала списка до rg включительно ([0, rg + 1) = [0, 1)).",
					OptionExplains: []string{
						"",
						"[0, 3) захватывает индексы 1 и 2, которых нет в циклическом отрезке 3 → 0.",
						"Полуинтервал [0, 0) пуст и потеряет элемент с индексом 0.",
					},
				},
				{
					ID: "rq3-min-after-add", Type: "short", Prompt: "Дан список a = [2, 5, 1, 4]. К отрезку [0..2] прибавили +3. Чему равен минимум на отрезке [1..2]?", Answer: "4",
					Explain: "После прибавления +3 на [0..2] список стал [5, 8, 4, 4]. Минимум на [1..2] равен min(8, 4) = 4.",
					CommonMistakes: map[string]string{
						"1": "1 - это минимум до прибавления +3.",
						"5": "5 стоит на индексе 0, который левее отрезка [1..2], и к тому же 4 меньше 5.",
						"8": "8 = 5 + 3 - это значение на индексе 1, а на индексе 2 лежит 1 + 3 = 4.",
					},
					WrongHint: "Прибавьте 3 к элементам на индексах 1 и 2 (это 5 и 1) и возьмите минимум.",
				},
			},
			Links: []sets.Link{
				{Title: "Lazy Propagation: отложенные операции в Segment Tree", URL: "https://ru.algorithmica.org/cs/segment-tree/lazy-propagation/", Source: "Алгоритмика"},
				{Title: "Массовые обновления в Segment Tree", URL: "https://neerc.ifmo.ru/wiki/index.php?title=%D0%9D%D0%B5%D1%81%D0%BE%D0%B3%D0%BB%D0%B0%D1%81%D0%BE%D0%B2%D0%B0%D0%BD%D0%BD%D1%8B%D0%B5_%D0%BF%D0%BE%D0%B4%D0%B4%D0%B5%D1%80%D0%B5%D0%B2%D1%8C%D1%8F._%D0%A0%D0%B5%D0%B0%D0%BB%D0%B8%D0%B7%D0%B0%D1%86%D0%B8%D1%8F_%D0%BC%D0%B0%D1%81%D1%81%D0%BE%D0%B2%D0%BE%D0%B3%D0%BE_%D0%BE%D0%B1%D0%BD%D0%BE%D0%B2%D0%BB%D0%B5%D0%BD%D0%B8%D1%8F", Source: "Викиконспекты ИТМО"},
				{Title: "Range Update Range Query (Lazy Propagation)", URL: "https://usaco.guide/plat/RURQ", Source: "USACO Guide (англ.)"},
				{Title: "Segment Tree: Range Updates и Lazy Propagation", URL: "https://cp-algorithms.com/data_structures/segment_tree.html#range-updates-lazy-propagation", Source: "cp-algorithms (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "rq3-lazy",
					Title: "Lazy Propagation: отложенная добавка add[2] и спуск push(5)",
					Frames: []sets.FigureFrame{
						{Caption: "size = 4, a = [2, 5, 1, 4]. Храним минимум mn[1..7] и отложенную добавку add[1..7] = 0.", Rows: []sets.FigureRow{
							{Label: "узел", Cells: []any{1, 2, 3, 4, 5, 6, 7}},
							{Label: "mn", Cells: []any{1, 2, 1, 2, 5, 1, 4}},
							{Label: "add", Cells: []any{0, 0, 0, 0, 0, 0, 0}},
						}},
						{Caption: "Прибавляем +3 на [0..2] (листья [4, 7)): ставим add[2] = 3 (mn[2] = 5) и обновляем лист 6 (mn[6] = 4); pull обновляет mn[3] = 4, mn[1] = 4. Листья 4 и 5 не трогали!", Rows: []sets.FigureRow{
							{Label: "узел", Cells: []any{1, 2, 3, 4, 5, 6, 7}},
							{Label: "mn", Cells: []any{4, 5, 4, 2, 5, 4, 4}, Marked: []int{0, 1, 2, 5}},
							{Label: "add", Cells: []any{0, 3, 0, 0, 0, 0, 0}, Marked: []int{1}},
						}},
						{Caption: "Запрос min на [1..2] (листья [5, 7)): push(5) спускает add[2] = 3 в листья 4 и 5 (mn[4] = 5, mn[5] = 8, add[2] = 0). Берём min(mn[5], mn[6]) = min(8, 4) = 4.", Rows: []sets.FigureRow{
							{Label: "узел", Cells: []any{1, 2, 3, 4, 5, 6, 7}},
							{Label: "mn", Cells: []any{4, 5, 4, 5, 8, 4, 4}, Marked: []int{3, 4, 5}},
							{Label: "add", Cells: []any{0, 0, 0, 0, 0, 0, 0}, Marked: []int{1}},
						}},
					},
				},
			},
		},
	},
}
