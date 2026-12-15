// Package bitmasks is the learning set "Bitmasks".
package bitmasks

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

// Set is the content of the learning set.
var Set = sets.LearningSet{
	Slug:    "bitmasks",
	Title:   "Bitmasks",
	Group:   "Комбинаторика",
	Summary: "Как записать несколько ответов «да» или «нет» одним числом? Научимся менять отдельные биты, находить различия с помощью XOR и перебирать наборы по маскам.",
	Topics:  []string{"Bit Manipulation", "Counting", "Enumeration", "Combinatorics"},
	Chapters: []sets.Chapter{
		{
			Title:         "Биты, сдвиги и флаги",
			Summary:       "Запишем состояние ламп в двоичном виде. Прочитаем один бит, включим и выключим его. Проверим, как ширина маски влияет на результат.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}},
			Lesson:        lesson1,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/number-of-even-and-odd-bits/",
					Number:     new(int64(2595)),
					Title:      "Number of Even and Odd Bits",
					Difficulty: "easy",
					Topics:     []string{"Bit Manipulation"},
					Note:       "У числа 50 запись 110010. Единицы на местах 1, 4 и 5 дают одну на чётном месте и две на нечётных. После каждого сдвига меняйте номер счётчика. Время: O(w) для w битов, не больше 10 шагов. Память: O(1), два счётчика и номер.",
					Statement: `<p>Дано положительное целое число <code>n</code>. Пронумеруйте биты его двоичной записи <strong>справа налево, начиная с 0</strong>.</p><p>Посчитайте, на скольких чётных местах стоит 1 и на скольких нечётных местах стоит 1. Верните Array <code>[even, odd]</code> из этих двух чисел в указанном порядке.</p><p>Метод класса <code>Solution</code>: <code>def evenOddBit(self, n: int) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 50
<strong>Выход:</strong> [1,2]</pre><p>В записи <code>110010</code> единицы стоят на местах 1, 4 и 5.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 2
<strong>Выход:</strong> [0,1]</pre><p>В записи <code>10</code> единственная единица стоит на месте 1.</p><h3>Ограничения</h3><p><code>1 ≤ n ≤ 1000</code>.</p>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "evenOddBit", Cases: []sets.TestCase{
						{Input: "[50]", Expected: new("[1,2]")},
						{Input: "[2]", Expected: new("[0,1]")},
						{Input: "[1]", Expected: new("[1,0]")},
						{Input: "[21]", Expected: new("[3,0]")},
						{Input: "[102]", Expected: new("[2,2]")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/61/A",
					Title:      "Ultra-Fast Mathematician",
					Difficulty: "easy",
					Topics:     []string{"String", "Bit Manipulation", "Implementation"},
					Note:       "Codeforces, рейтинг 800. Сравните цифры на каждом месте по правилу XOR. Для 1110 и 1010 получите 0100. Если перевести ответ в число, пропадёт первый ноль. Время: O(n) для строк длины n. Память: O(n) для временного списка цифр. Строка ответа занимает отдельно O(n).",
					Statement: `<p>Шапур дал вам два числа одинаковой длины из нулей и единиц. Запишите ответ той же длины. На каждом месте пишите 1, если цифры на этом месте разные, и 0, если они совпадают.</p><h3>Входные данные</h3><p>Две строки, в каждой по одному числу. Оба числа могут начинаться с нулей.</p><h3>Выходные данные</h3><p>Выведите одну строку. Сохраните все нули слева.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>1010100
0100101</pre><p><strong>Выходные данные:</strong></p><pre>1110001</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>000
111</pre><p><strong>Выходные данные:</strong></p><pre>111</pre><h3>Пример 3</h3><p><strong>Входные данные:</strong></p><pre>1110
1010</pre><p><strong>Выходные данные:</strong></p><pre>0100</pre><h3>Пример 4</h3><p><strong>Входные данные:</strong></p><pre>01110
01100</pre><p><strong>Выходные данные:</strong></p><pre>00010</pre><h3>Ограничения</h3><p>Длина каждой строки от 1 до 100. Обе строки содержат только цифры 0 и 1 и имеют равную длину.</p>`,
					Tests: &sets.TaskTests{Mode: "stdio", Cases: []sets.TestCase{
						{Input: "1010100\n0100101\n", Expected: new("1110001\n")},
						{Input: "000\n111\n", Expected: new("111\n")},
						{Input: "1110\n1010\n", Expected: new("0100\n")},
						{Input: "01110\n01100\n", Expected: new("00010\n")},
						{Input: "001\n001\n", Expected: new("000\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/number-complement/",
					Number:     new(int64(476)),
					Title:      "Number Complement",
					Difficulty: "easy",
					Topics:     []string{"Bit Manipulation"},
					Note:       "Для 5 меняем три бита: 101 ^ 111 даёт 010. Ширину w даёт num.bit_length(), маску из единиц даёт (1 << w) − 1. Время: O(1) при ширине до 31 бита. Память: O(1) для ширины и маски.",
					Statement: `<p>Дано положительное целое число <code>num</code>. Запишите его в двоичном виде без нулей слева. Замените каждую единицу на ноль и каждый ноль на единицу. Верните полученное целое число.</p><p>Метод класса <code>Solution</code>: <code>def findComplement(self, num: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> num = 5
<strong>Выход:</strong> 2</pre><p>Из <code>101</code> получается <code>010</code>, то есть 2.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> num = 1
<strong>Выход:</strong> 0</pre><p>У числа 1 меняется только один бит.</p><h3>Ограничения</h3><p><code>1 ≤ num &lt; 2<sup>31</sup></code>.</p>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "findComplement", Cases: []sets.TestCase{
						{Input: "[5]", Expected: new("2")},
						{Input: "[1]", Expected: new("0")},
						{Input: "[8]", Expected: new("7")},
						{Input: "[31]", Expected: new("0")},
						{Input: "[10]", Expected: new("5")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "bm1-weights", Type: "short", Prompt: "Горят только лампы с номерами 0, 1 и 3. Какое десятичное число хранит маска?", Answer: "11",
					Explain: "Лампы 0, 1 и 3 имеют веса 1, 2 и 8. Сумма равна 1 + 2 + 8 = 11.",
					CommonMistakes: map[string]string{
						"4":    "Сложены номера 0 + 1 + 3. Складывать нужно веса на этих местах.",
						"1011": "Это верная двоичная запись. Переведите её в десятичное число, сложив веса единиц.",
					},
					WrongHint: "Подпишите под лампами справа налево веса 1, 2, 4, 8. Пропустите выключенную лампу 2.",
				},
				{
					ID: "bm1-shift", Type: "code", Prompt: "Что напечатает Python?", Language: "python", Code: "print(0b1101 >> 2)", Options: []string{"1", "3", "52"}, Answer: 1,
					Explain:        "После первого сдвига остаётся 110, после второго 11. Это 2 + 1 = 3.",
					OptionExplains: []string{"Одна единица осталась бы после трёх сдвигов. Здесь убираем только две цифры.", "", "52 получается при сдвиге 13 влево. Знак >> убирает цифры справа."},
				},
				{
					ID: "bm1-digit", Type: "code", Prompt: "Как получить именно цифру 0 или 1 на месте i для любой маски?", Language: "python", Code: "digit = ___",
					Options: []string{"mask & (1 << i)", "mask >> i", "(mask >> i) & 1"}, Answer: 2,
					Explain:        "Сдвиг переносит нужный бит на место 0. AND с единицей убирает все места левее него.",
					OptionExplains: []string{"Если бит 2 включён, получится его вес 4. Число 4 не равно цифре 1.", "Старшие биты тоже останутся. Например, 13 >> 2 даёт 3.", ""},
				},
				{
					ID: "bm1-and", Type: "short", Prompt: "Чему равно 12 & 10? Ответ дайте в десятичной записи.", Answer: "8",
					Explain:        "Запишем 12 как 1100, а 10 как 1010. Только в столбце веса 8 стоят две единицы. AND даёт 1000, то есть 8.",
					CommonMistakes: map[string]string{"14": "Вы оставили все единицы, как при OR. Для AND нужны две единицы в одном столбце.", "6": "В столбцах с весами 4 и 2 цифры разные. Их выделяет XOR, а не AND."},
					WrongHint:      "Выровняйте записи 1100 и 1010 по правому краю. Сложите веса столбцов, где обе цифры равны 1.",
				},
				{
					ID: "bm1-set", Type: "choice", Prompt: "Бит 1 надо включить. Возможно, он уже включён. Какая команда верна в обоих случаях?",
					Options: []string{"mask |= 2", "mask ^= 2", "mask += 2"}, Answer: 0,
					Explain:        "У двойки запись 10. OR с единицей ставит 1 на месте 1, а OR с нулём оставляет все остальные биты как были.",
					OptionExplains: []string{"", "XOR переключает бит. Уже включённый бит погаснет.", "Если маска равна 2, получится 4. Перенос погасит нужный бит и включит соседний."},
				},
				{
					ID: "bm1-clear", Type: "code", Prompt: "Что напечатает код?", Language: "python", Code: "mask = 0b1110\nmask &= ~(1 << 2)\nprint(mask)",
					Options: []string{"4", "10", "12"}, Answer: 1,
					Explain:        "У бита 2 вес 4. После ~ в четырёх младших местах получаем 1011. AND с 1110 даёт 1010, то есть 8 + 2 = 10.",
					OptionExplains: []string{"4 получилось бы без знака ~. Здесь убираем этот бит, а не оставляем только его.", "", "12 получается, если выключить бит веса 2. У бита с номером 2 вес 4."},
				},
				{
					ID: "bm1-toggle", Type: "choice", Prompt: "Какая операция даёт 1 на месте, где цифры разные, и 0 там, где они совпадают?",
					Options: []string{"AND", "OR", "XOR"}, Answer: 2,
					Explain:        "Для пар 01 и 10 нужен результат 1, а для 00 и 11 нужен 0. Это четыре случая XOR.",
					OptionExplains: []string{"AND даёт 1 только для двух единиц. Для 01 он даст 0.", "OR подходит для 01 и 10, но даёт 1 и для двух одинаковых единиц.", ""},
				},
				{
					ID: "bm1-width", Type: "short", Prompt: "У числа 6 заменили все биты на противоположные в записи ровно из четырёх битов. Какое десятичное число получилось?", Answer: "9",
					Explain:        "Запись 6 из четырёх битов равна 0110. Меняем все четыре цифры, получаем 1001. Это 8 + 1 = 9.",
					CommonMistakes: map[string]string{"1": "Вы изменили только 110. По условию нужно изменить и ноль слева.", "-7": "Вы применили ~6 без ограничения ширины. Оставьте только четыре младших бита."},
					WrongHint:      "Сначала допишите слева ноль до четырёх мест. Для смены всех четырёх битов возьмите XOR с 1111 в двоичной записи.",
				},
			},
			Links: []sets.Link{
				{Title: "Двоичная запись числа: bin", URL: "https://docs.python.org/3.14/library/functions.html#bin", Source: "Python docs (англ.)"},
				{Title: "Сдвиги и операции над битами целых чисел", URL: "https://docs.python.org/3.14/library/stdtypes.html#bitwise-operations-on-integer-types", Source: "Python docs (англ.)"},
				{Title: "Длина двоичной записи: int.bit_length", URL: "https://docs.python.org/3.14/library/stdtypes.html#int.bit_length", Source: "Python docs (англ.)"},
			},
			Figures: []sets.Figure{
				{ID: "bm-flags", Title: "Меняем по одной лампе", Frames: []sets.FigureFrame{
					{Caption: "Включаем лампу 1. OR с 010 меняет 5 на 7.", Rows: []sets.FigureRow{
						{Label: "Номер", Cells: []any{2, 1, 0}, Marked: []int{1}},
						{Label: "До", Cells: []any{1, 0, 1}},
						{Label: "После", Cells: []any{1, 1, 1}, Marked: []int{1}},
					}},
					{Caption: "Выключаем лампу 2. AND с 011 меняет 7 на 3.", Rows: []sets.FigureRow{
						{Label: "Номер", Cells: []any{2, 1, 0}, Marked: []int{0}},
						{Label: "До", Cells: []any{1, 1, 1}},
						{Label: "После", Cells: []any{0, 1, 1}, Marked: []int{0}},
					}},
					{Caption: "Переключаем лампу 0. XOR с 001 меняет 3 на 2.", Rows: []sets.FigureRow{
						{Label: "Номер", Cells: []any{2, 1, 0}, Marked: []int{2}},
						{Label: "До", Cells: []any{0, 1, 1}},
						{Label: "После", Cells: []any{0, 1, 0}, Marked: []int{2}},
					}},
					{Caption: "Ещё раз применяем XOR с 001. Лампа 0 снова горит, ответ 3.", Rows: []sets.FigureRow{
						{Label: "Номер", Cells: []any{2, 1, 0}, Marked: []int{2}},
						{Label: "До", Cells: []any{0, 1, 0}},
						{Label: "После", Cells: []any{0, 1, 1}, Marked: []int{2}},
					}},
				}},
			},
		},
		{
			Title:         "Единичные биты и XOR",
			Summary:       "Узнаем, как за один шаг проверить, что число является степенью двойки. С помощью XOR посчитаем отличия двух чисел и найдём число без пары.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}},
			Lesson:        lesson2,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/number-of-1-bits/",
					Number:     new(int64(191)),
					Title:      "Number of 1 Bits",
					Difficulty: "easy",
					Topics:     []string{"Bit Manipulation", "Divide and Conquer"},
					Note:       "При каждом n &= n − 1 исчезает самая правая единица. Для 11 получаем 11 → 10 → 8 → 0, ответ 3. Сравните с n.bit_count(). Время: O(k) для k единиц, до 31 шага. Память: O(1), один счётчик.",
					Statement: `<p>Дано положительное целое число <code>n</code>. Верните количество единиц в его двоичной записи.</p><p>Метод класса <code>Solution</code>: <code>def hammingWeight(self, n: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 11
<strong>Выход:</strong> 3</pre><p>В записи <code>1011</code> три единицы.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 128
<strong>Выход:</strong> 1</pre><p>В записи <code>10000000</code> одна единица.</p><h3>Пример 3</h3><pre><strong>Вход:</strong> n = 2147483645
<strong>Выход:</strong> 30</pre><p>Из 31 бита только бит 1 равен нулю.</p><h3>Ограничения</h3><p><code>1 ≤ n ≤ 2<sup>31</sup> − 1</code>.</p><p><strong>Дополнительно:</strong> как ускорить подсчёт, если метод вызывают много раз?</p>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "hammingWeight", Cases: []sets.TestCase{
						{Input: "[11]", Expected: new("3")},
						{Input: "[128]", Expected: new("1")},
						{Input: "[2147483645]", Expected: new("30")},
						{Input: "[42]", Expected: new("3")},
						{Input: "[255]", Expected: new("8")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/power-of-two/",
					Number:     new(int64(231)),
					Title:      "Power of Two",
					Difficulty: "easy",
					Topics:     []string{"Math", "Bit Manipulation", "Recursion"},
					Note:       "У 8 запись 1000, у 7 запись 0111, их AND равен 0. Проверьте n > 0: у нуля ни одной единицы. Время: O(1) для чисел в границах задачи. Память: O(1), только промежуточный результат.",
					Statement: `<p>Дано целое число <code>n</code>. Верните <code>True</code>, если существует целое число <code>x</code>, для которого <code>n = 2<sup>x</sup></code>. Иначе верните <code>False</code>.</p><p>Метод класса <code>Solution</code>: <code>def isPowerOfTwo(self, n: int) -&gt; bool</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 1
<strong>Выход:</strong> True</pre><p>2<sup>0</sup> = 1.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 16
<strong>Выход:</strong> True</pre><p>2<sup>4</sup> = 16.</p><h3>Пример 3</h3><pre><strong>Вход:</strong> n = 3
<strong>Выход:</strong> False</pre><h3>Ограничения</h3><p><code>−2<sup>31</sup> ≤ n ≤ 2<sup>31</sup> − 1</code>.</p><p><strong>Дополнительно:</strong> решите задачу без циклов и Recursion.</p>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "isPowerOfTwo", Cases: []sets.TestCase{
						{Input: "[1]", Expected: new("True")},
						{Input: "[16]", Expected: new("True")},
						{Input: "[3]", Expected: new("False")},
						{Input: "[0]", Expected: new("False")},
						{Input: "[-4]", Expected: new("False")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/minimum-bit-flips-to-convert-number/",
					Number:     new(int64(2220)),
					Title:      "Minimum Bit Flips to Convert Number",
					Difficulty: "easy",
					Topics:     []string{"Bit Manipulation"},
					Note:       "У 1010 и 0111 разные цифры на местах 0, 2 и 3. Найдите XOR, затем посчитайте его единицы. Каждое отличие нужно убрать хотя бы раз. Время: O(1) при ширине до 30 битов. Память: O(1) для маски отличий.",
					Statement: `<p>Даны два целых числа <code>start</code> и <code>goal</code>. За один ход можно заменить один бит числа на противоположный: 0 на 1 или 1 на 0. Можно менять и нули слева от двоичной записи. Например, у 7 запись <code>111</code>. Поменяв бит 3, получим <code>1111</code>, то есть 15.</p><p>Верните наименьшее число ходов, за которое можно получить <code>goal</code> из <code>start</code>.</p><p>Метод класса <code>Solution</code>: <code>def minBitFlips(self, start: int, goal: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> start = 10, goal = 7
<strong>Выход:</strong> 3</pre><p>Один из путей: <code>1010 → 1011 → 1111 → 0111</code>.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> start = 3, goal = 4
<strong>Выход:</strong> 3</pre><p>Из <code>011</code> надо получить <code>100</code>. Все три бита различаются.</p><h3>Ограничения</h3><p><code>0 ≤ start, goal ≤ 10<sup>9</sup></code>.</p>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "minBitFlips", Cases: []sets.TestCase{
						{Input: "[10,7]", Expected: new("3")},
						{Input: "[3,4]", Expected: new("3")},
						{Input: "[9,9]", Expected: new("0")},
						{Input: "[0,16]", Expected: new("1")},
						{Input: "[7,8]", Expected: new("4")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/single-number/",
					Number:     new(int64(136)),
					Title:      "Single Number",
					Difficulty: "easy",
					Topics:     []string{"Array", "Bit Manipulation"},
					Note:       "Для [2, 1, 2] два переключения маской 2 отменяют друг друга. Начните с 0 и примените XOR ко всем числам. Время: O(n) для n элементов Array. Память: O(1), храните только результат XOR.",
					Statement: `<p>Дан непустой Array целых чисел <code>nums</code>. Одно значение встречается ровно один раз, а каждое другое ровно два раза. Верните значение без пары.</p><p>Нужно решение за линейное время с постоянной дополнительной памятью.</p><p>Метод класса <code>Solution</code>: <code>def singleNumber(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [2,2,1]
<strong>Выход:</strong> 1</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [4,1,2,1,2]
<strong>Выход:</strong> 4</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [1]
<strong>Выход:</strong> 1</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 3 · 10<sup>4</sup></code>.</li><li><code>−3 · 10<sup>4</sup> ≤ nums[i] ≤ 3 · 10<sup>4</sup></code>.</li><li>Только одно число встречается один раз, все остальные дважды.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "singleNumber", Cases: []sets.TestCase{
						{Input: "[[2,2,1]]", Expected: new("1")},
						{Input: "[[4,1,2,1,2]]", Expected: new("4")},
						{Input: "[[1]]", Expected: new("1")},
						{Input: "[[3,-7,3]]", Expected: new("-7")},
						{Input: "[[-2,0,-2]]", Expected: new("0")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "bm2-length", Type: "code", Prompt: "Что напечатает код?", Language: "python", Code: "x = 0b10010\nprint(x.bit_length(), x.bit_count())",
					Options: []string{"2 5", "5 2", "4 2"}, Answer: 1,
					Explain:        "В записи пять мест, с номера 0 по номер 4. Только на местах 1 и 4 стоят единицы. Длина равна 5, число единиц равно 2.",
					OptionExplains: []string{"Методы стоят в обратном порядке: сначала длина записи, потом число единиц.", "", "4 это номер старшего бита. Нумерация с нуля, поэтому мест на одно больше."},
				},
				{
					ID: "bm2-clear", Type: "short", Prompt: "Пусть x = 28. Чему равно x & (x − 1) в десятичной записи?", Answer: "24",
					Explain:        "У 28 запись 11100, а у 27 запись 11011. Общие единицы дают 11000, то есть 16 + 8 = 24.",
					CommonMistakes: map[string]string{"27": "Это только x − 1. Ещё надо взять AND с исходным числом.", "4": "Это вес убранной единицы. Ответом будет то, что осталось."},
					WrongHint:      "Найдите самую правую единицу в записи 11100 и замените только её на 0.",
				},
				{
					ID: "bm2-cost", Type: "short", Prompt: "Сколько раз выполнится тело цикла while x: x &= x − 1 при x = 65?", Answer: "2",
					Explain:        "65 = 64 + 1. Первый шаг уберёт 1, второй уберёт 64. Ноль уже не входит в цикл.",
					CommonMistakes: map[string]string{"7": "Семь мест в записи 1000001. Шаг приходится только на единицу, нулевые места он пропускает.", "3": "Третья проверка увидит ноль, поэтому тело в третий раз не выполнится."},
					WrongHint:      "Каждый шаг уменьшает число единиц ровно на одну. Сколько единиц в 1000001?",
				},
				{
					ID: "bm2-zero", Type: "choice", Prompt: "Какое число показывает, почему (x & (x − 1)) == 0 недостаточно для проверки степени двойки?",
					Options: []string{"0", "1", "6"}, Answer: 0,
					Explain:        "У нуля нет единиц. AND с любым числом даёт 0. Условие выполнено, хотя 0 не степень двойки. Добавьте проверку x > 0.",
					OptionExplains: []string{"", "1 равна 2 в степени 0. Условие верно принимает это число.", "У 6 запись 110. После удаления единицы останется 100. Условие верно отклонит 6."},
				},
				{
					ID: "bm2-flips", Type: "short", Prompt: "Сколько битов надо изменить, чтобы из 8 получить 7?", Answer: "4",
					Explain:        "Выровняем записи: 1000 и 0111. Различаются все четыре столбца. За один шаг меняется только один столбец.",
					CommonMistakes: map[string]string{"1": "Числа отличаются на 1 по величине. При вычитании 1 изменились сразу несколько битов.", "3": "Три единицы надо включить, но старшую единицу у 8 ещё надо выключить."},
					WrongHint:      "Допишите ноль слева у семёрки. Посчитайте единицы в результате XOR.",
				},
				{
					ID: "bm2-difference", Type: "code", Prompt: "Как напечатать число разных битов?", Language: "python", Code: "a, b = 6, 5\nprint(___)",
					Options: []string{"a ^ b", "(a | b).bit_count()", "(a ^ b).bit_count()"}, Answer: 2,
					Explain:        "У 6 запись 110, у 5 запись 101. XOR даёт 011. Метод bit_count считает две единицы.",
					OptionExplains: []string{"XOR даёт маску 011, то есть число 3. Осталось посчитать в ней единицы.", "OR даст 111 и учтёт даже общую единицу слева.", ""},
				},
				{
					ID: "bm2-pairs", Type: "code", Prompt: "Что останется в result?", Language: "python", Code: "result = 0\nfor x in [9, 3, 5, 9, 3]:\n    result ^= x",
					Options: []string{"0", "5", "15"}, Answer: 1,
					Explain:        "Две девятки меняют одни и те же биты дважды. Тройки тоже образуют пару. Остаётся 0 ^ 5, то есть 5.",
					OptionExplains: []string{"Ноль получился бы, если бы у пятёрки тоже была пара. Она встретилась один раз.", "", "15 получается при OR всех чисел. XOR убирает вклад одинаковой пары."},
				},
				{
					ID: "bm2-contract", Type: "choice", Prompt: "Для [2, 2, 4, 1] XOR всех чисел равен 5. Почему это не ответ на вопрос «какое одно число без пары»?",
					Options: []string{"Пара должна стоять в конце", "XOR работает только с чётными числами", "Без пары остались два числа"}, Answer: 2,
					Explain:        "Две двойки дают 0. И 4, и 1 остались по одному разу. Их XOR равен 5, хотя пятёрки в списке нет.",
					OptionExplains: []string{"Порядок не важен. Два одинаковых переключения отменяются, даже если числа далеко друг от друга.", "Для нечётного числа дважды меняется и самый правый бит. Он тоже вернётся в исходное состояние.", ""},
				},
			},
			Links: []sets.Link{
				{Title: "Подсчёт единиц: int.bit_count", URL: "https://docs.python.org/3.14/library/stdtypes.html#int.bit_count", Source: "Python docs (англ.)"},
				{Title: "Как убрать самую правую единицу", URL: "https://cp-algorithms.com/algebra/bit-manipulation.html#clear-the-right-most-set-bit", Source: "CP-Algorithms (англ.)"},
				{Title: "Операции AND, XOR и OR в Python", URL: "https://docs.python.org/3.14/reference/expressions.html#binary-bitwise-operations", Source: "Python docs (англ.)"},
			},
			Figures: []sets.Figure{
				{ID: "bm-clear", Title: "AND убирает только отмеченную единицу", Frames: []sets.FigureFrame{
					{Caption: "22 и 21. На месте веса 2 у второго числа ноль. Остаётся 20.", Rows: []sets.FigureRow{
						{Label: "x", Cells: []any{1, 0, 1, 1, 0}, Marked: []int{3}},
						{Label: "x − 1", Cells: []any{1, 0, 1, 0, 1}},
						{Label: "AND", Cells: []any{1, 0, 1, 0, 0}, Marked: []int{3}},
					}},
					{Caption: "20 и 19. Убираем единицу веса 4. Остаётся 16.", Rows: []sets.FigureRow{
						{Label: "x", Cells: []any{1, 0, 1, 0, 0}, Marked: []int{2}},
						{Label: "x − 1", Cells: []any{1, 0, 0, 1, 1}},
						{Label: "AND", Cells: []any{1, 0, 0, 0, 0}, Marked: []int{2}},
					}},
					{Caption: "16 и 15. Убираем единицу веса 16. После трёх шагов получили 0.", Rows: []sets.FigureRow{
						{Label: "x", Cells: []any{1, 0, 0, 0, 0}, Marked: []int{0}},
						{Label: "x − 1", Cells: []any{0, 1, 1, 1, 1}},
						{Label: "AND", Cells: []any{0, 0, 0, 0, 0}, Marked: []int{0}},
					}},
				}},
			},
		},
		{
			Title:         "Наборы и перебор масок",
			Summary:       "Выберем, чему соответствует бит: букве или индексу. Сравним наборы букв, переберём варианты покупки и научимся обходить только подмаски.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "permutations-and-combinations", Chapter: 2}, {Set: "bitmasks", Chapter: 1}},
			Lesson:        lesson3,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/count-the-number-of-consistent-strings/",
					Number:     new(int64(1684)),
					Title:      "Count the Number of Consistent Strings",
					Difficulty: "easy",
					Topics:     []string{"Array", "Hash Table", "String", "Bit Manipulation", "Counting"},
					Note:       "Для ab разрешённые биты равны 011. У baa та же маска, а у bc маска 110. После AND с 011 вторая потеряет бит буквы c. Время: O(m), где m учитывает все буквы allowed и всех слов. Память: O(1), две маски по 26 битов и счётчик.",
					Statement: `<p>Дана строка <code>allowed</code> из разных букв и Array строк <code>words</code>. Слово подходит, если каждая его буква есть в <code>allowed</code>. Буквы в слове могут повторяться.</p><p>Верните количество подходящих слов в <code>words</code>. Одинаковые слова на разных местах учитываются отдельно.</p><p>Метод класса <code>Solution</code>: <code>def countConsistentStrings(self, allowed: str, words: list[str]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> allowed = "ab", words = ["ad","bd","aaab","baa","badab"]
<strong>Выход:</strong> 2</pre><p>Подходят <code>aaab</code> и <code>baa</code>. Во всех остальных словах есть буква <code>d</code>.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> allowed = "abc", words = ["a","b","c","ab","ac","bc","abc"]
<strong>Выход:</strong> 7</pre><p>Подходят все слова.</p><h3>Пример 3</h3><pre><strong>Вход:</strong> allowed = "cad", words = ["cc","acd","b","ba","bac","bad","ac","d"]
<strong>Выход:</strong> 4</pre><p>Подходят <code>cc</code>, <code>acd</code>, <code>ac</code> и <code>d</code>.</p><h3>Ограничения</h3><ul><li><code>1 ≤ words.length ≤ 10<sup>4</sup></code>.</li><li><code>1 ≤ allowed.length ≤ 26</code>. Все буквы <code>allowed</code> разные.</li><li><code>1 ≤ words[i].length ≤ 10</code>.</li><li>Во всех строках только маленькие английские буквы.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "countConsistentStrings", Cases: []sets.TestCase{
						{Input: `["ab",["ad","bd","aaab","baa","badab"]]`, Expected: new("2")},
						{Input: `["abc",["a","b","c","ab","ac","bc","abc"]]`, Expected: new("7")},
						{Input: `["cad",["cc","acd","b","ba","bac","bad","ac","d"]]`, Expected: new("4")},
						{Input: `["x",["x","x","xy"]]`, Expected: new("2")},
						{Input: `["ab",["c","ca"]]`, Expected: new("0")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1494/A",
					Title:      "ABC String",
					Difficulty: "easy",
					Topics:     []string{"Bit Manipulation", "Brute Force", "Implementation"},
					Note:       "Codeforces, рейтинг 900. Одно решение для каждой буквы: A, B и C дают 2 · 2 · 2 = 8 масок. У )( итоговый счётчик равен нулю, но уже на первом шаге он отрицателен. Проверяйте и промежуточные значения. Время: O(8 · n) = O(n) на строку длины n. Память: O(1) сверх входной строки.",
					Statement: `<p>Дана строка чётной длины из букв <code>A</code>, <code>B</code> и <code>C</code>. Замените каждую букву на <code>(</code> или <code>)</code>. Все вхождения одной буквы должны стать одинаковыми скобками. Разные буквы могут стать одинаковыми скобками.</p><p>Можно ли получить правильную скобочную запись? В такой записи у каждой закрывающей скобки есть ещё не закрытая открывающая слева, а в конце все скобки закрыты. Например, <code>()()</code> и <code>(())</code> подходят, а <code>)(</code> и <code>((</code> нет.</p><h3>Входные данные</h3><p>В первой строке дано число наборов <code>t</code>. В каждой из следующих <code>t</code> строк дано по одной строке для замены.</p><h3>Выходные данные</h3><p>Для каждого набора выведите <code>YES</code>, если замена возможна, и <code>NO</code> иначе. Разрешён любой регистр букв ответа.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>4
AABBAC
CACA
BBBBAC
ABCA</pre><p><strong>Выходные данные:</strong></p><pre>YES
YES
NO
NO</pre><p>В первой строке замените <code>A</code> на <code>(</code>, а <code>B</code> и <code>C</code> на <code>)</code>. Получится <code>(())()</code>. В последней строке одна и та же буква не может одновременно открывать первую скобку и закрывать последнюю.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 1000</code>.</li><li>Длина каждой строки чётная, от 2 до 50 включительно.</li><li>В строках только заглавные английские буквы <code>A</code>, <code>B</code> и <code>C</code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "stdio", IgnoreCase: true, Cases: []sets.TestCase{
						{Input: "4\nAABBAC\nCACA\nBBBBAC\nABCA\n", Expected: new("YES\nYES\nNO\nNO\n")},
						{Input: "2\nAA\nAC\n", Expected: new("NO\nYES\n")},
						{Input: "1\nABCC\n", Expected: new("YES\n")},
						{Input: "1\nABBABC\n", Expected: new("NO\n")},
						{Input: "2\nCCAB\nCAAC\n", Expected: new("YES\nNO\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/count-number-of-maximum-bitwise-or-subsets/",
					Number:     new(int64(2044)),
					Title:      "Count Number of Maximum Bitwise-OR Subsets",
					Difficulty: "medium",
					Topics:     []string{"Array", "Backtracking", "Bit Manipulation", "Enumeration"},
					Note:       "В [3, 1] максимум 3 дают и первая позиция, и обе вместе. OR с ещё одним числом не убирает единиц, поэтому цель равна OR всех чисел. Различайте маску выбранных мест и OR выбранных значений. Время: O(n · 2ⁿ) для n мест, при n = 16 это 1 048 560 проверок битов. Память: O(1) дополнительной при заданных границах.",
					Statement: `<p>Дан Array положительных целых чисел <code>nums</code>. Выберите один или несколько индексов. Примените OR ко всем выбранным значениям. Для одного значения результат равен самому значению.</p><p>Найдите наибольший возможный результат OR и верните <strong>число непустых наборов индексов</strong>, которые его дают. Два набора различаются, если хотя бы один индекс есть только в одном из них. Порядок индексов не важен.</p><p>Метод класса <code>Solution</code>: <code>def countMaxOrSubsets(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [3,1]
<strong>Выход:</strong> 2</pre><p>Максимум 3 дают наборы индексов <code>[0]</code> и <code>[0,1]</code>.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [2,2,2]
<strong>Выход:</strong> 7</pre><p>Все семь непустых наборов дают 2.</p><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [3,2,1,5]
<strong>Выход:</strong> 6</pre><p>Максимальный результат 7 можно получить шестью способами.</p><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 16</code>.</li><li><code>1 ≤ nums[i] ≤ 10<sup>5</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "countMaxOrSubsets", Cases: []sets.TestCase{
						{Input: "[[3,1]]", Expected: new("2")},
						{Input: "[[2,2,2]]", Expected: new("7")},
						{Input: "[[3,2,1,5]]", Expected: new("6")},
						{Input: "[[7]]", Expected: new("1")},
						{Input: "[[1,2,4]]", Expected: new("1")},
						{Input: "[[1,2,3]]", Expected: new("5")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "bm3-letters", Type: "short", Prompt: "Бит 0 отвечает за a, бит 1 за b, бит 2 за c. Какое десятичное число хранит набор букв слова caac?", Answer: "5",
					Explain:        "У c вес 4, у a вес 1. Повторный OR с тем же битом ничего не меняет. Получаем 101, то есть 5.",
					CommonMistakes: map[string]string{"10": "Вы сложили веса всех букв. При повторе буквы её бит уже включён.", "0": "XOR убрал бы обе пары. Чтобы отметить присутствие, используйте OR."},
					WrongHint:      "Сначала оставьте по одной копии каждой буквы. Затем сложите их веса.",
				},
				{
					ID: "bm3-allowed", Type: "code", Prompt: "Когда все буквы слова разрешены? word и allowed хранят маски букв.", Language: "python", Code: "ok = ___",
					Options: []string{"(word & allowed) != 0", "(word & allowed) == word", "word == allowed"}, Answer: 1,
					Explain:        "AND оставит только разрешённые буквы слова. Если ничего не пропало, все буквы разрешены.",
					OptionExplains: []string{"У bc и ab есть общая буква b, но c не разрешена. Одного совпадения мало.", "", "Слово a подходит при разрешённых ab. Использовать все разрешённые буквы не требуется."},
				},
				{
					ID: "bm3-disjoint", Type: "choice", Prompt: "Как понять, что у двух слов с масками a и b нет ни одной общей буквы?",
					Options: []string{"(a & b) == 0", "(a ^ b) == 0", "a != b"}, Answer: 0,
					Explain:        "Единица после AND означает общую букву. У ab и c маски 011 и 100. У них нет общих единиц, результат 000.",
					OptionExplains: []string{"", "Нулевой XOR означает совпадение всех битов. Так будет у ab и ba.", "У ab и bc маски разные, хотя буква b общая."},
				},
				{
					ID: "bm3-select", Type: "short", Prompt: "В списке цен [2, 3, 4] бит i отвечает за цену на месте i. Сколько стоит набор с маской 110 в двоичной записи?", Answer: "7",
					Explain:        "Правый ноль пропускает цену 2. Единицы на местах 1 и 2 выбирают цены 3 и 4. Сумма равна 7.",
					CommonMistakes: map[string]string{"5": "Вы читали слева направо. Месту 0 в списке соответствует крайний правый бит.", "6": "Это значение самой маски. Сложите выбранные цены, а не веса битов."},
					WrongHint:      "Подпишите индексы 2, 1, 0 над записью 110 и возьмите цены только для единиц.",
				},
				{
					ID: "bm3-range", Type: "code", Prompt: "Какие границы дадут все непустые наборы n мест ровно по одному разу?", Language: "python", Code: "for mask in ___:\n    print(mask)",
					Options: []string{"range(1 << n)", "range(1, (1 << n) - 1)", "range(1, 1 << n)"}, Answer: 2,
					Explain:        "Для трёх мест нужны числа от 1 до 7. range(1, 8) пропустит пустую маску и включит 7. В общем случае верхняя граница равна 2ⁿ.",
					OptionExplains: []string{"Цикл начнётся с нуля, а это пустой набор.", "Верхняя граница не входит в range. Потеряется маска со всеми единицами.", ""},
				},
				{
					ID: "bm3-repeated", Type: "short", Prompt: "В [5, 5, 5] сколько непустых наборов индексов дают OR, равный 5?", Answer: "7",
					Explain:        "Можно взять одно место тремя способами, два места тремя способами или все три одним способом. OR одинаковых пятёрок равен 5. Итого 3 + 3 + 1 = 7.",
					CommonMistakes: map[string]string{"1": "Значение одно, но индексы разные. Выбор первой пятёрки отличается от выбора второй.", "8": "Восемь масок включают пустую. Её нужно убрать.", "3": "Три одиночных выбора подходят. Проверьте ещё пары и тройку."},
					WrongHint:      "У каждого индекса два варианта. Перемножьте числа вариантов и исключите пустой набор.",
				},
				{
					ID: "bm3-domain", Type: "choice", Prompt: "Для строки из 50 букв A, B и C надо назначить каждой из трёх букв один вид скобки. Сколько назначений проверит полный перебор?",
					Options: []string{"6", "8", "2⁵⁰"}, Answer: 1,
					Explain:        "У каждой буквы два выбора. После выбора для A останутся два варианта для B и два для C. Получаем 2 · 2 · 2 = 8.",
					OptionExplains: []string{"При сложении 2 + 2 + 2 потерялись сочетания. Каждый выбор для A сочетается с каждым выбором для B и C.", "", "Такой перебор выбирает скобку для каждого места. Одной и той же букве можно назначить только один вид."},
				},
				{
					ID: "bm3-sub", Type: "code", Prompt: "Что напечатает код поиска следующей подмаски?", Language: "python", Code: "mask = 0b1010\nsub = 0b1000\nprint((sub - 1) & mask)",
					Options: []string{"2", "7", "0"}, Answer: 0,
					Explain:        "После вычитания получаем 0111. AND с 1010 оставляет 0010. Это число 2.",
					OptionExplains: []string{"", "7 получается после вычитания. AND уберёт запрещённые места 0 и 2.", "Ноль получился бы после AND с sub. Исходная маска mask разрешает ещё и бит 1."},
				},
			},
			Links: []sets.Link{
				{Title: "Номер символа: ord", URL: "https://docs.python.org/3.14/library/functions.html#ord", Source: "Python docs (англ.)"},
				{Title: "Порядок действий в выражениях с масками", URL: "https://docs.python.org/3.14/reference/expressions.html#operator-precedence", Source: "Python docs (англ.)"},
				{Title: "Перебор подмасок", URL: "https://cp-algorithms.com/algebra/all-submasks.html#enumerating-all-submasks-of-a-given-mask", Source: "CP-Algorithms (англ.)"},
			},
			Figures: []sets.Figure{
				{ID: "bm-books", Title: "Семь непустых наборов при бюджете 5", Frames: []sets.FigureFrame{
					{Caption: "Маска 1. Берём книгу 0 за 2. Подходит 1 набор.", Rows: []sets.FigureRow{
						{Label: "Биты", Cells: []any{0, 0, 1}, Marked: []int{2}},
						{Label: "Цены", Cells: []any{4, 3, 2}, Marked: []int{2}},
					}},
					{Caption: "Маска 2. Берём книгу 1 за 3. Подходят 2 набора.", Rows: []sets.FigureRow{
						{Label: "Биты", Cells: []any{0, 1, 0}, Marked: []int{1}},
						{Label: "Цены", Cells: []any{4, 3, 2}, Marked: []int{1}},
					}},
					{Caption: "Маска 3. Цена 3 + 2 = 5, ровно весь бюджет. Подходят 3 набора.", Rows: []sets.FigureRow{
						{Label: "Биты", Cells: []any{0, 1, 1}, Marked: []int{1, 2}},
						{Label: "Цены", Cells: []any{4, 3, 2}, Marked: []int{1, 2}},
					}},
					{Caption: "Маска 4. Книга 2 стоит 4. Подходят 4 набора.", Rows: []sets.FigureRow{
						{Label: "Биты", Cells: []any{1, 0, 0}, Marked: []int{0}},
						{Label: "Цены", Cells: []any{4, 3, 2}, Marked: []int{0}},
					}},
					{Caption: "Маска 5. Цена 4 + 2 = 6 больше 5. Счётчик остаётся равным 4.", Rows: []sets.FigureRow{
						{Label: "Биты", Cells: []any{1, 0, 1}, Marked: []int{0, 2}},
						{Label: "Цены", Cells: []any{4, 3, 2}, Marked: []int{0, 2}},
					}},
					{Caption: "Маска 6. Цена 4 + 3 = 7. Этот набор тоже не подходит.", Rows: []sets.FigureRow{
						{Label: "Биты", Cells: []any{1, 1, 0}, Marked: []int{0, 1}},
						{Label: "Цены", Cells: []any{4, 3, 2}, Marked: []int{0, 1}},
					}},
					{Caption: "Маска 7. Все книги стоят 9. Перебор закончен, подходят 4 набора.", Rows: []sets.FigureRow{
						{Label: "Биты", Cells: []any{1, 1, 1}, Marked: []int{0, 1, 2}},
						{Label: "Цены", Cells: []any{4, 3, 2}, Marked: []int{0, 1, 2}},
					}},
				}},
			},
		},
		{
			Title:         "Meet-in-the-Middle и XOR Basis",
			Summary:       "Пробьём потолок перебора 2ⁿ: разделим задачи до n ≤ 40 пополам через Meet-in-the-Middle и сожмём до 10⁵ чисел в XOR Basis из 30 опорных чисел.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 1}, {Set: "permutations-and-combinations", Chapter: 2}, {Set: "bitmasks", Chapter: 1}, {Set: "bitmasks", Chapter: 2}},
			Lesson:        lesson4,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/split-array-with-same-average/",
					Number:     new(int64(805)),
					Title:      "Split Array With Same Average",
					Difficulty: "hard",
					Topics:     []string{"Array", "Hash Table", "Math", "Bit Manipulation"},
					Note:       "Сведите равенство средних к нулевой сумме: b[i] = n · nums[i] − total, нужно найти непустой собственный поднабор b с суммой 0. Разделите b пополам (до 15 элементов в половине) и ищите −r в Hash Table левой половины, исключая полный набор всех n элементов. Время: O(2^(n/2)). Память: O(2^(n/2)).",
					Statement: `<p>Дан Array целых неотрицательных чисел <code>nums</code>. Нужно разбить все его элементы на два непустых списка <code>A</code> и <code>B</code> так, чтобы их средние арифметические были равны (<code>average(A) == average(B)</code>).</p><p>Верните <code>True</code>, если такое разбиение существует, и <code>False</code> иначе.</p><p>Метод класса <code>Solution</code>: <code>def splitArraySameAverage(self, nums: list[int]) -&gt; bool</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,3,4,5,6,7,8]
<strong>Выход:</strong> True</pre><p>Можно разбить на <code>[1, 4, 5, 8]</code> и <code>[2, 3, 6, 7]</code>: среднее в обеих частях равно 4,5.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [3,1]
<strong>Выход:</strong> False</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 30</code>.</li><li><code>0 ≤ nums[i] ≤ 10<sup>4</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "splitArraySameAverage", Cases: []sets.TestCase{
						{Input: "[[1,2,3,4,5,6,7,8]]", Expected: new("True")},
						{Input: "[[3,1]]", Expected: new("False")},
						{Input: "[[1,2,3,4]]", Expected: new("True")},
						{Input: "[[5]]", Expected: new("False")},
						{Input: "[[4,4]]", Expected: new("True")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1006/F",
					Title:      "Xor-Paths",
					Difficulty: "hard",
					Topics:     []string{"Bit Manipulation", "Brute Force", "Hash Table"},
					Note:       "Codeforces, рейтинг 2100. Всего L = n + m − 2 ≤ 38 шагов вправо и вниз. Пройдите первые half1 = L // 2 шагов из (0, 0), сохраняя счётчики XOR в dict cnt[r], а оставшиеся шаги пройдите назад из (n − 1, m − 1), прибавляя cnt[r][cur ^ k ^ grid[r][c]]. Время: O(2^(L/2)). Память: O(2^(L/2)).",
					Statement: `<p>Дана прямоугольная сетка размером <code>n × m</code>, в каждой клетке <code>(i, j)</code> записано целое число <code>a<sub>i,j</sub></code>. Нужно посчитать количество путей из верхней левой клетки <code>(1, 1)</code> в нижнюю правую <code>(n, m)</code>, двигаясь только на одну клетку <strong>вправо</strong> или <strong>вниз</strong>, для которых побитовый XOR всех чисел на пути равен ровно <code>k</code>.</p><h3>Входные данные</h3><p>В первой строке даны целые числа <code>n</code>, <code>m</code> и <code>k</code> (<code>1 ≤ n, m ≤ 20</code>, <code>0 ≤ k ≤ 10<sup>18</sup></code>). Далее следуют <code>n</code> строк по <code>m</code> целых чисел <code>a<sub>i,j</sub></code> (<code>0 ≤ a<sub>i,j</sub> ≤ 10<sup>18</sup></code>).</p><h3>Выходные данные</h3><p>Выведите одно целое число - количество подходящих путей.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3 3 11
2 1 5
7 10 0
12 6 4</pre><p><strong>Выходные данные:</strong></p><pre>3</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>3 4 2
1 3 3 3
0 3 3 2
3 0 1 1</pre><p><strong>Выходные данные:</strong></p><pre>5</pre><h3>Пример 3</h3><p><strong>Входные данные:</strong></p><pre>3 4 1000000000000000000
1 3 3 3
0 3 3 2
3 0 1 1</pre><p><strong>Выходные данные:</strong></p><pre>0</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n, m ≤ 20</code>.</li><li><code>0 ≤ k, a<sub>i,j</sub> ≤ 10<sup>18</sup></code>.</li><li>Ограничение по времени: 3 секунды, по памяти: 256 мегабайт.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "stdio", Cases: []sets.TestCase{
						{Input: "3 3 11\n2 1 5\n7 10 0\n12 6 4\n", Expected: new("3\n")},
						{Input: "3 4 2\n1 3 3 3\n0 3 3 2\n3 0 1 1\n", Expected: new("5\n")},
						{Input: "3 4 1000000000000000000\n1 3 3 3\n0 3 3 2\n3 0 1 1\n", Expected: new("0\n")},
						{Input: "1 1 7\n7\n", Expected: new("1\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/maximum-xor-of-subsequences/",
					Number:     new(int64(3681)),
					Title:      "Maximum XOR of Subsequences",
					Difficulty: "hard",
					Topics:     []string{"Array", "Math", "Bit Manipulation"},
					Note:       "В X ^ Y общие элементы двух Subsequence сокращаются по правилу a ^ a = 0, поэтому остаётся XOR одной Subsequence. Вставьте все числа в 30-битный XOR Basis сверху вниз и соберите наибольший XOR жадным проходом от бита 29 к 0. Время: O(n · B), где B = 30. Память: O(B).",
					Statement: `<p>Дан Array целых неотрицательных чисел <code>nums</code>. Выберите две (возможно пустые и возможно пересекающиеся) Subsequence списка <code>nums</code>, посчитайте их побитовые XOR <code>X</code> и <code>Y</code> (для пустой Subsequence XOR равен <code>0</code>) и верните наибольшее возможное значение <code>X ^ Y</code>.</p><p>Метод класса <code>Solution</code>: <code>def maxXorSubsequences(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> 3</pre><p>Например, [1, 2] (XOR = 3) и [] (XOR = 0) дают 3 ^ 0 = 3.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [5,2]
<strong>Выход:</strong> 7</pre><p>[5] и [2] дают 5 ^ 2 = 7.</p><h3>Ограничения</h3><ul><li><code>2 ≤ nums.length ≤ 10<sup>5</sup></code>.</li><li><code>0 ≤ nums[i] ≤ 10<sup>9</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "maxXorSubsequences", Cases: []sets.TestCase{
						{Input: "[[1,2,3]]", Expected: new("3")},
						{Input: "[[5,2]]", Expected: new("7")},
						{Input: "[[0,0]]", Expected: new("0")},
						{Input: "[[5,2,3]]", Expected: new("7")},
						{Input: "[[6,5,3,7]]", Expected: new("7")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1101/G",
					Title:      "(Zero XOR Subset)-less",
					Difficulty: "hard",
					Topics:     []string{"Bit Manipulation", "Math"},
					Note:       "Codeforces, рейтинг 2300. Эта задача сложнее других задач главы. Если общий XOR всех элементов равен 0, ответ −1. Иначе вставьте все префиксные XOR в 30-битный XOR Basis: наибольшее число отрезков без непустого поднабора с нулевым XOR равно рангу базиса. Время: O(n · B), где B = 30. Память: O(B).",
					Statement: `<p>Дан Array из <code>n</code> целых неотрицательных чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code>. Нужно разбить его на <strong>наибольшее</strong> возможное число непустых непрерывных отрезков так, чтобы XOR любого непустого набора выбранных отрезков не равнялся нулю.</p><p>Если подходящего разбиения не существует, выведите <code>-1</code>.</p><h3>Входные данные</h3><p>В первой строке дано <code>n</code> (<code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>). Во второй строке записаны <code>n</code> чисел <code>a<sub>i</sub></code> (<code>0 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code>).</p><h3>Выходные данные</h3><p>Выведите одно целое число - наибольшее число отрезков или <code>-1</code>.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>4
5 5 7 2</pre><p><strong>Выходные данные:</strong></p><pre>2</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>3
1 2 3</pre><p><strong>Выходные данные:</strong></p><pre>-1</pre><h3>Пример 3</h3><p><strong>Входные данные:</strong></p><pre>3
3 1 10</pre><p><strong>Выходные данные:</strong></p><pre>3</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>.</li><li><code>0 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code>.</li><li>Ограничение по времени: 2 секунды, по памяти: 256 мегабайт.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "stdio", Cases: []sets.TestCase{
						{Input: "4\n5 5 7 2\n", Expected: new("2\n")},
						{Input: "3\n1 2 3\n", Expected: new("-1\n")},
						{Input: "3\n3 1 10\n", Expected: new("3\n")},
						{Input: "1\n0\n", Expected: new("-1\n")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "bm4-mitm-half", Type: "short", Prompt: "В списке n = 32 элемента. Сколько элементов попадёт в каждую половину при разбиении Meet-in-the-Middle?", Answer: "16",
					Explain: "Список делится ровно пополам: 32 // 2 = 16 элементов в левой половине и 16 в правой (по 2¹⁶ = 65 536 масок в каждой).",
					CommonMistakes: map[string]string{
						"8":  "Мы делим пополам число элементов (32 / 2 = 16), а не на 4.",
						"32": "32 элемента в одной части - это исходный перебор без деления.",
					},
					WrongHint: "Разделите длину списка n = 32 на два.",
				},
				{
					ID: "bm4-mitm-why", Type: "choice", Prompt: "Почему при n = 36 Meet-in-the-Middle на порядки быстрее полного перебора масок?",
					Options: []string{
						"Он отбрасывает все нечётные позиции списка и перебирает лишь 18 чётных позиций из 36",
						"Вместо 2³⁶ масок он перебирает две половины по 2¹⁸ масок и стыкует их через Hash Table",
						"Он заменяет экспоненциальный перебор одним проходом по элементам списка за O(n) шагов",
					}, Answer: 1,
					Explain: "Корень из 2³⁶ равен 2¹⁸ = 262 144: полмиллиона шагов с ожидаемым O(1) поиском в Hash Table выполняются за доли секунды вместо 6,9 · 10¹⁰ операций.",
					OptionExplains: []string{
						"Учитываются все 36 элементов: 18 в левой части и 18 в правой.",
						"",
						"Время равно O(2^(n/2)), а не O(n).",
					},
				},
				{
					ID: "bm4-grid-dup", Type: "code", Prompt: "В Xor-Paths (CF 1006F) оба полупути включают клетку встречи (r, c), поэтому её значение вошло в XOR дважды. Что нужно подставить вместо ___?", Language: "python", Code: "need = r_xor ^ k ^ ___",
					Options: []string{"r + c", "0", "grid[r][c]"}, Answer: 2,
					Explain: "Так как l_xor ^ r_xor ^ grid[r][c] == k (убираем повторный XOR клетки встречи), нужное значение в левой половине равно r_xor ^ k ^ grid[r][c].",
					OptionExplains: []string{
						"Координаты r + c задают номер диагонали, а не число в клетке.",
						"Если не скомпенсировать grid[r][c], клетка встречи обнулится (a ^ a = 0) и потеряется из пути.",
						"",
					},
				},
				{
					ID: "bm4-basis-dir", Type: "choice", Prompt: "Почему при вставке числа в XOR Basis биты нужно проверять строго сверху вниз (от старшего бита B − 1 к 0)?",
					Options: []string{
						"XOR с basis[bit] обнуляет бит bit и не портит уже обнулённые старшие биты выше bit",
						"Потому что цикл range в Python работает быстрее в обратном порядке",
						"Потому что младшие биты всегда равны нулю",
					}, Answer: 0,
					Explain: "У опорного числа basis[bit] старший единичный бит равен ровно bit. При проходе сверху вниз все биты выше bit у x уже нулевые и остаются нулевыми.",
					OptionExplains: []string{
						"",
						"Направление range нужно для математического инварианта, а не ради скорости цикла.",
						"Младшие биты могут быть единицами - именно поэтому проход снизу вверх испортил бы уже проверенные биты.",
					},
				},
				{
					ID: "bm4-basis-max", Type: "short", Prompt: "В XOR Basis для [6, 5, 3, 7] лежат опорные числа basis = [1, 3, 6] (для битов 0, 1, 2). Чему равен наибольший XOR поднабора?", Answer: "7",
					Explain: "Идём сверху вниз с ans = 0: 0 ^ 6 = 6 > 0 (берём 6), 6 ^ 3 = 5 < 6 (пропускаем), 6 ^ 1 = 7 > 6 (берём 1). Максимум равен 7.",
					CommonMistakes: map[string]string{
						"6": "После взятия 6 (110) можно ещё взять basis[0] = 1 (001) и получить 6 ^ 1 = 7 (111).",
						"5": "Вы взяли 6 ^ 3 = 5, хотя 5 < 6 - опорное число берут только когда ans ^ basis[bit] > ans.",
					},
					WrongHint: "Начните с ans = 0 и сверху вниз пробуйте XOR с 6, 3 и 1, оставляя изменение только если число растёт.",
				},
				{
					ID: "bm4-basis-ways", Type: "short", Prompt: "В списке n = 5 чисел, размер их XOR Basis равен rank = 3. Если цель target представима через базис, сколькими способами (поднаборами) можно получить target?", Answer: "4",
					Explain: "Свободных (зависимых) чисел n − rank = 5 − 3 = 2. Каждое из них можно взять или не взять (2² = 4 варианта), а опорные числа однозначно дополнят XOR до target.",
					CommonMistakes: map[string]string{
						"8": "8 = 2³ - это число разных достижимых значений XOR (2^rank), а не число способов получить одно значение (2^(n − rank)).",
						"2": "2 - это число свободных чисел (n − rank), а число выборов среди них равно 2² = 4.",
					},
					WrongHint: "Посчитайте число свободных чисел n − rank и возведите 2 в эту степень.",
				},
				{
					ID: "bm4-zero-total", Type: "choice", Prompt: "В (Zero XOR Subset)-less (CF 1101G) почему при нулевом общем XOR всех элементов ответ сразу равен −1?",
					Options: []string{
						"Потому что в списке обязательно есть нулевой элемент",
						"Потому что XOR Basis нельзя построить для чётных чисел",
						"При любом разбиении XOR набора из всех выбранных отрезков равен общему XOR всего списка, то есть 0",
					}, Answer: 2,
					Explain: "Взяв все отрезки разбиения вместе, мы получим непустой набор отрезков с XOR, равным XOR всех элементов списка. Если он равен 0, ни одно разбиение не подходит.",
					OptionExplains: []string{
						"В примере [1, 2, 3] нулей нет, но 1 ^ 2 ^ 3 = 0 и ответ −1.",
						"XOR Basis работает с любыми неотрицательными целыми числами.",
						"",
					},
				},
				{
					ID: "bm4-symdiff", Type: "choice", Prompt: "В Maximum XOR of Subsequences (LC 3681) почему выбор двух пересекающихся Subsequence с XOR X и Y не даёт большего ответа, чем XOR одной Subsequence?",
					Options: []string{
						"Общие элементы входят в X ^ Y дважды и сокращаются (a ^ a = 0), оставляя XOR одной Subsequence",
						"По условию вторая Subsequence обязана оставаться пустой, если первая уже содержит максимум списка",
						"Побитовый XOR двух разных Subsequence всегда строго меньше, чем XOR их объединения с повторами",
					}, Answer: 0,
					Explain: "По свойству a ^ a = 0 каждый элемент, попавший в обе Subsequence, исчезает из X ^ Y. Остаются ровно те элементы, которые взяты один раз - то есть одна Subsequence.",
					OptionExplains: []string{
						"",
						"Y может быть непустой, но её общие элементы с X сократятся, а уникальные просто объединятся в одну Subsequence.",
						"Неравенство с суммой не объясняет, почему две Subsequence сводятся к одной.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Meet-in-the-Middle: идея и разбор задач", URL: "https://ru.algorithmica.org/cs/decomposition/mitm/", Source: "Алгоритмика"},
				{Title: "Meet-in-the-Middle", URL: "https://usaco.guide/gold/meet-in-the-middle", Source: "USACO Guide (англ.)"},
				{Title: "XOR Basis и базисы по модулю 2", URL: "https://ru.algorithmica.org/cs/algebra/gauss/#%d0%b1%d0%b0%d0%b7%d0%b8%d1%81%d1%8b", Source: "Алгоритмика"},
				{Title: "XOR Basis", URL: "https://usaco.guide/adv/xor-basis", Source: "USACO Guide (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "bm-mitm",
					Title: "Meet-in-the-Middle: 2² + 2² шагов вместо 2⁴ на [3, 5, 7, 11]",
					Frames: []sets.FigureFrame{
						{Caption: "a = [3, 5, 7, 11], цель S = 14. Делим список пополам: левая [3, 5] и правая [7, 11].", Rows: []sets.FigureRow{
							{Label: "левая", Cells: []any{3, 5}, Marked: []int{0, 1}},
							{Label: "правая", Cells: []any{7, 11}},
						}},
						{Caption: "Собираем все 2² = 4 суммы левой половины в Hash Table set: left = {0, 3, 5, 8}.", Rows: []sets.FigureRow{
							{Label: "маска", Cells: []any{"00", "01", "10", "11"}},
							{Label: "left", Cells: []any{0, 3, 5, 8}, Marked: []int{0, 1, 2, 3}},
						}},
						{Caption: "Перебираем суммы правой половины [0, 7, 11, 18] и ищем S − r в left: при r = 11 нужно 14 − 11 = 3 ∈ left → найдено (3 + 11 = 14)!", Rows: []sets.FigureRow{
							{Label: "left", Cells: []any{0, 3, 5, 8}, Marked: []int{1}},
							{Label: "right", Cells: []any{0, 7, 11, 18}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "r", Cell: 2}}},
						}},
					},
				},
				{
					ID:    "bm-basis",
					Title: "Построение XOR Basis и поиск максимума на [6, 5, 3, 7]",
					Frames: []sets.FigureFrame{
						{Caption: "Вставляем [6, 5, 3, 7] (в двоичном виде 110, 101, 011, 111) в пустой XOR Basis по старшим битам 2, 1, 0.", Rows: []sets.FigureRow{
							{Label: "бит", Cells: []any{2, 1, 0}},
							{Label: "basis", Cells: []any{0, 0, 0}},
						}},
						{Caption: "x = 6 (110): старший бит 2 свободен → basis[2] = 6 (rank = 1). x = 5 (101): 5 ^ 6 = 3 (011), бит 1 свободен → basis[1] = 3 (rank = 2).", Rows: []sets.FigureRow{
							{Label: "бит", Cells: []any{2, 1, 0}},
							{Label: "basis", Cells: []any{6, 3, 0}, Marked: []int{0, 1}},
						}},
						{Caption: "x = 3 (011): 3 ^ basis[1] = 0 → зависимое число (пропускаем). x = 7 (111): 7 ^ 6 = 1 (001) → basis[0] = 1 (rank = 3).", Rows: []sets.FigureRow{
							{Label: "бит", Cells: []any{2, 1, 0}},
							{Label: "basis", Cells: []any{6, 3, 1}, Marked: []int{2}},
						}},
						{Caption: "Жадный максимум сверху вниз (ans = 0): 0 ^ 6 = 6 > 0 (берём 6), 6 ^ 3 = 5 < 6 (пропускаем), 6 ^ 1 = 7 > 6 (берём 1) → максимум 7.", Rows: []sets.FigureRow{
							{Label: "бит", Cells: []any{2, 1, 0}},
							{Label: "basis", Cells: []any{6, 3, 1}, Marked: []int{0, 2}},
						}},
					},
				},
			},
		},
	},
}
