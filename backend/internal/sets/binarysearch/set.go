// Package binarysearch is the learning set "Binary Search".
package binarysearch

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

//go:embed chapter5.html
var lesson5 string

// Set is the content of the learning set.
var Set = sets.LearningSet{
	Slug:    "binary-search",
	Title:   "Binary Search",
	Group:   "Указатели, префиксы и поиск",
	Summary: "Binary Search оставляет не больше половины кандидатов после каждой проверки и находит число или границу за O(log n) проверок середины, а наименьший подходящий ответ за O(log C) проверок, где C - число кандидатов. Вы держите инвариант lo и hi, ищете Lower Bound и Upper Bound через bisect, ищете ответ по монотонной проверке и работаете с горой, повёрнутым Array и Matrix. Каждое правило вы сначала проверяете на маленьких числах, потом выводите в общем виде.",
	Topics:  []string{"Binary Search", "Array", "Sorting", "Prefix Sum", "Matrix"},
	Chapters: []sets.Chapter{
		{
			Title:         "Binary Search в упорядоченном Array",
			Summary:       "Binary Search держит границы lo и hi так, что искомое число, если оно есть, лежит между ними. Каждая проверка середины оставляет не больше половины кандидатов. Вы выводите число проверок, находите ошибки границ, сравниваете Linear Scan, Binary Search и Hash Table для многих запросов и ищете число в Array, который задан формулой.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 2}, {Set: "two-pointers", Chapter: 1}, {Set: "two-pointers", Chapter: 3}},
			Lesson:        lesson1,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/binary-search/",
					Number:     new(int64(704)),
					Title:      "Binary Search",
					Difficulty: "easy",
					Topics:     []string{"Array", "Binary Search"},
					Note:       "Binary Search держит индекс target, если он есть, в отрезке [lo, hi]. n = len(nums). Время: O(log n), не больше ⌊log₂ n⌋ + 1 проверок середины, для n = 10⁴ это 14. Память: O(1) дополнительно: lo, hi, mid; ответ O(1). Linear Scan даёт O(n), до 10⁴ сравнений. Для [−1, 0, 3, 5, 9, 12] и 9: nums[mid] = 3 и 9, ответ 4.",
					Statement: `<p>Дан Array целых чисел <code>nums</code>, упорядоченный по возрастанию, и целое число <code>target</code>. Напишите функцию, которая ищет <code>target</code> в <code>nums</code>. Если <code>target</code> есть в <code>nums</code>, верните его индекс. Иначе верните <code>-1</code>.</p><p>Нужен алгоритм со временем <code>O(log n)</code>.</p><p>Метод класса <code>Solution</code>: <code>def search(self, nums: list[int], target: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [-1,0,3,5,9,12], target = 9
<strong>Выход:</strong> 4
<strong>Пояснение:</strong> 9 есть в nums, его индекс 4.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [-1,0,3,5,9,12], target = 2
<strong>Выход:</strong> -1
<strong>Пояснение:</strong> 2 нет в nums, поэтому верните -1.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>4</sup></code></li><li><code>-10<sup>4</sup> &lt; nums[i], target &lt; 10<sup>4</sup></code></li><li>все числа в <code>nums</code> <strong>разные</strong></li><li><code>nums</code> упорядочен по возрастанию</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "search"}, Cases: []sets.TestCase{
						{Input: "[[-1,0,3,5,9,12],9]", Expected: new("4")},
						{Input: "[[-1,0,3,5,9,12],2]", Expected: new("-1")},
						{Input: "[[5],5]", Expected: new("0")},
						{Input: "[[1,3],0]", Expected: new("-1")},
						{Input: "[[-9999,-5,0,7,9999],9999]", Expected: new("4")},
						{Input: "[[1,3,5,7,9,11,13,15,17],1]", Expected: new("0")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/valid-perfect-square/",
					Number:     new(int64(367)),
					Title:      "Valid Perfect Square",
					Difficulty: "easy",
					Topics:     []string{"Math", "Binary Search"},
					Note:       "Binary Search по x на отрезке [1, num]: x · x растёт вместе с x. Время: O(log num), не больше 31 проверки при num ≤ 2³¹ − 1. Память: O(1) дополнительно, ответ bool. Linear Scan x = 1, 2, ... делает до 46 341 проверки: O(√num). Для num = 16: mid = 8 и 4, ответ True.",
					Statement: `<p>Дано положительное целое число <code>num</code>. Верните <code>True</code>, <em>если</em> <code>num</code> <em>является точным квадратом, иначе верните</em> <code>False</code>.</p><p><strong>Точный квадрат</strong> - это целое число, которое равно квадрату целого числа. Другими словами, это произведение некоторого целого числа на само себя.</p><p>Нельзя использовать встроенные функции библиотек, например <code>sqrt</code>.</p><p>Метод класса <code>Solution</code>: <code>def isPerfectSquare(self, num: int) -&gt; bool</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> num = 16
<strong>Выход:</strong> True
<strong>Пояснение:</strong> Верните True, потому что 4 * 4 = 16 и 4 - целое число.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> num = 14
<strong>Выход:</strong> False
<strong>Пояснение:</strong> Верните False, потому что 3.742 * 3.742 = 14 и 3.742 - не целое число.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ num ≤ 2<sup>31</sup> - 1</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "isPerfectSquare"}, Cases: []sets.TestCase{
						{Input: "[16]", Expected: new("True")},
						{Input: "[14]", Expected: new("False")},
						{Input: "[1]", Expected: new("True")},
						{Input: "[2147395600]", Expected: new("True")},
						{Input: "[2147483647]", Expected: new("False")},
						{Input: "[2147395599]", Expected: new("False")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/minimum-common-value/",
					Number:     new(int64(2540)),
					Title:      "Minimum Common Value",
					Difficulty: "easy",
					Topics:     []string{"Array", "Hash Table", "Two Pointers", "Binary Search"},
					Note:       "Для каждого x из nums1 по порядку ищите x в nums2 через Binary Search; первое найденное x и есть ответ. n = len(nums1), m = len(nums2). Время: O(n log m), до n · (⌊log₂ m⌋ + 1) проверок, для n = m = 10⁵ это 1,7 · 10⁶. Память: O(1) дополнительно, ответ O(1). Two Pointers из главы 3 лекции Two Pointers дают O(n + m) времени и O(1) памяти. set(nums2) даёт ожидаемое O(n + m), но O(m) памяти.",
					Statement: `<p>Даны два Array целых чисел <code>nums1</code> и <code>nums2</code>, упорядоченные по неубыванию (каждое следующее число не меньше предыдущего). Верните <em><strong>наименьшее общее целое число</strong> этих двух Array</em>. Если у <code>nums1</code> и <code>nums2</code> нет общего целого числа, верните <code>-1</code>.</p><p>Целое число называют <strong>общим</strong> для <code>nums1</code> и <code>nums2</code>, если оно встречается в каждом из двух Array <strong>хотя бы один раз</strong>.</p><p>Метод класса <code>Solution</code>: <code>def getCommon(self, nums1: list[int], nums2: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums1 = [1,2,3], nums2 = [2,4]
<strong>Выход:</strong> 2
<strong>Пояснение:</strong> Наименьшее общее число двух Array равно 2, поэтому верните 2.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums1 = [1,2,3,6], nums2 = [2,3,4,5]
<strong>Выход:</strong> 2
<strong>Пояснение:</strong> Общих чисел два: 2 и 3. Наименьшее из них 2, поэтому верните 2.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums1.length, nums2.length ≤ 10<sup>5</sup></code></li><li><code>1 ≤ nums1[i], nums2[j] ≤ 10<sup>9</sup></code></li><li><code>nums1</code> и <code>nums2</code> упорядочены по <strong>неубыванию</strong></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "getCommon"}, Cases: []sets.TestCase{
						{Input: "[[1,2,3],[2,4]]", Expected: new("2")},
						{Input: "[[1,2,3,6],[2,3,4,5]]", Expected: new("2")},
						{Input: "[[1],[1]]", Expected: new("1")},
						{Input: "[[1,2,3],[4,5,6]]", Expected: new("-1")},
						{Input: "[[5,5,5,7],[1,7,7]]", Expected: new("7")},
						{Input: "[[1000000000],[1,2,1000000000]]", Expected: new("1000000000")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/192/A",
					Title:      "Funky Numbers",
					Difficulty: "medium",
					Topics:     []string{"Binary Search", "Brute Force", "Implementation"},
					Note:       "Codeforces, рейтинг 1300. Задача сложнее других задач главы. Выпишите треугольные числа T(k) < n в list и для каждого ищите n − T(k) в этом list через Binary Search. K - число таких T(k), K ≤ 44 720 при n ≤ 10⁹. Время: O(K log K), около 44 720 · 16 ≈ 7 · 10⁵ проверок. Память: O(K) для list, ответ O(1). Двойной цикл по всем i и всем j даёт K² ≈ 2 · 10⁹ сравнений, около 200 с. Для n = 256: 3 + 253 = T(2) + T(22), ответ YES.",
					Statement:  `<p>Как вы хорошо знаете, в этом году самые модные числа - это так называемые треугольные числа, то есть целые числа, которые можно записать как <code>k(k + 1) / 2</code>, где <code>k</code> - некоторое целое положительное число. А самые крутые числа - те, которые можно записать как сумму двух треугольных чисел.</p><p>Известный хипстер Андрей обожает всё модное и крутое, но, к сожалению, плохо знает математику. Дано число <code>n</code>. Помогите ему узнать, можно ли записать это число как сумму двух треугольных чисел (не обязательно разных)!</p><h3>Входные данные</h3><p>В первой строке записано целое число <code>n</code> (<code>1 ≤ n ≤ 10<sup>9</sup></code>).</p><h3>Выходные данные</h3><p>Выведите «YES» (без кавычек), если <code>n</code> можно записать как сумму двух треугольных чисел, иначе выведите «NO» (без кавычек).</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>256</pre><p><strong>Выходные данные:</strong></p><pre>YES</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>512</pre><p><strong>Выходные данные:</strong></p><pre>NO</pre><h3>Примечание</h3><p>В первом примере <code>256 = 2 · 3 / 2 + 22 · 23 / 2</code>.</p><p>Во втором примере число 512 нельзя записать как сумму двух треугольных чисел.</p><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 10<sup>9</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "256\n", Expected: new("YES\n")},
						{Input: "512\n", Expected: new("NO\n")},
						{Input: "1\n", Expected: new("NO\n")},
						{Input: "2\n", Expected: new("YES\n")},
						{Input: "999999999\n", Expected: new("YES\n")},
						{Input: "1000000000\n", Expected: new("NO\n")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:      "bs1-checks",
					Type:    "short",
					Prompt:  "Упорядоченный Array содержит 500 чисел. Сколько проверок середины сделает Binary Search в худшем случае?",
					Answer:  "9",
					Explain: "1. Перед каждой проверкой цикл оставляет не больше половины кандидатов: ⌊L / 2⌋ из L, пока L ≥ 1. 2. Выпишем максимум кандидатов перед проверками для n = 500: 500, 250, 125, 62, 31, 15, 7, 3, 1. 3. В цепочке 9 чисел, поэтому в худшем случае будет 9 проверок середины. 4. Проверка формулой: 2⁸ = 256 ≤ 500 < 512 = 2⁹, значит ⌊log₂ 500⌋ + 1 = 8 + 1 = 9.",
					CommonMistakes: map[string]string{
						"8":   "8 равно ⌊log₂ 500⌋ (столько делений 500 //= 2 до 1), но забывает последнюю проверку, когда остался 1 последний кандидат.",
						"10":  "10 получается, если взять 9 вместо ⌊log₂ 500⌋ = 8 и прибавить 1. Но 2⁸ = 256 ≤ 500 < 512 = 2⁹, поэтому ⌊log₂ 500⌋ = 8.",
						"250": "250 это сколько кандидатов останется после первой проверки середины, а не число всех проверок.",
						"500": "500 проверок в худшем случае делает Linear Scan, а Binary Search каждый раз оставляет не больше половины кандидатов.",
					},
					WrongHint: "Выпишите число кандидатов перед каждой проверкой (500, 250, 125, ...) вплоть до 1 включительно и посчитайте числа в цепочке (или найдите ⌊log₂ 500⌋ + 1).",
				},
				{
					ID:      "bs1-trace",
					Type:    "short",
					Prompt:  "Дан упорядоченный Array a = [2, 5, 9, 14, 19, 25, 31, 40] и target = 35. Обычный Binary Search начинает с lo = 0, hi = 7 и на каждом шаге берёт mid = (lo + hi) // 2 (while lo ≤ hi). Сколько проверок середины он сделает до ответа -1?",
					Answer:  "4",
					Explain: "1. Шаг 1: lo = 0, hi = 7, mid = (0 + 7) // 2 = 3. Проверяем a[3] = 14 < 35, сдвигаем lo = 4. 2. Шаг 2: lo = 4, hi = 7, mid = (4 + 7) // 2 = 5. Проверяем a[5] = 25 < 35, сдвигаем lo = 6. 3. Шаг 3: lo = 6, hi = 7, mid = (6 + 7) // 2 = 6. Проверяем a[6] = 31 < 35, сдвигаем lo = 7. 4. Шаг 4: lo = 7, hi = 7, mid = 7. Проверяем a[7] = 40 > 35, сдвигаем hi = 6. Теперь lo = 7 > hi = 6, цикл завершён: всего 4 проверки.",
					CommonMistakes: map[string]string{
						"3": "При 3 проверках цикл остановился бы на lo = 7, hi = 7, но условие lo ≤ hi требует проверить последний индекс 7 (a[7] = 40).",
						"5": "После четвёртой проверки при mid = 7 получаем hi = 6 < lo = 7: отрезок пуст, пятой проверки не будет.",
						"8": "8 это длина Array a (столько сравнений сделал бы Linear Scan), а Binary Search делает не больше ⌊log₂ 8⌋ + 1 = 4 проверок.",
						"7": "7 это начальный индекс hi = len(a) − 1, а не количество проверок середины.",
					},
					WrongHint: "Пройдите шаги с lo = 0, hi = 7 и mid = (lo + hi) // 2, не забывая последний шаг, когда lo и hi совпали на индексе 7.",
				},
				{
					ID:       "bs1-while-lt",
					Type:     "code",
					Prompt:   "В коде допущена одна ошибка в условии цикла: написано while lo < hi вместо while lo <= hi. На каком входе функция вернёт -1, хотя target есть в Array a?",
					Language: "python",
					Code: `def search(a, target):
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
					Options: []string{
						"a = [2, 5, 9], target = 5",
						"a = [2, 5, 9, 14], target = 9",
						"a = [1, 4, 7, 10, 13], target = 10",
						"a = [2, 5, 9], target = 9",
					},
					Answer:  3,
					Explain: "1. При lo = 0, hi = 2 для a = [2, 5, 9] и target = 9 первая середина mid = (0 + 2) // 2 = 1 даёт a[1] = 5 < 9, поэтому lo = 2. 2. Теперь lo = 2 и hi = 2: единственный оставшийся кандидат находится в индексе 2, где стоит target = 9. 3. Но условие цикла lo < hi при 2 < 2 ложно, поэтому цикл завершается без проверки a[2] и возвращает -1 вместо 2. Условие while lo <= hi проверяет и отрезок из одного элемента.",
					OptionExplains: []string{
						"Для a = [2, 5, 9] и target = 5 сразу lo = 0, hi = 2 (0 < 2), mid = 1 и a[1] == 5: функция верно вернёт 1 на первой проверке.",
						"Для a = [2, 5, 9, 14] и target = 9 при lo = 0, hi = 3 середина mid = 1 (a[1] = 5 < 9) сдвигает lo = 2. На следующем шаге 2 < 3 верно, mid = 2 и a[2] == 9: функция вернёт 2.",
						"Для a = [1, 4, 7, 10, 13] и target = 10 при lo = 0, hi = 4 середина mid = 2 (7 < 10) даёт lo = 3, hi = 4. На следующем шаге 3 < 4 верно, mid = 3 и a[3] == 10: функция вернёт 3.",
						"",
					},
				},
				{
					ID:       "bs1-infinite-loop",
					Type:     "code",
					Prompt:   "В ветке a[mid] < target по ошибке написали lo = mid вместо lo = mid + 1. Что произойдёт при вызове search([3, 8], 8)?",
					Language: "python",
					Code: `def search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid
        else:
            hi = mid - 1
    return -1`,
					Options: []string{
						"Функция вернёт 1 после двух проверок середины",
						"Цикл не закончится: mid всегда будет равен 0, и lo останется 0",
						"Функция вернёт -1, потому что пропустит последний элемент",
						"Возникнет IndexError при чтении a[mid]",
					},
					Answer:  1,
					Explain: "1. Сначала lo = 0 и hi = 1, середина mid = (0 + 1) // 2 = 0 (деление // 2 округляет вниз). 2. Проверяем a[0] = 3 < 8: срабатывает ветка lo = mid, поэтому lo снова становится 0, а hi остаётся 1. 3. Границы [0, 1] не изменились, на следующем шаге снова mid = 0, и цикл while lo <= hi работает бесконечно. 4. Чтобы сузить отрезок, уже проверенный индекс mid нужно исключить: lo = mid + 1.",
					OptionExplains: []string{
						"После первой проверки при mid = 0 ветка lo = mid оставляет lo = 0 и hi = 1 без сдвига к индексу 1. Поэтому до a[1] = 8 проверка никогда не дойдёт.",
						"",
						"Цикл while lo <= hi заканчивается только при lo > hi, а здесь границы [0, 1] вообще не меняются. Поэтому до строки return -1 управление не дойдёт.",
						"Индекс mid = (0 + 1) // 2 всегда равен 0, и оба конца отрезка остаются в пределах [0, 1]. Выхода за границы Array здесь нет.",
					},
				},
				{
					ID:       "bs1-hi-bound",
					Type:     "code",
					Prompt:   "В классическом Binary Search с циклом while lo <= hi задали hi = len(a) вместо len(a) - 1. На каком входе возникнет ошибка IndexError?",
					Language: "python",
					Code: `def search(a, target):
    lo, hi = 0, len(a)
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
					Options: []string{
						"a = [2, 5, 8], target = 5",
						"a = [2, 5, 8], target = 8",
						"a = [2, 5, 8], target = 0",
						"a = [2, 5, 8], target = 10",
					},
					Answer:  3,
					Explain: "1. Для a = [2, 5, 8] длина len(a) = 3, поэтому начальные границы lo = 0, hi = 3. 2. При target = 10 шаг 1: mid = (0 + 3) // 2 = 1, a[1] = 5 < 10, поэтому lo = 2. Шаг 2: mid = (2 + 3) // 2 = 2, a[2] = 8 < 10, поэтому lo = 3. 3. Шаг 3: lo = 3, hi = 3, условие 3 ≤ 3 верно, mid = 3. При чтении a[3] Python выдаёт IndexError, потому что допустимые индексы только 0, 1 и 2. При hi = len(a) − 1 на шаге 3 уже было бы lo = 3 > hi = 2.",
					OptionExplains: []string{
						"При target = 5 первая середина mid = (0 + 3) // 2 = 1 сразу находит a[1] == 5 и возвращает 1 без выхода за границы.",
						"При target = 8 шаг 1 даёт mid = 1 (5 < 8, lo = 2), а шаг 2 даёт mid = (2 + 3) // 2 = 2: a[2] == 8, функция возвращает 2 и не доходит до индекса 3.",
						"При target = 0 все числа больше цели: mid = 1 сдвигает hi = 0, затем mid = 0 сдвигает hi = -1. Условие 0 ≤ -1 ложно, функция возвращает -1 без ошибки.",
						"",
					},
				},
				{
					ID:       "bs1-slice",
					Type:     "code",
					Prompt:   "Функция has_num проверяет, есть ли число target в упорядоченном Array a длины n. Почему на больших входах она работает хуже обычного цикла с индексами lo и hi?",
					Language: "python",
					Code: `def has_num(a, target):
    if not a:
        return False
    mid = (len(a) - 1) // 2
    if a[mid] == target:
        return True
    if a[mid] < target:
        return has_num(a[mid + 1:], target)
    return has_num(a[:mid], target)`,
					Options: []string{
						"Срез копирует ссылки: время и дополнительная память становятся O(n) вместо O(log n) и O(1)",
						"Операция среза в Python перебирает все пары элементов, из-за чего время растёт до O(n²)",
						"Каждый рекурсивный вызов копирует весь Array целиком, поэтому и время, и память равны O(n log n)",
						"Глубина Recursion равна n, а не log₂ n, поэтому Call Stack переполняется",
					},
					Answer:  0,
					Explain: "1. Каждый рекурсивный вызов делает срез половины текущего списка (длины не больше n / 2, n / 4, ...). 2. Копирование ссылок во всех срезах складывается в сумму меньше n: время работы равно O(n) вместо O(log n). 3. Все срезы остаются в памяти на Call Stack, пока не завершатся вложенные вызовы: дополнительная память тоже O(n) вместо O(1). 4. Кроме того, при поиске индекса срез теряет исходные позиции элементов в a.",
					OptionExplains: []string{
						"",
						"Срез a[mid + 1:] копирует только элементы своей половины, один за другим, а не вложенными циклами. Сумма длин половин n / 2 + n / 4 + ... меньше n, а не n².",
						"На каждом уровне копируется только половина оставшегося отрезка (n / 2, n / 4, ...), а не все n элементов. Сумма n / 2 + n / 4 + ... меньше n, поэтому оценка равна O(n), а не O(n log n).",
						"После каждой проверки отбрасывается половина элементов, поэтому число вложенных вызовов не больше ⌊log₂ n⌋ + 2 (O(log n)), а не n.",
					},
				},
				{
					ID:     "bs1-when",
					Type:   "choice",
					Prompt: "Дан неупорядоченный Array a из n = 100 000 чисел, и нужно один раз проверить, есть ли в нём число x. Какой способ делает меньше всего действий и тратит меньше дополнительной памяти?",
					Options: []string{
						"Linear Scan: до 100 000 сравнений и O(1) дополнительной памяти",
						"Sorting и Binary Search: около 17 проверок вместо 100 000",
						"Построить set и проверить x in s: ожидаемое O(1) без лишних проходов",
						"Сразу запустить Binary Search на a без Sorting: до 17 проверок и O(1) памяти",
					},
					Answer:  0,
					Explain: "1. Запрос всего один, а Array изначально не упорядочен. 2. Linear Scan просматривает элементы по одному, делает не больше 100 000 сравнений и не требует дополнительной памяти: O(n) времени и O(1) памяти. 3. Любая подготовка данных (Sorting за O(n log n) или построение Hash Table set за ожидаемое O(n)) сама читает все n элементов до первого ответа, поэтому для одного запроса она дороже Linear Scan.",
					OptionExplains: []string{
						"",
						"Само Sorting сначала делает около n · 17 ≈ 1,7 · 10⁶ сравнений и для sorted(a) берёт O(n) дополнительной памяти. Выгода от 17 проверок Binary Search появляется только при большом числе запросов.",
						"Поиск x in s после создания set стоит ожидаемое O(1), но сначала set(a) добавляет в Hash Table все 100 000 чисел: это не меньше работы, чем один Linear Scan, плюс O(n) памяти.",
						"Инвариант Binary Search держится на порядке элементов. На неупорядоченном Array проверка середины может отбросить ту половину, где на самом деле лежит x.",
					},
				},
				{
					ID:       "bs1-formula-bounds",
					Type:     "code",
					Prompt:   "LeetCode 367. Чтобы искать корень быстрее, в проверке точного квадрата задали верхнюю границу hi = num // 2. На каком корректном входе num ≥ 1 функция вернёт неверный ответ?",
					Language: "python",
					Code: `def is_square(num):
    lo, hi = 1, num // 2
    while lo <= hi:
        mid = (lo + hi) // 2
        if mid * mid == num:
            return True
        if mid * mid < num:
            lo = mid + 1
        else:
            hi = mid - 1
    return False`,
					Options: []string{
						"num = 1: отрезок [1, 0] сразу пуст, функция вернёт False вместо True",
						"num = 4: ответ x = 2 равен границе hi и не успеет провериться",
						"num = 9: квадрат середины на первом шаге меньше 9, ответ потеряется",
						"num = 16: возникнет IndexError при проверке mid * mid",
					},
					Answer:  0,
					Explain: "1. При num = 1 получаем lo = 1 и hi = 1 // 2 = 0. 2. Условие lo ≤ hi (1 ≤ 0) сразу ложно, цикл даже не запускается, и функция возвращает False. 3. Но 1 = 1 · 1 является точным квадратом, правильный ответ True. 4. При границе hi = num (или при отдельной проверке малых чисел) отрезок [1, 1] включает ответ x = 1.",
					OptionExplains: []string{
						"",
						"При num = 4 границы равны [1, 2]: на шаге 1 mid = 1 (1 < 4, lo = 2), на шаге 2 mid = 2 (2 · 2 == 4), функция верно вернёт True.",
						"При num = 9 границы равны [1, 4]: mid = 2 (4 < 9, lo = 3), затем mid = 3 (3 · 3 == 9), функция верно вернёт True.",
						"В коде вообще нет обращений к элементам Array по индексу: проверяется формула mid * mid, поэтому IndexError здесь невозможен.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Binary Search в упорядоченном Array", URL: "https://ru.wikipedia.org/wiki/%D0%94%D0%B2%D0%BE%D0%B8%D1%87%D0%BD%D1%8B%D0%B9_%D0%BF%D0%BE%D0%B8%D1%81%D0%BA", Source: "Википедия"},
				{Title: "Binary Search по целым числам", URL: "https://neerc.ifmo.ru/wiki/index.php?title=%D0%A6%D0%B5%D0%BB%D0%BE%D1%87%D0%B8%D1%81%D0%BB%D0%B5%D0%BD%D0%BD%D1%8B%D0%B9_%D0%B4%D0%B2%D0%BE%D0%B8%D1%87%D0%BD%D1%8B%D0%B9_%D0%BF%D0%BE%D0%B8%D1%81%D0%BA", Source: "Викиконспекты ИТМО"},
				{Title: "Binary Search: идея и реализация", URL: "https://ikcprog.github.io/topics/binsearch/", Source: "Школа олимпиадного программирования ИКЦ"},
				{Title: "Почему в Binary Search легко ошибиться", URL: "https://codechick.io/journal/binary-search-pochemu-vse-pishut-s-bagom", Source: "Журнал CodeChick"},
			},
			Figures: []sets.Figure{
				{
					ID:    "bs1-search",
					Title: "Binary Search: поиск 23",
					Frames: []sets.FigureFrame{
						{Caption: "lo = 0, hi = 9, mid = 4. a[4] = 16 меньше 23, поэтому 23 может быть только правее: lo = 5.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 8, 12, 16, 23, 38, 56, 72, 91}, Marked: []int{4}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 4}, {Name: "hi", Cell: 9}}, Window: &[2]int{0, 9}},
						}},
						{Caption: "lo = 5, hi = 9, mid = 7. a[7] = 56 больше 23: hi = 6. Затемнены индексы, которые больше не кандидаты.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 8, 12, 16, 23, 38, 56, 72, 91}, Marked: []int{7}, Dimmed: []int{0, 1, 2, 3, 4}, Pointers: &sets.Pointers{{Name: "lo", Cell: 5}, {Name: "mid", Cell: 7}, {Name: "hi", Cell: 9}}, Window: &[2]int{5, 9}},
						}},
						{Caption: "lo = 5, hi = 6, mid = 5. a[5] = 23: ответ 5 после 3 проверок. Linear Scan проверил бы 6 чисел.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 8, 12, 16, 23, 38, 56, 72, 91}, Marked: []int{5}, Dimmed: []int{0, 1, 2, 3, 4, 7, 8, 9}, Pointers: &sets.Pointers{{Name: "lo", Cell: 5}, {Name: "mid", Cell: 5}, {Name: "hi", Cell: 6}}, Window: &[2]int{5, 6}},
						}},
					},
				},
				{
					ID:    "bs1-miss",
					Title: "Binary Search: числа 40 нет",
					Frames: []sets.FigureFrame{
						{Caption: "mid = 4: 16 < 40, lo = 5.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 8, 12, 16, 23, 38, 56, 72, 91}, Marked: []int{4}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 4}, {Name: "hi", Cell: 9}}, Window: &[2]int{0, 9}},
						}},
						{Caption: "mid = 7: 56 > 40, hi = 6.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 8, 12, 16, 23, 38, 56, 72, 91}, Marked: []int{7}, Dimmed: []int{0, 1, 2, 3, 4}, Pointers: &sets.Pointers{{Name: "lo", Cell: 5}, {Name: "mid", Cell: 7}, {Name: "hi", Cell: 9}}, Window: &[2]int{5, 9}},
						}},
						{Caption: "mid = 5: 23 < 40, lo = 6.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 8, 12, 16, 23, 38, 56, 72, 91}, Marked: []int{5}, Dimmed: []int{0, 1, 2, 3, 4, 7, 8, 9}, Pointers: &sets.Pointers{{Name: "lo", Cell: 5}, {Name: "mid", Cell: 5}, {Name: "hi", Cell: 6}}, Window: &[2]int{5, 6}},
						}},
						{Caption: "mid = 6: 38 < 40, lo = 7. Это 4-я проверка: для n = 10 больше не бывает.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 8, 12, 16, 23, 38, 56, 72, 91}, Marked: []int{6}, Dimmed: []int{0, 1, 2, 3, 4, 5, 7, 8, 9}, Pointers: &sets.Pointers{{Name: "lo", Cell: 6}, {Name: "mid", Cell: 6}, {Name: "hi", Cell: 6}}, Window: &[2]int{6, 6}},
						}},
						{Caption: "lo = 7, hi = 6: отрезок пуст, и цикл while lo ≤ hi закончился. 40 стояло бы между 38 и 56. Ответ −1.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 5, 8, 12, 16, 23, 38, 56, 72, 91}, Dimmed: []int{0, 1, 2, 3, 4, 5, 6, 7, 8, 9}, Pointers: &sets.Pointers{{Name: "lo", Cell: 7}, {Name: "hi", Cell: 6}}},
						}},
					},
				},
				{
					ID:    "bs1-squares",
					Title: "Квадраты без хранения: num = 50",
					Frames: []sets.FigureFrame{
						{Caption: "lo = 1, hi = 50, mid = 25: 625 > 50, hi = 24.", Rows: []sets.FigureRow{
							{Label: "lo / mid / hi", Cells: []any{1, 25, 50}, Marked: []int{1}},
							{Label: "mid · mid", Cells: []any{625}},
						}},
						{Caption: "mid = 12: 144 > 50, hi = 11.", Rows: []sets.FigureRow{
							{Label: "lo / mid / hi", Cells: []any{1, 12, 24}, Marked: []int{1}},
							{Label: "mid · mid", Cells: []any{144}},
						}},
						{Caption: "mid = 6: 36 < 50, lo = 7.", Rows: []sets.FigureRow{
							{Label: "lo / mid / hi", Cells: []any{1, 6, 11}, Marked: []int{1}},
							{Label: "mid · mid", Cells: []any{36}},
						}},
						{Caption: "mid = 9: 81 > 50, hi = 8.", Rows: []sets.FigureRow{
							{Label: "lo / mid / hi", Cells: []any{7, 9, 11}, Marked: []int{1}},
							{Label: "mid · mid", Cells: []any{81}},
						}},
						{Caption: "mid = 7: 49 < 50, lo = 8.", Rows: []sets.FigureRow{
							{Label: "lo / mid / hi", Cells: []any{7, 7, 8}, Marked: []int{1}},
							{Label: "mid · mid", Cells: []any{49}},
						}},
						{Caption: "mid = 8: 64 > 50, hi = 7.", Rows: []sets.FigureRow{
							{Label: "lo / mid / hi", Cells: []any{8, 8, 8}, Marked: []int{1}},
							{Label: "mid · mid", Cells: []any{64}},
						}},
						{Caption: "lo = 8 больше hi = 7: целого x с x · x = 50 нет. 6 проверок, ответ False. Квадраты 49 и 64 стоят по обе стороны от 50.", Rows: []sets.FigureRow{
							{Label: "lo / hi", Cells: []any{8, 7}},
						}},
					},
				},
			},
		},
		{
			Title:         "Lower Bound, Upper Bound и bisect",
			Summary:       "Часто нужно не само число, а граница: первая позиция, где условие начинает выполняться. Lower Bound и Upper Bound находят её за O(log n), а модуль bisect делает это в Python. Вы считаете числа в отрезке, отвечаете на много запросов и ищете номер группы по Prefix Sum.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "prefix-sums", Chapter: 1}},
			Lesson:        lesson2,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/search-insert-position/",
					Number:     new(int64(35)),
					Title:      "Search Insert Position",
					Difficulty: "easy",
					Topics:     []string{"Array", "Binary Search"},
					Note:       "Ответ - Lower Bound: первый индекс i с nums[i] ≥ target, или n, если такого нет. n = len(nums). Время: O(log n), не больше 14 проверок для n = 10⁴. Память: O(1) дополнительно, ответ O(1). bisect_left(nums, target) делает то же. Linear Scan делает до 10⁴ сравнений. Для [1, 3, 5, 6] и 2: nums[mid] = 5, 3, 1, ответ 1.",
					Statement: `<p>Дан упорядоченный Array из разных целых чисел и число <code>target</code>. Если <code>target</code> есть в Array, верните его индекс. Если нет, верните индекс, на котором он стоял бы после вставки с сохранением порядка.</p><p>Нужен алгоритм со временем <code>O(log n)</code>.</p><p>Метод класса <code>Solution</code>: <code>def searchInsert(self, nums: list[int], target: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,3,5,6], target = 5
<strong>Выход:</strong> 2</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,3,5,6], target = 2
<strong>Выход:</strong> 1</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [1,3,5,6], target = 7
<strong>Выход:</strong> 4</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>4</sup></code></li><li><code>-10<sup>4</sup> ≤ nums[i] ≤ 10<sup>4</sup></code></li><li>все числа в <code>nums</code> <strong>разные</strong> и упорядочены по <strong>возрастанию</strong></li><li><code>-10<sup>4</sup> ≤ target ≤ 10<sup>4</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "searchInsert"}, Cases: []sets.TestCase{
						{Input: "[[1,3,5,6],5]", Expected: new("2")},
						{Input: "[[1,3,5,6],2]", Expected: new("1")},
						{Input: "[[1,3,5,6],7]", Expected: new("4")},
						{Input: "[[1,3,5,6],0]", Expected: new("0")},
						{Input: "[[7],7]", Expected: new("0")},
						{Input: "[[-10000,10000],0]", Expected: new("1")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/706/B",
					Title:      "Interesting drink",
					Difficulty: "easy",
					Topics:     []string{"Array", "Binary Search", "Sorting"},
					Note:       "Codeforces, рейтинг 1100. Упорядочите цены один раз; ответ дня - bisect_right(x, m), число цен ≤ m. n - число магазинов, q - число дней. Время: O(n log n + q log n). Память: O(n) для упорядоченной копии, ответ O(q). Linear Scan каждого дня даёт O(nq) = 10¹⁰ сравнений при n = q = 10⁵. Счётчик цен с Prefix Sum по значениям даёт O(n + q + V) при V = 10⁵. Для цен [3, 10, 8, 6, 11] и m = 10: ответ 4, bisect_left дал бы 3.",
					Statement: `<p>Василий любит отдыхать после тяжёлой работы, поэтому его часто можно встретить в баре рядом. Как и все программисты, он любит знаменитый напиток «Beecola». Его продают в <code>n</code> разных магазинах города. Известно, что бутылка напитка в магазине <code>i</code> стоит <code>x<sub>i</sub></code> монет.</p><p>Василий хочет покупать любимый напиток <code>q</code> дней подряд. Он знает, что в <code>i</code>-й день сможет потратить <code>m<sub>i</sub></code> монет. Для каждого дня он хочет узнать, в скольких разных магазинах он сможет купить бутылку «Beecola».</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>n</code> (<code>1 ≤ n ≤ 100 000</code>): количество магазинов в городе, где продают любимый напиток Василия.</p><p>Во второй строке записаны <code>n</code> целых чисел <code>x<sub>i</sub></code> (<code>1 ≤ x<sub>i</sub> ≤ 100 000</code>): цены бутылки напитка в <code>i</code>-м магазине.</p><p>В третьей строке записано одно целое число <code>q</code> (<code>1 ≤ q ≤ 100 000</code>): количество дней, в которые Василий хочет купить напиток.</p><p>Дальше идут <code>q</code> строк. В <code>i</code>-й из них записано одно целое число <code>m<sub>i</sub></code> (<code>1 ≤ m<sub>i</sub> ≤ 10<sup>9</sup></code>): количество монет, которое Василий может потратить в <code>i</code>-й день.</p><h3>Выходные данные</h3><p>Выведите <code>q</code> целых чисел. <code>i</code>-е из них должно быть равно количеству магазинов, где Василий сможет купить бутылку напитка в <code>i</code>-й день.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>5
3 10 8 6 11
4
1
10
3
11</pre><p><strong>Выходные данные:</strong></p><pre>0
4
1
5</pre><h3>Примечание</h3><p>В первый день Василий не сможет купить напиток ни в одном магазине.</p><p>Во второй день Василий может купить напиток в магазинах 1, 2, 3 и 4.</p><p>В третий день Василий может купить напиток только в магазине номер 1.</p><p>Наконец, в последний день Василий может купить напиток в любом магазине.</p><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 100 000</code></li><li><code>1 ≤ x<sub>i</sub> ≤ 100 000</code></li><li><code>1 ≤ q ≤ 100 000</code></li><li><code>1 ≤ m<sub>i</sub> ≤ 10<sup>9</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "5\n3 10 8 6 11\n4\n1\n10\n3\n11\n", Expected: new("0\n4\n1\n5\n")},
						{Input: "1\n5\n3\n4\n5\n6\n", Expected: new("0\n1\n1\n")},
						{Input: "4\n2 2 2 2\n3\n1\n2\n1000000000\n", Expected: new("0\n4\n4\n")},
						{Input: "6\n7 3 7 1 10 3\n4\n3\n6\n7\n9\n", Expected: new("3\n3\n5\n5\n")},
						{Input: "3\n100000 1 50000\n2\n99999\n100000\n", Expected: new("2\n3\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/find-first-and-last-position-of-element-in-sorted-array/",
					Number:     new(int64(34)),
					Title:      "Find First and Last Position of Element in Sorted Array",
					Difficulty: "medium",
					Topics:     []string{"Array", "Binary Search"},
					Note:       "Ответ [bisect_left, bisect_right − 1], если bisect_left < bisect_right, иначе [−1, −1]. n = len(nums). Время: O(log n), два поиска по ⌊log₂ n⌋ + 1 проверок, для n = 10⁵ до 34. Память: O(1) дополнительно, ответ из двух чисел. Поиск одного вхождения и шаги в стороны дают O(n) на Array из одинаковых чисел.",
					Statement: `<p>Дан Array целых чисел <code>nums</code>, упорядоченный по неубыванию (каждое следующее число не меньше предыдущего). Найдите начальную и конечную позиции заданного числа <code>target</code>.</p><p>Если <code>target</code> нет в Array, верните <code>[-1, -1]</code>.</p><p>Нужен алгоритм со временем <code>O(log n)</code>.</p><p>Метод класса <code>Solution</code>: <code>def searchRange(self, nums: list[int], target: int) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [5,7,7,8,8,10], target = 8
<strong>Выход:</strong> [3,4]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [5,7,7,8,8,10], target = 6
<strong>Выход:</strong> [-1,-1]</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [], target = 0
<strong>Выход:</strong> [-1,-1]</pre><h3>Ограничения</h3><ul><li><code>0 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>-10<sup>9</sup> ≤ nums[i] ≤ 10<sup>9</sup></code></li><li><code>nums</code> упорядочен по неубыванию</li><li><code>-10<sup>9</sup> ≤ target ≤ 10<sup>9</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "searchRange"}, Cases: []sets.TestCase{
						{Input: "[[5,7,7,8,8,10],8]", Expected: new("[3,4]")},
						{Input: "[[5,7,7,8,8,10],6]", Expected: new("[-1,-1]")},
						{Input: "[[],0]", Expected: new("[-1,-1]")},
						{Input: "[[1],1]", Expected: new("[0,0]")},
						{Input: "[[2,2,2,2,2],2]", Expected: new("[0,4]")},
						{Input: "[[-1000000000,0,1000000000],1000000000]", Expected: new("[2,2]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/successful-pairs-of-spells-and-potions/",
					Number:     new(int64(2300)),
					Title:      "Successful Pairs of Spells and Potions",
					Difficulty: "medium",
					Topics:     []string{"Array", "Two Pointers", "Binary Search", "Sorting"},
					Note:       "Упорядочите potions. spell ≥ 1, поэтому деление на spell не меняет знак ≥: пара успешна, если potion ≥ ⌈success / spell⌉ = (success + spell − 1) // spell; число таких зелий m − bisect_left(potions, need). n = len(spells), m = len(potions). Время: O(m log m + n log m). Память: O(m) для упорядоченной копии, ответ O(n). Brute Force проверяет n · m пар: 10¹⁰ при n = m = 10⁵. Для spell = 3, success = 7: need = 3, подходят 3 зелья из [1, 2, 3, 4, 5].",
					Statement: `<p>Даны два Array положительных целых чисел <code>spells</code> и <code>potions</code> длины <code>n</code> и <code>m</code>. <code>spells[i]</code> - сила <code>i</code>-го заклинания, <code>potions[j]</code> - сила <code>j</code>-го зелья.</p><p>Дано также целое число <code>success</code>. Пару из заклинания и зелья называют <strong>успешной</strong>, если <strong>произведение</strong> их сил <strong>не меньше</strong> <code>success</code>.</p><p>Верните Array <code>pairs</code> длины <code>n</code>, где <code>pairs[i]</code> - число <strong>зелий</strong>, которые дают успешную пару с <code>i</code>-м заклинанием.</p><p>Метод класса <code>Solution</code>: <code>def successfulPairs(self, spells: list[int], potions: list[int], success: int) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> spells = [5,1,3], potions = [1,2,3,4,5], success = 7
<strong>Выход:</strong> [4,0,3]
<strong>Пояснение:</strong>
- заклинание 0: 5 * [1,2,3,4,5] = [5,<strong>10</strong>,<strong>15</strong>,<strong>20</strong>,<strong>25</strong>]. Успешных пар 4.
- заклинание 1: 1 * [1,2,3,4,5] = [1,2,3,4,5]. Успешных пар 0.
- заклинание 2: 3 * [1,2,3,4,5] = [3,6,<strong>9</strong>,<strong>12</strong>,<strong>15</strong>]. Успешных пар 3.
Поэтому ответ [4,0,3].</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> spells = [3,1,2], potions = [8,5,8], success = 16
<strong>Выход:</strong> [2,0,2]
<strong>Пояснение:</strong>
- заклинание 0: 3 * [8,5,8] = [<strong>24</strong>,15,<strong>24</strong>]. Успешных пар 2.
- заклинание 1: 1 * [8,5,8] = [8,5,8]. Успешных пар 0.
- заклинание 2: 2 * [8,5,8] = [<strong>16</strong>,10,<strong>16</strong>]. Успешных пар 2.
Поэтому ответ [2,0,2].</pre><h3>Ограничения</h3><ul><li><code>n == spells.length</code></li><li><code>m == potions.length</code></li><li><code>1 ≤ n, m ≤ 10<sup>5</sup></code></li><li><code>1 ≤ spells[i], potions[i] ≤ 10<sup>5</sup></code></li><li><code>1 ≤ success ≤ 10<sup>10</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "successfulPairs"}, Cases: []sets.TestCase{
						{Input: "[[5,1,3],[1,2,3,4,5],7]", Expected: new("[4,0,3]")},
						{Input: "[[3,1,2],[8,5,8],16]", Expected: new("[2,0,2]")},
						{Input: "[[1],[1],1]", Expected: new("[1]")},
						{Input: "[[100000],[100000],10000000000]", Expected: new("[1]")},
						{Input: "[[2,7],[3,1,4,2],15]", Expected: new("[0,2]")},
						{Input: "[[4,4],[2,2,3,1],8]", Expected: new("[3,3]")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/474/B",
					Title:      "Worms",
					Difficulty: "medium",
					Topics:     []string{"Array", "Binary Search", "Prefix Sum"},
					Note:       "Codeforces, рейтинг 1200. Prefix Sum p[i] - номер последнего червяка в горке i + 1; ответ для q - bisect_left(p, q) + 1. n - число горок, m - число вопросов. Время: O(n + m log n). Память: O(n) для p, ответ O(m). Проход по горкам для каждого вопроса даёт O(nm) = 10¹⁰. Array владельцев каждого номера даёт O(S + m) времени и O(S) памяти, S ≤ 10⁶. Для a = [2, 7, 3, 4, 9] и q = 11: p = [2, 9, 12, 16, 25], ответ 3.",
					Statement: `<p>У Крота время обеда. Его друг Сурок приготовил ему к обеду интересную игру.</p><p>Сурок принёс Кроту <code>n</code> горок червяков, которые стоят по порядку. В <code>i</code>-й горке <code>a<sub>i</sub></code> червяков. Сурок пометил всех червяков подряд идущими целыми числами: червяки первой горки получили номера от <code>1</code> до <code>a<sub>1</sub></code>, червяки второй горки получили номера от <code>a<sub>1</sub> + 1</code> до <code>a<sub>1</sub> + a<sub>2</sub></code>, и так далее. Пример поможет понять это лучше.</p><p>Крот не может съесть всех червяков (Сурок принёс очень много), и, как все знают, Крот слепой. Поэтому Сурок называет ему номера самых сочных червяков. Сурок отдаст Кроту червяка, только если Крот правильно скажет, в какой горке лежит этот червяк.</p><p>Бедный Крот просит вашей помощи. Для всех сочных червяков, которых назвал Сурок, скажите Кроту правильные ответы.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>n</code> (<code>1 ≤ n ≤ 10<sup>5</sup></code>): количество горок.</p><p>Во второй строке записаны <code>n</code> целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> (<code>1 ≤ a<sub>i</sub> ≤ 10<sup>3</sup></code>, <code>a<sub>1</sub> + a<sub>2</sub> + ... + a<sub>n</sub> ≤ 10<sup>6</sup></code>), где <code>a<sub>i</sub></code> - количество червяков в <code>i</code>-й горке.</p><p>В третьей строке записано одно целое число <code>m</code> (<code>1 ≤ m ≤ 10<sup>5</sup></code>): количество сочных червяков, которых назвал Сурок.</p><p>В четвёртой строке записаны <code>m</code> целых чисел <code>q<sub>1</sub>, q<sub>2</sub>, ..., q<sub>m</sub></code> (<code>1 ≤ q<sub>i</sub> ≤ a<sub>1</sub> + a<sub>2</sub> + ... + a<sub>n</sub></code>): номера сочных червяков.</p><h3>Выходные данные</h3><p>Выведите <code>m</code> строк. В <code>i</code>-й строке должно быть одно целое число: номер горки, в которой лежит червяк с номером <code>q<sub>i</sub></code>.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>5
2 7 3 4 9
3
1 25 11</pre><p><strong>Выходные данные:</strong></p><pre>1
5
3</pre><h3>Примечание</h3><p>Для входных данных примера:</p><ul><li>червяки с номерами из <code>[1, 2]</code> лежат в первой горке;</li><li>червяки с номерами из <code>[3, 9]</code> лежат во второй горке;</li><li>червяки с номерами из <code>[10, 12]</code> лежат в третьей горке;</li><li>червяки с номерами из <code>[13, 16]</code> лежат в четвёртой горке;</li><li>червяки с номерами из <code>[17, 25]</code> лежат в пятой горке.</li></ul><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 10<sup>5</sup></code></li><li><code>1 ≤ a<sub>i</sub> ≤ 10<sup>3</sup></code></li><li><code>a<sub>1</sub> + a<sub>2</sub> + ... + a<sub>n</sub> ≤ 10<sup>6</sup></code></li><li><code>1 ≤ m ≤ 10<sup>5</sup></code></li><li><code>1 ≤ q<sub>i</sub> ≤ a<sub>1</sub> + a<sub>2</sub> + ... + a<sub>n</sub></code></li><li>Ограничение по времени: 1 секунда на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "5\n2 7 3 4 9\n3\n1 25 11\n", Expected: new("1\n5\n3\n")},
						{Input: "1\n1\n1\n1\n", Expected: new("1\n")},
						{Input: "3\n1 1 1\n3\n3 2 1\n", Expected: new("3\n2\n1\n")},
						{Input: "4\n3 1 4 2\n5\n3 4 5 8 9\n", Expected: new("1\n2\n3\n3\n4\n")},
						{Input: "2\n1000 1000\n3\n1000 1001 2000\n", Expected: new("1\n2\n2\n")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:       "bs2-hi-inclusive",
					Type:     "code",
					Prompt:   "В шаблоне Lower Bound задали правую границу hi = len(a) - 1 вместо len(a). На каком входе функция вернёт неверный ответ для a = [2, 5, 8, 12]?",
					Language: "python",
					Code: `def lower_bound(a, x):
    lo, hi = 0, len(a) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] >= x:
            hi = mid
        else:
            lo = mid + 1
    return lo`,
					Options: []string{"x = 1", "x = 8", "x = 12", "x = 20"},
					Answer:  3,
					Explain: "1. Для a = [2, 5, 8, 12] и x = 20 ни одно число в Array не ≥ 20, поэтому правильный ответ Lower Bound(20) равен len(a) = 4. 2. Но при hi = 3 кандидат 4 вообще не входит в отрезок [0, 3]. 3. Цикл проверяет mid = 1 (5 < 20, lo = 2), mid = 2 (8 < 20, lo = 3), останавливается при lo = hi = 3 и возвращает 3 вместо 4. 4. Поиск с hi = len(a) держит полуоткрытую границу, чтобы ответ len(a) тоже был среди кандидатов.",
					OptionExplains: []string{
						"При x = 1 условие a[mid] >= 1 верно везде: mid = 1 сдвигает hi = 1, затем mid = 0 сдвигает hi = 0. Ответ 0 верный.",
						"При x = 8 границы сдвигаются так: mid = 1 (5 < 8, lo = 2), mid = 2 (8 >= 8, hi = 2). Ответ 2 верный.",
						"При x = 12: mid = 1 (lo = 2), mid = 2 (8 < 12, lo = 3). При lo = hi = 3 функция возвращает 3, и a[3] = 12.",
						"",
					},
				},
				{
					ID:       "bs2-mid-ceil",
					Type:     "code",
					Prompt:   "В функции Lower Bound заменили mid = (lo + hi) // 2 на mid = (lo + hi + 1) // 2. Что произойдёт при вызове lower_bound([2, 6, 9], 1)?",
					Language: "python",
					Code: `def lower_bound(a, x):
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if a[mid] >= x:
            hi = mid
        else:
            lo = mid + 1
    return lo`,
					Options: []string{
						"Функция верно вернёт 0 за две проверки",
						"Цикл не закончится: при lo = 0 и hi = 1 середина mid равна 1, и hi снова станет 1",
						"Возникнет IndexError, потому что на первом шаге mid равен len(a)",
						"Функция вернёт 1, потеряв элемент a[0]",
					},
					Answer:  1,
					Explain: "1. При a = [2, 6, 9] и x = 1 начинаем с lo = 0, hi = 3. Шаг 1: mid = (0 + 3 + 1) // 2 = 2, a[2] = 9 ≥ 1, поэтому hi = 2. 2. Шаг 2: mid = (0 + 2 + 1) // 2 = 1, a[1] = 6 ≥ 1, поэтому hi = 1. 3. Шаг 3: lo = 0, hi = 1, mid = (0 + 1 + 1) // 2 = 1. Снова a[1] = 6 ≥ 1, и ветка hi = mid ставит hi = 1. 4. Отрезок [0, 1] больше не сжимается, цикл бесконечный. С веткой hi = mid нужна середина (lo + hi) // 2, чтобы всегда было mid < hi.",
					OptionExplains: []string{
						"Выражение (lo + hi + 1) // 2 округляет середину вверх, поэтому при lo = 0, hi = 1 получается mid = 1 = hi. Ветка hi = mid не уменьшает hi, и до 0 цикл не дойдёт.",
						"",
						"На первом шаге при lo = 0, hi = 3 имеем mid = (0 + 3 + 1) // 2 = 2 < 3: выхода за границы Array на x = 1 нет (IndexError случился бы при x больше предпоследнего элемента в списке чётной длины).",
						"Цикл while lo < hi не выйдет при lo = 0, hi = 1, а останется на этом отрезке бесконечно.",
					},
				},
				{
					ID:       "bs2-hi-minus-1",
					Type:     "code",
					Prompt:   "В шаблоне Lower Bound вместо hi = mid ошибочно написали hi = mid - 1. Что вернёт функция при вызове lower_bound([1, 5, 8], 5)?",
					Language: "python",
					Code: `def lower_bound(a, x):
    lo, hi = 0, len(a)
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] >= x:
            hi = mid - 1
        else:
            lo = mid + 1
    return lo`,
					Options: []string{"0", "1", "2", "Цикл не закончится"},
					Answer:  0,
					Explain: "1. Для a = [1, 5, 8] и x = 5 начинаем с lo = 0, hi = 3. 2. На первом шаге mid = (0 + 3) // 2 = 1. Проверяем a[1] = 5 ≥ 5: условие верно, но код ставит hi = mid - 1 = 0, выбрасывая индекс 1, где стоит сам ответ 5. 3. Теперь lo = 0 и hi = 0: условие lo < hi ложно, цикл завершается и возвращает lo = 0 вместо 1. 4. При a[mid] ≥ x индекс mid всё ещё может быть первым подходящим, поэтому нужно hi = mid.",
					OptionExplains: []string{
						"",
						"1 это правильный Lower Bound(5), но на первом же шаге mid = 1 ошибочное присваивание hi = mid - 1 ставит hi = 0 и выбрасывает индекс 1 из отрезка.",
						"Индекс 2 соответствовал бы сдвигу lo = mid + 1, но здесь a[1] = 5 ≥ 5, поэтому уменьшается граница hi, а lo остаётся 0.",
						"Отрезок сразу сжимается от [0, 3] к [0, 0], так как оба присваивания строго уменьшают длину hi − lo.",
					},
				},
				{
					ID:     "bs2-range-count",
					Type:   "choice",
					Prompt: "Дан упорядоченный по неубыванию Array a (в нём могут быть одинаковые числа). Как с помощью модуля bisect посчитать количество чисел v в a, которые удовлетворяют x ≤ v ≤ y (при x ≤ y)?",
					Options: []string{
						"bisect_right(a, y) - bisect_left(a, x)",
						"bisect_left(a, y) - bisect_left(a, x)",
						"bisect_right(a, y) - bisect_right(a, x)",
						"bisect_right(a, y) - bisect_left(a, x) + 1",
					},
					Answer:  0,
					Explain: "1. bisect_right(a, y) равно первому индексу с числом > y, то есть количеству элементов a, которые ≤ y. 2. bisect_left(a, x) равно первому индексу с числом ≥ x, то есть количеству элементов a, которые < x. 3. Поскольку x ≤ y, все элементы < x входят в элементы ≤ y. Вычитая их, оставляем ровно те числа, для которых x ≤ v ≤ y: bisect_right(a, y) − bisect_left(a, x).",
					OptionExplains: []string{
						"",
						"bisect_left(a, y) считает только числа строго меньше y, поэтому все числа в a, равные y, не войдут в ответ.",
						"bisect_right(a, x) считает числа ≤ x, поэтому все числа в a, равные x, будут вычтены и потеряются.",
						"Индекс bisect_right(a, y) уже стоит после последнего числа ≤ y (правый конец не входит), поэтому прибавлять 1 не нужно: разность уже даёт точное количество.",
					},
				},
				{
					ID:     "bs2-side",
					Type:   "choice",
					Prompt: "Codeforces 706B. Цены в магазинах уже упорядочены: x = [3, 6, 8, 10, 11], у Василия m = 10 монет. Какой вызов даёт количество магазинов, где ему хватит денег на покупку (цена ≤ m)?",
					Options: []string{
						"bisect_left(x, m)",
						"bisect_right(x, m)",
						"bisect_right(x, m) - 1",
						"len(x) - bisect_left(x, m)",
					},
					Answer:  1,
					Explain: "1. Подойдёт каждый магазин с ценой ≤ 10: это числа 3, 6, 8 и 10 (всего 4 магазина). 2. bisect_right(x, 10) находит первый индекс, где цена строго больше 10: это индекс 4 (число 11). 3. Все элементы с индексами 0, 1, 2, 3 не больше 10, их ровно 4 − 0 = 4, то есть сам результат bisect_right(x, m).",
					OptionExplains: []string{
						"bisect_left(x, 10) находит индекс первого числа ≥ 10 (это индекс 3) и считает только цены строго меньше 10: магазин с ценой ровно 10 потеряется.",
						"",
						"bisect_right(x, 10) − 1 = 3 это индекс последнего подходящего магазина (с 0), а не количество магазинов (их 4).",
						"len(x) − bisect_left(x, 10) = 5 − 3 = 2 считает дорогие магазины с ценой ≥ 10 (10 и 11), а не те, на которые хватает 10 монет.",
					},
				},
				{
					ID:     "bs2-dups-cost",
					Type:   "choice",
					Prompt: "Для поиска первой и последней позиции target в упорядоченном Array (LeetCode 34) ученик находит одно вхождение target обычным Binary Search, а затем циклами while шагает от него влево и вправо, пока числа равны target. Почему это решение не укладывается в O(log n)?",
					Options: []string{
						"Если весь Array состоит из одинаковых чисел target, циклы while пройдут все n элементов за O(n)",
						"Обычный Binary Search не может найти ни одно вхождение, если в Array есть повторы",
						"Шаги влево и вправо требуют Sorting за O(n log n) перед возвратом ответа",
						"Дополнительная память такого решения вырастает с O(1) до O(n)",
					},
					Answer:  0,
					Explain: "1. Обычный Binary Search за O(log n) находит некоторый индекс i с nums[i] == target, но рядом могут стоять другие копии target. 2. Если весь Array длины n равен [7, 7, ..., 7] и target = 7, то шаг влево пройдёт n / 2 элементов до 0, а шаг вправо ещё n / 2 элементов до n − 1. 3. Суммарное время станет O(n) вместо O(log n). 4. Два отдельных вызова bisect_left и bisect_right находят обе границы ровно за O(log n) даже при всех одинаковых числах.",
					OptionExplains: []string{
						"",
						"Обычный Binary Search с условием nums[mid] == target работает и при повторах: он остановится на каком-то одном вхождении, просто неизвестно, на первом ли.",
						"Входной Array уже упорядочен по условию, а циклы while только двигают индексы и ничего не упорядочивают.",
						"Сдвиги двух индексных переменных влево и вправо используют лишь O(1) дополнительной памяти, портится именно время работы.",
					},
				},
				{
					ID:      "bs2-potions",
					Type:    "short",
					Prompt:  "LeetCode 2300. Силы зелий уже упорядочены: potions = [2, 3, 4, 5, 6, 8, 9], порог success = 13, сила заклинания spell = 3. Сколько зелий образуют успешную пару с этим заклинанием (произведение ≥ success)?",
					Answer:  "4",
					Explain: "1. Нужна сила зелья p с условием 3 · p ≥ 13, то есть p ≥ 13 / 3 = 4,33... 2. Поскольку p целое, округлим вверх: need = (13 + 3 − 1) // 3 = 15 // 3 = 5. 3. В упорядоченном списке potions = [2, 3, 4, 5, 6, 8, 9] индекс первого числа ≥ 5 равен bisect_left(potions, 5) = 3 (числа 2, 3, 4 меньше 5). 4. Подходят все зелья с индекса 3 до конца: 7 − 3 = 4 зелья (5, 6, 8 и 9).",
					CommonMistakes: map[string]string{
						"5": "5 получится, если поделить 13 // 3 = 4 без округления вверх (3 · 4 = 12 < 13) или если вернуть саму границу need = 5 вместо числа подходящих зелий.",
						"3": "3 это bisect_left(potions, 5) (число слабых зелий < 5) или итог с bisect_right(potions, 5), который теряет зелье силы 5 (3 · 5 = 15 ≥ 13).",
						"7": "7 это общее число зелий в списке potions, а не число успешных пар.",
					},
					WrongHint: "Сначала найдите наименьшую подходящую силу зелья с округлением вверх ⌈13 / 3⌉ = (13 + 3 − 1) // 3, затем посчитайте, сколько элементов potions не меньше этого порога.",
				},
				{
					ID:      "bs2-worms",
					Type:    "short",
					Prompt:  "Codeforces 474B. Размеры горок червяков (с 1-й по 4-ю): a = [3, 1, 4, 2]. В какой по счёту горке лежит червяк с номером 8?",
					Answer:  "3",
					Explain: "1. Построим Prefix Sum размеров горок: p = [3, 4, 8, 10]. 2. Горка 1 хранит номера 1..3, горка 2 хранит 4..4, горка 3 хранит 5..8, горка 4 хранит 9..10. 3. Первый индекс i с p[i] ≥ 8 (то есть bisect_left(p, 8)) равен 2, потому что p[2] = 8. 4. Номера горок идут с 1, поэтому ответ 2 + 1 = 3.",
					CommonMistakes: map[string]string{
						"4": "4 получается, если использовать bisect_right(p, 8) = 3 и прибавить 1: червяк 8, последний в горке 3, ошибочно уйдёт в следующую горку.",
						"2": "2 это 0-индекс горки в списке Prefix Sum (bisect_left(p, 8)), а номера горок в задаче идут с 1.",
						"8": "8 это номер самого червяка, а не номер горки, в которой он лежит.",
					},
					WrongHint: "Посчитайте Prefix Sum p = [3, 4, 8, 10], найдите первый индекс i с p[i] ≥ 8 (bisect_left) и не забудьте перевести индекс в номер горки i + 1.",
				},
			},
			Links: []sets.Link{
				{Title: "Левый и правый Binary Search", URL: "https://acm.khpnets.info/wiki/%D0%91%D0%B8%D0%BD%D0%B0%D1%80%D0%BD%D1%8B%D0%B9_%D0%BF%D0%BE%D0%B8%D1%81%D0%BA", Source: "Олимпиадное программирование в УлГТУ"},
				{Title: "Первое и последнее вхождение числа", URL: "https://habr.com/ru/articles/1017108/", Source: "Хабр"},
				{Title: "Левая и правая граница: разбор задач", URL: "https://habr.com/ru/articles/443244/", Source: "Хабр"},
				{Title: "bisect: позиция в упорядоченном list", URL: "https://docs.python.org/3/library/bisect.html", Source: "Python docs (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "bs2-lower",
					Title: "Lower Bound(3) в [1, 3, 3, 3, 5, 8]",
					Frames: []sets.FigureFrame{
						{Caption: "lo = 0, hi = 6: hi стоит после последней клетки. mid = 3: a[3] = 3 ≥ 3, поэтому индексы 3, 4, 5 дают «да». Ответ не правее 3: hi = 3.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 3, 3, 5, 8}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 3}}, Window: &[2]int{0, 5}},
							{Label: "a[i] ≥ 3", Cells: []any{"?", "?", "?", "да", "да", "да"}},
						}},
						{Caption: "mid = 1: a[1] = 3 ≥ 3, hi = 1.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 3, 3, 5, 8}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 1}, {Name: "hi", Cell: 3}}, Window: &[2]int{0, 3}},
							{Label: "a[i] ≥ 3", Cells: []any{"?", "да", "да", "да", "да", "да"}},
						}},
						{Caption: "mid = 0: a[0] = 1 < 3, lo = 1.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 3, 3, 5, 8}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 0}, {Name: "hi", Cell: 1}}, Window: &[2]int{0, 1}},
							{Label: "a[i] ≥ 3", Cells: []any{"нет", "да", "да", "да", "да", "да"}},
						}},
						{Caption: "lo = hi = 1: Lower Bound(3) = 1 после 3 проверок. Upper Bound(3) = 4, поэтому троек 4 − 1 = 3.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 3, 3, 5, 8}, Pointers: &sets.Pointers{{Name: "ответ", Cell: 1}}},
							{Label: "a[i] ≥ 3", Cells: []any{"нет", "да", "да", "да", "да", "да"}},
						}},
					},
				},
				{
					ID:    "bs2-queries",
					Title: "Interesting drink: bisect_right по ценам",
					Frames: []sets.FigureFrame{
						{Caption: "m = 1: ни одна цена не ≤ 1. bisect_right = 0, ответ 0.", Rows: []sets.FigureRow{
							{Label: "x", Cells: []any{3, 6, 8, 10, 11}, Pointers: &sets.Pointers{{Name: "bisect_right", Cell: 0}}},
							{Label: "x ≤ 1", Cells: []any{"нет", "нет", "нет", "нет", "нет"}},
						}},
						{Caption: "m = 10: подходят 3, 6, 8 и 10. bisect_right = 4. bisect_left дал бы 3 и потерял магазин с ценой 10.", Rows: []sets.FigureRow{
							{Label: "x", Cells: []any{3, 6, 8, 10, 11}, Marked: []int{0, 1, 2, 3}, Pointers: &sets.Pointers{{Name: "bisect_right", Cell: 4}}},
							{Label: "x ≤ 10", Cells: []any{"да", "да", "да", "да", "нет"}},
						}},
						{Caption: "m = 3: подходит одна цена, bisect_right = 1.", Rows: []sets.FigureRow{
							{Label: "x", Cells: []any{3, 6, 8, 10, 11}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "bisect_right", Cell: 1}}},
							{Label: "x ≤ 3", Cells: []any{"да", "нет", "нет", "нет", "нет"}},
						}},
						{Caption: "m = 11: подходят все 5 цен. bisect_right = 5, это позиция после конца ряда. Ответы 0, 4, 1, 5, как в примере.", Rows: []sets.FigureRow{
							{Label: "x", Cells: []any{3, 6, 8, 10, 11}, Marked: []int{0, 1, 2, 3, 4}},
							{Label: "x ≤ 11", Cells: []any{"да", "да", "да", "да", "да"}},
						}},
					},
				},
				{
					ID:    "bs2-worms",
					Title: "Worms: Prefix Sum и bisect_left",
					Frames: []sets.FigureFrame{
						{Caption: "p[i] - номер последнего червяка в горках 1..i + 1. Prefix Sum строго растёт, потому что каждое a[i] ≥ 1.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 4, 9}},
							{Label: "p", Cells: []any{2, 9, 12, 16, 25}},
						}},
						{Caption: "q = 11: первое p[i] ≥ 11 - это p[2] = 12. Червяк 11 в горке 3.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 4, 9}, Marked: []int{2}},
							{Label: "p", Cells: []any{2, 9, 12, 16, 25}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "горка 3", Cell: 2}}},
						}},
						{Caption: "q = 9: p[1] = 9 ≥ 9, червяк 9 последний в горке 2. bisect_right дал бы горку 3.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 4, 9}, Marked: []int{1}},
							{Label: "p", Cells: []any{2, 9, 12, 16, 25}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "горка 2", Cell: 1}}},
						}},
						{Caption: "q = 25: p[4] = 25, горка 5. Ответы 1, 5, 3 из примера получаются так же.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 4, 9}, Marked: []int{4}},
							{Label: "p", Cells: []any{2, 9, 12, 16, 25}, Marked: []int{4}, Pointers: &sets.Pointers{{Name: "горка 5", Cell: 4}}},
						}},
					},
				},
			},
		},
		{
			Title:         "Binary Search по ответу",
			Summary:       "Иногда ответ - число, и проверить «подходит ли x» легче, чем найти x сразу. Если проверка монотонная, Binary Search находит наименьший или наибольший подходящий x. Вы выбираете границы ответа, пишете проверку за O(n) и считаете общее время O(n log C), где C - число кандидатов.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "two-pointers", Chapter: 1}, {Set: "binary-search", Chapter: 1}},
			Lesson:        lesson3,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/arranging-coins/",
					Number:     new(int64(441)),
					Title:      "Arranging Coins",
					Difficulty: "easy",
					Topics:     []string{"Math", "Binary Search"},
					Note:       "Binary Search по ответу: наибольшее k с k(k + 1) / 2 ≤ n на отрезке [1, n]. mid = (lo + hi + 1) // 2, потому что ищем наибольшее подходящее k. Время: O(log n), не больше 31 проверки при n ≤ 2³¹ − 1. Память: O(1) дополнительно, ответ O(1). Linear Scan k = 1, 2, ... делает до 65 536 шагов: k(k + 1) / 2 ≤ n ≤ 2³¹ − 1 даёт k² < 2³², то есть k < 65 536, O(√n). Для n = 8: 3 · 4 / 2 = 6 ≤ 8 < 10 = 4 · 5 / 2, ответ 3.",
					Statement: `<p>У вас есть <code>n</code> монет, и вы хотите построить из них лестницу. Лестница состоит из <code>k</code> рядов, в <code>i</code>-м ряду ровно <code>i</code> монет. Последний ряд лестницы <strong>может быть</strong> неполным.</p><p>Дано целое число <code>n</code>. Верните <em>число <strong>полных рядов</strong> лестницы, которую вы построите</em>.</p><p>Метод класса <code>Solution</code>: <code>def arrangeCoins(self, n: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 5
<strong>Выход:</strong> 2
<strong>Пояснение:</strong> Ряды 1 и 2 полные, в них 1 + 2 = 3 монеты. Третий ряд неполный: в нём 2 монеты из 3. Поэтому ответ 2.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 8
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Ряды 1, 2 и 3 полные, в них 1 + 2 + 3 = 6 монет. Четвёртый ряд неполный: в нём 2 монеты из 4. Поэтому ответ 3.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 2<sup>31</sup> - 1</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "arrangeCoins"}, Cases: []sets.TestCase{
						{Input: "[5]", Expected: new("2")},
						{Input: "[8]", Expected: new("3")},
						{Input: "[1]", Expected: new("1")},
						{Input: "[3]", Expected: new("2")},
						{Input: "[2147483647]", Expected: new("65535")},
						{Input: "[2147450879]", Expected: new("65534")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1873/E",
					Title:      "Building an Aquarium",
					Difficulty: "easy",
					Topics:     []string{"Array", "Binary Search"},
					Note:       "Codeforces, рейтинг 1100. Проверка вода(h) = сумма max(0, h − a[i]) ≤ x монотонная: при большем h воды не меньше. Ищите наибольшее h на [1, M + x], M = max(a). Время: O(n log(M + x)), не больше 31 проверки по n столбцов на набор, по всем наборам около 6,2 · 10⁶ шагов. Память: O(1) сверх входа. Linear Scan по h = 1, 2, ... даёт до 2 · 10⁹ проверок. Для a = [3, 1, 2, 4, 6, 2, 5], x = 9: вода(4) = 8, вода(5) = 13, ответ 4.",
					Statement: `<p>Вы любите рыбок, поэтому решили построить аквариум. У вас есть коралл из <code>n</code> столбцов, высота <code>i</code>-го столбца <code>a<sub>i</sub></code> единиц. Вокруг коралла вы строите бак так:</p><ul><li>Выберите целое число <code>h ≥ 1</code>: высоту бака. Постройте стенки высоты <code>h</code> по обеим сторонам бака.</li><li>Затем налейте в бак воду так, чтобы высота каждого столбца стала <code>h</code>. Если коралл выше <code>h</code>, в этот столбец воду не наливают.</li></ul><p>Например, при <code>a = [3, 1, 2, 4, 6, 2, 5]</code> и высоте <code>h = 4</code> нужно всего <code>8</code> единиц воды: в столбцы высоты 3, 1, 2 и 2 нальют 1, 3, 2 и 2 единицы, а в столбцы высоты 4, 6 и 5 воду не нальют.</p><p>Воды можно использовать не больше <code>x</code> единиц, а бак нужен как можно выше. Какую наибольшую высоту <code>h</code> можно выбрать?</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>): количество наборов входных данных.</p><p>В первой строке каждого набора записаны два целых положительных числа <code>n</code> и <code>x</code> (<code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>; <code>1 ≤ x ≤ 10<sup>9</sup></code>): количество столбцов коралла и наибольшее количество воды, которое можно использовать.</p><p>Во второй строке каждого набора записаны через пробел <code>n</code> целых чисел <code>a<sub>i</sub></code> (<code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code>): высоты столбцов коралла.</p><p>Сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите одно целое положительное число <code>h</code> (<code>h ≥ 1</code>): наибольшую высоту бака, при которой для заполнения бака нужно не больше <code>x</code> единиц воды.</p><p>Можно доказать, что при этих ограничениях такое <code>h</code> всегда существует.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>5
7 9
3 1 2 4 6 2 5
3 10
1 1 1
4 1
1 4 3 4
6 1984
2 6 5 9 1 8
1 1000000000
1</pre><p><strong>Выходные данные:</strong></p><pre>4
4
2
335
1000000001</pre><h3>Примечание</h3><p>Первый набор описан в условии. При <code>h = 4</code> нужно <code>8</code> единиц воды, а если поднять <code>h</code> до <code>5</code>, нужно <code>13</code> единиц, это больше <code>x = 9</code>. Поэтому <code>h = 4</code> оптимально.</p><p>Во втором наборе можно выбрать <code>h = 4</code> и добавить по <code>3</code> единицы в каждый столбец, всего <code>9</code> единиц воды. Можно показать, что это оптимально.</p><p>В третьем наборе можно выбрать <code>h = 2</code> и использовать всю воду, поэтому это оптимально.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>1 ≤ n ≤ 2 · 10<sup>5</sup></code></li><li><code>1 ≤ x ≤ 10<sup>9</sup></code></li><li><code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "5\n7 9\n3 1 2 4 6 2 5\n3 10\n1 1 1\n4 1\n1 4 3 4\n6 1984\n2 6 5 9 1 8\n1 1000000000\n1\n", Expected: new("4\n4\n2\n335\n1000000001\n")},
						{Input: "1\n1 1\n5\n", Expected: new("6\n")},
						{Input: "1\n3 1\n2 2 2\n", Expected: new("2\n")},
						{Input: "1\n2 1000000000\n1000000000 1000000000\n", Expected: new("1500000000\n")},
						{Input: "2\n4 6\n5 1 1 5\n3 3\n1 2 3\n", Expected: new("4\n3\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/koko-eating-bananas/",
					Number:     new(int64(875)),
					Title:      "Koko Eating Bananas",
					Difficulty: "medium",
					Topics:     []string{"Array", "Binary Search"},
					Note:       "Наименьшая скорость k, при которой часы(k) = сумма ⌈p / k⌉ ≤ h. ⌈p / k⌉ в Python: (p + k - 1) // k. Проверка монотонная: при большей скорости часов не больше. Ищите k на [1, M], M = max(piles), n = len(piles). Время: O(n log M), не больше 30 проверок по n делений. Память: O(1) дополнительно. Linear Scan по k = 1, 2, ... даёт O(nM), до 10¹³ делений. Для [3, 6, 7, 11], h = 8: часы(3) = 10, часы(4) = 8, ответ 4.",
					Statement: `<p>Koko любит бананы. Перед ней <code>n</code> горок бананов, в <code>i</code>-й горке <code>piles[i]</code> бананов. Охранники ушли и вернутся через <code>h</code> часов.</p><p>Koko может выбрать скорость <code>k</code>: сколько бананов в час она ест. Каждый час она выбирает одну горку и съедает из неё <code>k</code> бананов. Если в горке меньше <code>k</code> бананов, она съедает их все и в этот час больше не ест.</p><p>Koko любит есть медленно, но хочет съесть все бананы до возвращения охранников.</p><p>Верните <strong>наименьшее</strong> целое <code>k</code>, при котором она съест все бананы <strong>не больше чем за</strong> <code>h</code> часов.</p><p>Метод класса <code>Solution</code>: <code>def minEatingSpeed(self, piles: list[int], h: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> piles = [3,6,7,11], h = 8
<strong>Выход:</strong> 4
<strong>Пояснение:</strong> При скорости 4 банана в час Koko ест горки за 1, 2, 2 и 3 часа, всего 8 часов.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> piles = [30,11,23,4,20], h = 5
<strong>Выход:</strong> 30
<strong>Пояснение:</strong> Каждую горку нужно съесть ровно за 1 час, поэтому наименьшая скорость 30 бананов в час.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> piles = [30,11,23,4,20], h = 6
<strong>Выход:</strong> 23
<strong>Пояснение:</strong> При скорости 23 банана в час Koko ест первую горку за 2 часа, а каждую другую за 1 час, всего 6 часов.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ piles.length ≤ 10<sup>4</sup></code></li><li><code>piles.length ≤ h ≤ 10<sup>9</sup></code></li><li><code>1 ≤ piles[i] ≤ 10<sup>9</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "minEatingSpeed"}, Cases: []sets.TestCase{
						{Input: "[[3,6,7,11],8]", Expected: new("4")},
						{Input: "[[30,11,23,4,20],5]", Expected: new("30")},
						{Input: "[[30,11,23,4,20],6]", Expected: new("23")},
						{Input: "[[1],1]", Expected: new("1")},
						{Input: "[[1000000000],2]", Expected: new("500000000")},
						{Input: "[[2,2,2],1000000000]", Expected: new("1")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/",
					Number:     new(int64(1011)),
					Title:      "Capacity To Ship Packages Within D Days",
					Difficulty: "medium",
					Topics:     []string{"Array", "Binary Search", "Greedy"},
					Note:       "Наименьшая ёмкость c, при которой Greedy-погрузка по порядку укладывается в days дней. Greedy-погрузка даёт наименьшее число дней для c, поэтому проверка верна. Ищите c на [max(weights), sum(weights)]. n = len(weights), S = sum(weights). Время: O(n log S), не больше 25 проверок по n весов при S ≤ 2,5 · 10⁷. Память: O(1) дополнительно. Linear Scan по c от max(weights) даёт O(nS). Для [3, 2, 2, 4, 1, 4], days = 3: ёмкость 5 даёт 4 дня, 6 даёт 3 дня, ответ 6.",
					Statement: `<p>На ленте конвейера лежат грузы. Их нужно перевезти из одного порта в другой не больше чем за <code>days</code> дней.</p><p>Вес <code>i</code>-го груза на ленте равен <code>weights[i]</code>. Каждый день на корабль грузят грузы с ленты в порядке <code>weights</code>. Нельзя грузить больше, чем позволяет грузоподъёмность корабля.</p><p>Верните наименьшую грузоподъёмность корабля, при которой все грузы с ленты будут перевезены не больше чем за <code>days</code> дней.</p><p>Метод класса <code>Solution</code>: <code>def shipWithinDays(self, weights: list[int], days: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> weights = [1,2,3,4,5,6,7,8,9,10], days = 5
<strong>Выход:</strong> 15
<strong>Пояснение:</strong> Грузоподъёмность 15 - наименьшая, при которой все грузы можно перевезти за 5 дней так:
1-й день: 1, 2, 3, 4, 5
2-й день: 6, 7
3-й день: 8
4-й день: 9
5-й день: 10

Грузы нужно везти в заданном порядке. Поэтому корабль грузоподъёмности 14 и деление на части (2, 3, 4, 5), (1, 6, 7), (8), (9), (10) не подходят.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> weights = [3,2,2,4,1,4], days = 3
<strong>Выход:</strong> 6
<strong>Пояснение:</strong> Грузоподъёмность 6 - наименьшая, при которой все грузы можно перевезти за 3 дня так:
1-й день: 3, 2
2-й день: 2, 4
3-й день: 1, 4</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> weights = [1,2,3,1,1], days = 4
<strong>Выход:</strong> 3
<strong>Пояснение:</strong>
1-й день: 1
2-й день: 2
3-й день: 3
4-й день: 1, 1</pre><h3>Ограничения</h3><ul><li><code>1 ≤ days ≤ weights.length ≤ 5 · 10<sup>4</sup></code></li><li><code>1 ≤ weights[i] ≤ 500</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "shipWithinDays"}, Cases: []sets.TestCase{
						{Input: "[[1,2,3,4,5,6,7,8,9,10],5]", Expected: new("15")},
						{Input: "[[3,2,2,4,1,4],3]", Expected: new("6")},
						{Input: "[[1,2,3,1,1],4]", Expected: new("3")},
						{Input: "[[7],1]", Expected: new("7")},
						{Input: "[[1,2,3,4],4]", Expected: new("4")},
						{Input: "[[5,5,5,5],1]", Expected: new("20")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1201/C",
					Title:      "Maximum Median",
					Difficulty: "medium",
					Topics:     []string{"Array", "Binary Search", "Greedy", "Math", "Sorting"},
					Note:       "Codeforces, рейтинг 1400. Задача сложнее других задач главы. Упорядочите a. Медиана m достижима, если сумма max(0, m − a[i]) по i от n // 2 до n − 1 не больше k. Ищите наибольшее m на [a[n // 2], a[n // 2] + k]. Время: O(n log n + n log k), не больше 30 проверок по (n + 1) / 2 чисел. Память: O(n) для упорядоченной копии, ответ O(1). Подъём медианы на 1 за шаг даёт до k = 10⁹ шагов. Для [1, 2, 1, 1, 1], k = 5: для 3 нужно 5 операций, для 4 нужно 8, ответ 3.",
					Statement: `<p>Дан Array <code>a</code> из <code>n</code> целых чисел, <code>n</code> нечётное. С ним можно делать такую операцию:</p><ul><li>Выбрать один элемент Array (например, <code>a<sub>i</sub></code>) и увеличить его на <code>1</code>, то есть заменить его на <code>a<sub>i</sub> + 1</code>.</li></ul><p>Нужно сделать медиану Array как можно больше, если можно сделать не больше <code>k</code> операций.</p><p>Медиана Array нечётной длины - это средний элемент после упорядочивания Array по неубыванию. Например, медиана Array <code>[1, 5, 2, 3, 5]</code> равна <code>3</code>.</p><h3>Входные данные</h3><p>В первой строке записаны два целых числа <code>n</code> и <code>k</code> (<code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>, <code>n</code> нечётное, <code>1 ≤ k ≤ 10<sup>9</sup></code>): количество элементов Array и наибольшее количество операций.</p><p>Во второй строке записаны <code>n</code> целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> (<code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code>).</p><h3>Выходные данные</h3><p>Выведите одно целое число: наибольшую медиану, которую можно получить после операций.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3 2
1 3 5</pre><p><strong>Выходные данные:</strong></p><pre>5</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>5 5
1 2 1 1 1</pre><p><strong>Выходные данные:</strong></p><pre>3</pre><h3>Пример 3</h3><p><strong>Входные данные:</strong></p><pre>7 7
4 1 2 4 3 4 4</pre><p><strong>Выходные данные:</strong></p><pre>5</pre><h3>Примечание</h3><p>В первом примере можно дважды увеличить второй элемент. Тогда Array станет <code>[1, 5, 5]</code>, и его медиана равна <code>5</code>.</p><p>Во втором примере лучше всего увеличить второе число, а затем третье и пятое. Так ответ равен <code>3</code>.</p><p>В третьем примере можно сделать четыре операции: увеличить первый, четвёртый, шестой и седьмой элементы. Тогда Array станет <code>[5, 1, 2, 5, 3, 5, 5]</code>, и медиана будет <code>5</code>.</p><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>, <code>n</code> нечётное</li><li><code>1 ≤ k ≤ 10<sup>9</sup></code></li><li><code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "3 2\n1 3 5\n", Expected: new("5\n")},
						{Input: "5 5\n1 2 1 1 1\n", Expected: new("3\n")},
						{Input: "7 7\n4 1 2 4 3 4 4\n", Expected: new("5\n")},
						{Input: "1 1000000000\n1000000000\n", Expected: new("2000000000\n")},
						{Input: "3 1\n5 5 5\n", Expected: new("5\n")},
						{Input: "5 3\n1 1 9 9 9\n", Expected: new("10\n")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:     "bs3-mono",
					Type:   "choice",
					Prompt: "Перед запуском Binary Search по ответу важно проверить монотонность условия ok(x). В какой задаче проверка НЕ идёт в порядке «нет, ..., да» или «да, ..., нет», поэтому Binary Search по x сломается?",
					Options: []string{
						"Koko (LeetCode 875): ok(k) проверяет равенство hours(k) == h ровно за h часов",
						"Koko (LeetCode 875): ok(k) проверяет условие hours(k) ≤ h (не больше h часов)",
						"Aquarium (Codeforces 1873E): ok(h) проверяет условие water(h) ≤ x (не больше x единиц воды)",
						"Корабль (LeetCode 1011): ok(c) проверяет условие days_needed(c) ≤ days (успеем ли за days дней)",
					},
					Answer:  0,
					Explain: "1. Для Koko при piles = [3, 6, 7, 11] и h = 8 проверка hours(k) == 8 даёт «нет» при k = 3 (10 часов), «да» при k = 4 и k = 5 (8 часов), и снова «нет» при k = 6 (6 часов). 2. А при piles = [5, 9, 12, 14] и h = 13 ни одно k не даёт ровно 13 (hours(3) = 14, hours(4) = 12): везде «нет». 3. Проверка равенства не монотонная, поэтому Binary Search не знает, в какую сторону двигать границы. 4. С условием hours(k) ≤ h рост скорости k только уменьшает или сохраняет часы, давая чистый переход «нет, ..., да».",
					OptionExplains: []string{
						"",
						"Если скорость k подходит (hours(k) ≤ h), то любая большая скорость k + 1 тратит не больше часов и тоже подходит: условие строго идёт «нет, ..., да».",
						"Чем выше стенки h, тем больше воды water(h) требуется, поэтому из water(h + 1) ≤ x всегда следует water(h) ≤ x: условие идёт «да, ..., нет».",
						"С ростом ёмкости c корабль тратит не больше дней, поэтому из «c подходит» всегда следует «c + 1 подходит»: условие идёт «нет, ..., да».",
					},
				},
				{
					ID:      "bs3-hours",
					Type:    "short",
					Prompt:  "LeetCode 875. У Koko есть горки бананов piles = [4, 9, 10, 13], и она ест со скоростью k = 4 банана в час (по одной горке за час). Сколько всего часов понадобится на все горки?",
					Answer:  "11",
					Explain: "1. Горка 4: за час съедаются все 4 банана, ⌈4 / 4⌉ = 1 час. 2. Горка 9: 4 + 4 + 1, требуется ⌈9 / 4⌉ = 3 часа. 3. Горка 10: 4 + 4 + 2, требуется ⌈10 / 4⌉ = 3 часа. 4. Горка 13: 4 + 4 + 4 + 1, требуется ⌈13 / 4⌉ = 4 часа. 5. Сложим часы: 1 + 3 + 3 + 4 = 11.",
					CommonMistakes: map[string]string{
						"8":  "8 получается при целочисленном делении p // 4 (1 + 2 + 2 + 3 = 8), которое теряет неполный последний час на горках 9, 10 и 13.",
						"9":  "9 получится, если разделить общую сумму (4 + 9 + 10 + 13) / 4 = 36 / 4 = 9. Но Koko не может перенести остаток часа на другую горку.",
						"10": "10 получается, если потерять округление вверх хотя бы на одной из горок 9, 10 или 13.",
					},
					WrongHint: "Для каждой горки p отдельно посчитайте число часов с округлением вверх (p + 3) // 4, а не суммируйте бананы до деления.",
				},
				{
					ID:       "bs3-lo-weights",
					Type:     "code",
					Prompt:   "В решении LeetCode 1011 забыли, что ёмкость корабля не меньше самого тяжёлого груза, и поставили lo = 1 вместо lo = max(weights). Что вернёт код для weights = [1, 10] и days = 2?",
					Language: "python",
					Code: `def days_needed(weights, c):
    days, load = 1, 0
    for w in weights:
        if load + w > c:
            days += 1
            load = 0
        load += w
    return days

def ship_within_days(weights, days):
    lo, hi = 1, sum(weights)
    while lo < hi:
        mid = (lo + hi) // 2
        if days_needed(weights, mid) <= days:
            hi = mid
        else:
            lo = mid + 1
    return lo`,
					Options: []string{"1", "10", "2", "Цикл while lo < hi не закончится"},
					Answer:  0,
					Explain: "1. При c < 10 функция days_needed([1, 10], c) на грузе 1 даёт load = 1 (при c ≥ 1), а на грузе 10 условие load + 10 > c срабатывает один раз: ставит days = 2, load = 10 и возвращает 2. 2. Проверка 2 ≤ 2 истинна для любого mid от 1 до 10, хотя корабль с ёмкостью меньше 10 физически не поднимет второй груз. 3. Поэтому hi сжимается вниз: 11 -> 6 -> 3 -> 2 -> 1, и функция возвращает 1 вместо правильного ответа 10. 4. Начальная граница lo = max(weights) гарантирует, что проверка вызывается только для допустимых ёмкостей.",
					OptionExplains: []string{
						"",
						"10 это правильный ответ задачи, но при lo = 1 проверка days_needed([1, 10], c) даже для c = 1..9 возвращает 2 ≤ 2 и поэтому уменьшает hi вплоть до 1.",
						"При mid = 2 days_needed([1, 10], 2) возвращает 2 ≤ 2, поэтому код ставит hi = 2 и на следующем шаге проверяет mid = 1 (days_needed = 2 ≤ 2), сдвигая hi к 1.",
						"Шаблон поиска минимального подходящего значения с mid = (lo + hi) // 2 и hi = mid всегда сужает отрезок и завершается за O(log S) шагов.",
					},
				},
				{
					ID:       "bs3-mid-inf",
					Type:     "code",
					Prompt:   "LeetCode 441. Функция ищет наибольшее число полных рядов из n монет по условию k · (k + 1) // 2 ≤ n, но середина записана как (lo + hi) // 2. Что произойдёт при вызове arrange_coins(5)?",
					Language: "python",
					Code: `def arrange_coins(n):
    lo, hi = 1, n
    while lo < hi:
        mid = (lo + hi) // 2
        if mid * (mid + 1) // 2 <= n:
            lo = mid
        else:
            hi = mid - 1
    return lo`,
					Options: []string{
						"Функция верно вернёт 2",
						"Цикл зациклится на отрезке lo = 1, hi = 2",
						"Функция вернёт 1, потеряв второй полный ряд",
						"Функция вернёт 3, превысив число монет",
					},
					Answer:  1,
					Explain: "1. При n = 5 границы [1, 5], шаг 1: mid = (1 + 5) // 2 = 3. Проверяем 3 · 4 // 2 = 6 > 5, поэтому hi = 2. 2. Шаг 2: lo = 1, hi = 2, середина mid = (1 + 2) // 2 = 1. 3. Проверяем 1 · 2 // 2 = 1 ≤ 5: условие верно, и ветка lo = mid ставит lo = 1. 4. Отрезок [1, 2] не уменьшился, на следующем шаге снова mid = 1, и цикл работает бесконечно. Для поиска наибольшего ответа с lo = mid нужна середина (lo + hi + 1) // 2.",
					OptionExplains: []string{
						"До ответа 2 функция не дойдёт: уже на отрезке [1, 2] формула (1 + 2) // 2 даёт mid = 1, и lo = mid оставляет границы [1, 2] навсегда.",
						"",
						"Цикл while lo < hi при lo = 1, hi = 2 не заканчивается, так как lo остаётся 1 и hi остаётся 2 на каждой итерации.",
						"При mid = 3 сумма 3 · 4 // 2 = 6 > 5 сразу отбрасывается веткой hi = mid - 1 = 2, поэтому 3 вернуться не может.",
					},
				},
				{
					ID:     "bs3-hi",
					Type:   "choice",
					Prompt: "Codeforces 1873E (Building an Aquarium): высоты столбцов a = [5, 7], запас воды x = 10. В поиске наибольшей высоты h ученик поставил hi = max(a) = 7 вместо max(a) + x. Что пойдёт не так?",
					Options: []string{
						"Поиск вернёт 7, хотя при высоте 11 нужно ровно 10 единиц воды",
						"Проверка water(a, mid) начнёт работать за O(n²)",
						"Цикл while lo < hi не закончится на отрезке [6, 7]",
						"Возникнет IndexError при проверке столбцов выше max(a)",
					},
					Answer:  0,
					Explain: "1. Посчитаем воду для высоты h = 11: над столбцом 5 нужно 11 − 5 = 6 единиц, над столбцом 7 нужно 11 − 7 = 4 единицы, всего 6 + 4 = 10 ≤ 10. 2. При h = 12 нужно 7 + 5 = 12 > 10, поэтому правильный ответ 11. 3. Но при hi = max(a) = 7 поиск проверяет только высоты от 1 до 7: для всех них воды не больше 2 ≤ 10, и код вернёт 7. 4. Ответ может достигать max(a) + x, поэтому нужна граница hi = max(a) + x.",
					OptionExplains: []string{
						"",
						"Размер отрезка [lo, hi] меняет число шагов Binary Search, а не стоимость одного прохода water(a, mid), который всегда делает n шагов за O(n).",
						"Если в поиске наибольшего ответа использован правильный mid = (lo + hi + 1) // 2, то цикл гарантированно завершается при любой начальной границе hi.",
						"Проверка water(a, mid) перебирает элементы a по значениям v in a и сравнивает их с числом mid, поэтому величина mid не может вызвать IndexError.",
					},
				},
				{
					ID:      "bs3-ship",
					Type:    "short",
					Prompt:  "LeetCode 1011. Веса посылок на ленте: weights = [3, 2, 4, 2, 3], ёмкость корабля c = 5. Сколько дней займёт Greedy-погрузка по порядку (грузы нельзя переставлять)?",
					Answer:  "3",
					Explain: "1. День 1: берём 3 (груз 3 ≤ 5), затем 2 (3 + 2 = 5 ≤ 5); следующая посылка 4 не помещается (5 + 4 = 9 > 5). 2. День 2: берём 4 (груз 4 ≤ 5); следующая посылка 2 не помещается (4 + 2 = 6 > 5). 3. День 3: берём 2 (груз 2 ≤ 5), затем 3 (2 + 3 = 5 ≤ 5). Все посылки перевезены за 3 дня.",
					CommonMistakes: map[string]string{
						"5": "5 получится, если закрывать день при load + w >= 5 вместо строгого > 5: тогда 3 + 2 = 5 и 2 + 3 = 5 разделятся на отдельные дни ([3], [2], [4], [2], [3]).",
						"4": "4 получится, если предварительно сделать Sorting [2, 2, 3, 3, 4] (дни [2, 2], [3], [3], [4]) или забыть объединить [2, 3] в последний день.",
						"2": "2 получится при простом делении суммы весов 14 // 5 = 2, которое не учитывает порядок грузов и пустое место во второй день.",
					},
					WrongHint: "Моделируйте погрузку по порядку слева направо: начинайте новый день только тогда, когда добавление очередной посылки делает суммарный вес строго больше 5.",
				},
				{
					ID:      "bs3-median",
					Type:    "short",
					Prompt:  "Codeforces 1201C. Дан Array из n = 7 чисел: a = [2, 8, 1, 5, 3, 9, 4]. За одну операцию можно увеличить любое число на 1. Сколько минимум операций нужно, чтобы медиана после Sorting стала не меньше 8?",
					Answer:  "7",
					Explain: "1. После Sorting получаем a = [1, 2, 3, 4, 5, 8, 9]. Медиана стоит на индексе 7 // 2 = 3, сейчас a[3] = 4. 2. Чтобы медиана стала ≥ 8, все (7 + 1) / 2 = 4 числа от индекса 3 до 6 включительно должны быть не меньше 8. 3. Посчитаем операции для a[3..6] = [4, 5, 8, 9]: (8 − 4) + (8 − 5) + 0 + 0 = 4 + 3 = 7. 4. Числа левее медианы (1, 2, 3) увеличивать не нужно.",
					CommonMistakes: map[string]string{
						"4":  "4 операции поднимают только саму медиану a[3] = 4 до 8: получится [1, 2, 3, 8, 5, 8, 9], после Sorting [1, 2, 3, 5, 8, 8, 9], и медиана станет 5, а не 8.",
						"25": "25 получится, если поднять до 8 вообще все числа меньше 8, включая левую половину [1, 2, 3], но на медиану влияют только числа от индекса n // 2 и правее.",
						"3":  "3 это число операций только для одного числа a[4] = 5, без учёта самой медианы a[3] = 4.",
					},
					WrongHint: "Сначала упорядочьте Array и найдите позицию медианы n // 2 = 3. Поднять до 8 нужно само число на индексе 3 и все числа правее него.",
				},
				{
					ID:     "bs3-complexity",
					Type:   "choice",
					Prompt: "LeetCode 875. Дано n = 10 000 горок бананов, наибольшая горка M = 10⁹. Binary Search ищет наименьшую скорость k на отрезке [1, 10⁹], и каждая проверка hours(mid) проходит все горки. Какова оценка числа делений в худшем случае?",
					Options: []string{
						"Около 30 делений: Binary Search работает за O(log M)",
						"Около 30 · 10⁴ = 3 · 10⁵ делений: O(n log M)",
						"Около 10⁹ · 10⁴ = 10¹³ делений: O(n · M)",
						"Около 10⁴ · 14 = 1,4 · 10⁵ делений: O(n log n)",
					},
					Answer:  1,
					Explain: "1. Число мест L = hi − lo = 10⁹ − 1, и 2²⁹ = 536 870 912 ≤ 10⁹ − 1 < 2³⁰. 2. Значит, Binary Search сделает не больше ⌊log₂ L⌋ + 1 = 30 проверок условия hours(mid). 3. Но каждая проверка цикла hours(mid) один раз проходит все n = 10 000 горок и делает 10 000 делений. 4. Итого не больше 30 · 10 000 = 3 · 10⁵ делений, то есть время O(n log M), а не просто O(log M).",
					OptionExplains: []string{
						"30 это только количество вызовов проверки hours(mid), но внутри каждого вызова цикл проходит все n = 10 000 горок за O(n).",
						"",
						"10⁹ · 10⁴ делений сделал бы Linear Scan скорости k = 1, 2, ..., 10⁹, а Binary Search проверяет не больше 30 скоростей.",
						"Число проверок зависит от размера ответа M = 10⁹ (до 30 проверок), а не от длины списка n = 10 000 (14 проверок). Sorting здесь тоже не используется.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Binary Search по ответу", URL: "https://algorithmica.org/ru/binary-search", Source: "Алгоритмика"},
				{Title: "Binary Search по ответу на задаче Hamburgers", URL: "https://brestprog.by/topics/binsearch/", Source: "brestprog"},
				{Title: "Binary Search по монотонной функции", URL: "https://usaco.guide/silver/binary-search", Source: "USACO Guide (англ.)"},
				{Title: "Binary Search по произвольному условию", URL: "https://cp-algorithms.com/num_methods/binary_search.html", Source: "cp-algorithms (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "bs3-hours",
					Title: "Koko: часы для каждой скорости",
					Frames: []sets.FigureFrame{
						{Caption: "piles = [3, 6, 7, 11]. При большей скорости часов не больше. Для h = 8 первое «да» при k = 4.", Rows: []sets.FigureRow{
							{Label: "k", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}, Marked: []int{3}},
							{Label: "часы", Cells: []any{27, 15, 10, 8, 8, 6, 5, 5, 5, 5, 4}, Marked: []int{3}},
							{Label: "часы ≤ 8", Cells: []any{"нет", "нет", "нет", "да", "да", "да", "да", "да", "да", "да", "да"}, Marked: []int{3}},
						}},
						{Caption: "Для h = 6 первое «да» при k = 6. Условие снова идёт «нет», потом только «да»: проверка монотонная.", Rows: []sets.FigureRow{
							{Label: "k", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}, Marked: []int{5}},
							{Label: "часы", Cells: []any{27, 15, 10, 8, 8, 6, 5, 5, 5, 5, 4}, Marked: []int{5}},
							{Label: "часы ≤ 6", Cells: []any{"нет", "нет", "нет", "нет", "нет", "да", "да", "да", "да", "да", "да"}, Marked: []int{5}},
						}},
					},
				},
				{
					ID:    "bs3-koko",
					Title: "Koko: Binary Search по скорости",
					Frames: []sets.FigureFrame{
						{Caption: "lo = 1, hi = 11, mid = 6: 6 часов ≤ 8, подходит. Ответ не больше 6: hi = 6.", Rows: []sets.FigureRow{
							{Label: "k", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}, Marked: []int{5}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 5}, {Name: "hi", Cell: 10}}, Window: &[2]int{0, 10}},
							{Label: "часы(mid)", Cells: []any{6}},
						}},
						{Caption: "mid = 3: 10 часов > 8, не подходит: lo = 4.", Rows: []sets.FigureRow{
							{Label: "k", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}, Marked: []int{2}, Dimmed: []int{6, 7, 8, 9, 10}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 2}, {Name: "hi", Cell: 5}}, Window: &[2]int{0, 5}},
							{Label: "часы(mid)", Cells: []any{10}},
						}},
						{Caption: "mid = 5: 8 часов ≤ 8, hi = 5.", Rows: []sets.FigureRow{
							{Label: "k", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}, Marked: []int{4}, Dimmed: []int{0, 1, 2, 6, 7, 8, 9, 10}, Pointers: &sets.Pointers{{Name: "lo", Cell: 3}, {Name: "mid", Cell: 4}, {Name: "hi", Cell: 5}}, Window: &[2]int{3, 5}},
							{Label: "часы(mid)", Cells: []any{8}},
						}},
						{Caption: "mid = 4: 8 часов ≤ 8, hi = 4.", Rows: []sets.FigureRow{
							{Label: "k", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}, Marked: []int{3}, Dimmed: []int{0, 1, 2, 5, 6, 7, 8, 9, 10}, Pointers: &sets.Pointers{{Name: "lo", Cell: 3}, {Name: "mid", Cell: 3}, {Name: "hi", Cell: 4}}, Window: &[2]int{3, 4}},
							{Label: "часы(mid)", Cells: []any{8}},
						}},
						{Caption: "lo = hi = 4: ответ 4 после 4 проверок. Для max(piles) = 10⁹ проверок было бы не больше 30.", Rows: []sets.FigureRow{
							{Label: "k", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}, Dimmed: []int{0, 1, 2, 4, 5, 6, 7, 8, 9, 10}, Pointers: &sets.Pointers{{Name: "ответ", Cell: 3}}},
							{Label: "часы(ответ)", Cells: []any{8}},
						}},
					},
				},
				{
					ID:    "bs3-aquarium",
					Title: "Аквариум: наибольшая высота h",
					Frames: []sets.FigureFrame{
						{Caption: "h = 4: вода 1 + 3 + 2 + 2 = 8 ≤ 9.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 2, 4, 6, 2, 5}},
							{Label: "вода при h = 4", Cells: []any{1, 3, 2, 0, 0, 2, 0}, Marked: []int{0, 1, 2, 5}},
						}},
						{Caption: "h = 5: вода 2 + 4 + 3 + 1 + 3 = 13 > 9. Чем выше h, тем больше воды.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{3, 1, 2, 4, 6, 2, 5}},
							{Label: "вода при h = 5", Cells: []any{2, 4, 3, 1, 0, 3, 0}, Marked: []int{0, 1, 2, 3, 5}},
						}},
						{Caption: "Поиск на [1, 15], 15 = max(a) + x. mid = (1 + 15 + 1) // 2 = 8: 33 > 9, hi = 7.", Rows: []sets.FigureRow{
							{Label: "h", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15}, Marked: []int{7}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 7}, {Name: "hi", Cell: 14}}, Window: &[2]int{0, 14}},
							{Label: "вода(mid)", Cells: []any{33}},
						}},
						{Caption: "mid = (1 + 7 + 1) // 2 = 4: 8 ≤ 9, lo = 4.", Rows: []sets.FigureRow{
							{Label: "h", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15}, Marked: []int{3}, Dimmed: []int{7, 8, 9, 10, 11, 12, 13, 14}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 3}, {Name: "hi", Cell: 6}}, Window: &[2]int{0, 6}},
							{Label: "вода(mid)", Cells: []any{8}},
						}},
						{Caption: "mid = 6: 19 > 9, hi = 5.", Rows: []sets.FigureRow{
							{Label: "h", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15}, Marked: []int{5}, Dimmed: []int{0, 1, 2, 7, 8, 9, 10, 11, 12, 13, 14}, Pointers: &sets.Pointers{{Name: "lo", Cell: 3}, {Name: "mid", Cell: 5}, {Name: "hi", Cell: 6}}, Window: &[2]int{3, 6}},
							{Label: "вода(mid)", Cells: []any{19}},
						}},
						{Caption: "mid = (4 + 5 + 1) // 2 = 5: 13 > 9, hi = 4. Без + 1 середина была бы 4, и lo = 4 повторялось бы без конца.", Rows: []sets.FigureRow{
							{Label: "h", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15}, Marked: []int{4}, Dimmed: []int{0, 1, 2, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14}, Pointers: &sets.Pointers{{Name: "lo", Cell: 3}, {Name: "mid", Cell: 4}, {Name: "hi", Cell: 4}}, Window: &[2]int{3, 4}},
							{Label: "вода(mid)", Cells: []any{13}},
						}},
						{Caption: "lo = hi = 4: ответ 4 после 4 проверок.", Rows: []sets.FigureRow{
							{Label: "h", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15}, Dimmed: []int{0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14}, Pointers: &sets.Pointers{{Name: "ответ", Cell: 3}}},
							{Label: "вода(ответ)", Cells: []any{8}},
						}},
					},
				},
			},
		},
		{
			Title:         "Необычный порядок: гора, повёрнутый Array, Matrix",
			Summary:       "Binary Search работает и без полностью упорядоченного Array, если по середине можно понять, в какой половине ответ. Вы ищете вершину горы по соседней точке, дно долины по знаку разности, минимум и число в повёрнутом Array и отрицательные числа в упорядоченной Matrix.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "two-pointers", Chapter: 1}, {Set: "binary-search", Chapter: 1}, {Set: "binary-search", Chapter: 2}},
			Lesson:        lesson4,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/count-negative-numbers-in-a-sorted-matrix/",
					Number:     new(int64(1351)),
					Title:      "Count Negative Numbers in a Sorted Matrix",
					Difficulty: "easy",
					Topics:     []string{"Array", "Binary Search", "Matrix"},
					Note:       "Ряды не возрастают, поэтому в каждом ряду ищите индекс j первого отрицательного числа через Binary Search; ряд даёт n − j отрицательных. m рядов, n столбцов. Время: O(m log n), не больше 7 проверок на ряд при n = 100. Память: O(1) дополнительно. Проход по всем клеткам даёт O(mn); обход лесенкой из левого нижнего угла даёт O(m + n), он использует порядок столбцов. Для примера 1: границы 3, 3, 2, 0, ответ 8.",
					Statement: `<p>Дана Matrix <code>grid</code> размера <code>m × n</code>. Её числа не возрастают и в каждом ряду, и в каждом столбце. Верните <em>количество <strong>отрицательных</strong> чисел в</em> <code>grid</code>.</p><p>Метод класса <code>Solution</code>: <code>def countNegatives(self, grid: list[list[int]]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> grid = [[4,3,2,-1],[3,2,1,-1],[1,1,-1,-2],[-1,-1,-2,-3]]
<strong>Выход:</strong> 8
<strong>Пояснение:</strong> В Matrix 8 отрицательных чисел.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> grid = [[3,2],[1,0]]
<strong>Выход:</strong> 0</pre><h3>Ограничения</h3><ul><li><code>m == grid.length</code></li><li><code>n == grid[i].length</code></li><li><code>1 ≤ m, n ≤ 100</code></li><li><code>-100 ≤ grid[i][j] ≤ 100</code></li></ul><p><strong>Дополнительный вопрос:</strong> можете ли вы решить задачу за <code>O(n + m)</code>?</p>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "countNegatives"}, Cases: []sets.TestCase{
						{Input: "[[[4,3,2,-1],[3,2,1,-1],[1,1,-1,-2],[-1,-1,-2,-3]]]", Expected: new("8")},
						{Input: "[[[3,2],[1,0]]]", Expected: new("0")},
						{Input: "[[[-1]]]", Expected: new("1")},
						{Input: "[[[5,1,0]]]", Expected: new("0")},
						{Input: "[[[-1,-2],[-3,-4],[-5,-6]]]", Expected: new("6")},
						{Input: "[[[3],[0],[-2],[-5]]]", Expected: new("2")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/peak-index-in-a-mountain-array/",
					Number:     new(int64(852)),
					Title:      "Peak Index in a Mountain Array",
					Difficulty: "medium",
					Topics:     []string{"Array", "Binary Search"},
					Note:       "Условие arr[i] > arr[i + 1] идёт «нет, ..., нет, да, ..., да»; вершина - первый индекс «да». Ищите его на [0, n − 1]: n − 1 - ответ «нигде» для условий i = 0..n − 2. Время: O(log n), не больше 17 проверок для n = 10⁵. Память: O(1) дополнительно. Linear Scan даёт O(n). Для [1, 3, 6, 9, 7, 4, 2]: mid = 3, 1, 2, ответ 3.",
					Statement: `<p>Дан Array целых чисел <code>arr</code> длины <code>n</code>, который является <strong>горой</strong>: значения растут до <strong>вершины</strong>, а потом убывают. Точнее, <code>arr[0] &lt; arr[1] &lt; ... &lt; arr[p] &gt; arr[p + 1] &gt; ... &gt; arr[n − 1]</code> для некоторого индекса <code>p</code>, <code>0 &lt; p &lt; n − 1</code>.</p><p>Верните индекс вершины.</p><p>Нужен алгоритм со временем <code>O(log(n))</code>.</p><p>Метод класса <code>Solution</code>: <code>def peakIndexInMountainArray(self, arr: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> arr = [0,1,0]
<strong>Выход:</strong> 1</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> arr = [0,2,1,0]
<strong>Выход:</strong> 1</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> arr = [0,10,5,2]
<strong>Выход:</strong> 1</pre><h3>Ограничения</h3><ul><li><code>3 ≤ arr.length ≤ 10<sup>5</sup></code></li><li><code>0 ≤ arr[i] ≤ 10<sup>6</sup></code></li><li><code>arr</code> <strong>гарантированно</strong> является горой</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "peakIndexInMountainArray"}, Cases: []sets.TestCase{
						{Input: "[[0,1,0]]", Expected: new("1")},
						{Input: "[[0,2,1,0]]", Expected: new("1")},
						{Input: "[[0,10,5,2]]", Expected: new("1")},
						{Input: "[[1,3,6,9,7,4,2]]", Expected: new("3")},
						{Input: "[[0,1,2,3,1]]", Expected: new("3")},
						{Input: "[[2,4,6,8,10,12,1]]", Expected: new("5")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/2009/E",
					Title:      "Klee's SUPER DUPER LARGE Array!!!",
					Difficulty: "medium",
					Topics:     []string{"Binary Search", "Math"},
					Note:       "Codeforces, рейтинг 1400. Задача сложнее других задач главы. S(i) = i · k + i(i − 1) / 2, d(i) = 2S(i) − S(n) растёт. Binary Search находит первый i с d(i) ≥ 0, ответ min(|d(i − 1)|, |d(i)|). Время: O(log n) на набор, не больше 30 проверок; для t = 10⁴ наборов около 3 · 10⁵. Память: O(1) на набор, ответы O(t). Linear Scan по i даёт O(n) на набор, до 10⁹. Для n = 5, k = 3: d = [−19, −11, −1, 11, 25], ответ 1.",
					Statement: `<p>У Klee есть Array <code>a</code> длины <code>n</code>, в котором по порядку записаны целые числа <code>[k, k + 1, ..., k + n − 1]</code>. Klee хочет выбрать индекс <code>i</code> (<code>1 ≤ i ≤ n</code>) так, чтобы значение <code>x = |a<sub>1</sub> + a<sub>2</sub> + ... + a<sub>i</sub> − a<sub>i+1</sub> − ... − a<sub>n</sub>|</code> было наименьшим. Для любого целого числа <code>z</code> запись <code>|z|</code> обозначает модуль числа <code>z</code>.</p><p>Выведите наименьшее возможное значение <code>x</code>.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>): количество наборов входных данных.</p><p>Каждый набор содержит два целых числа <code>n</code> и <code>k</code> (<code>2 ≤ n, k ≤ 10<sup>9</sup></code>): длину Array и его первый элемент.</p><h3>Выходные данные</h3><p>Для каждого набора выведите наименьшее значение <code>x</code> на отдельной строке.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>4
2 2
7 2
5 3
1000000000 1000000000</pre><p><strong>Выходные данные:</strong></p><pre>1
5
1
347369930</pre><h3>Примечание</h3><p>В первом наборе <code>a = [2, 3]</code>. При <code>i = 1</code> получается <code>x = |2 − 3| = 1</code>. Можно показать, что это наименьшее возможное значение <code>x</code>.</p><p>В третьем наборе <code>a = [3, 4, 5, 6, 7]</code>. При <code>i = 3</code> получается <code>x = |3 + 4 + 5 − 6 − 7| = 1</code>. Можно показать, что это наименьшее возможное значение <code>x</code>.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>2 ≤ n, k ≤ 10<sup>9</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "4\n2 2\n7 2\n5 3\n1000000000 1000000000\n", Expected: new("1\n5\n1\n347369930\n")},
						{Input: "1\n2 1000000000\n", Expected: new("1\n")},
						{Input: "1\n3 2\n", Expected: new("1\n")},
						{Input: "1\n1000000000 2\n", Expected: new("357502304\n")},
						{Input: "1\n4 10\n", Expected: new("4\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/",
					Number:     new(int64(153)),
					Title:      "Find Minimum in Rotated Sorted Array",
					Difficulty: "medium",
					Topics:     []string{"Array", "Binary Search"},
					Note:       "Числа левой части больше nums[−1], правой части не больше. Минимум - первый индекс i с nums[i] ≤ nums[−1]. Время: O(log n), не больше 13 проверок для n = 5000. Память: O(1) дополнительно. min(nums) даёт O(n). Для [4, 5, 6, 7, 0, 1, 2]: nums[mid] = 7, 1, 0, ответ 0.",
					Statement: `<p>Array длины <code>n</code>, упорядоченный по возрастанию, <strong>повернули</strong> от <code>1</code> до <code>n</code> раз. Например, Array <code>nums = [0,1,2,4,5,6,7]</code> мог стать таким:</p><ul><li><code>[4,5,6,7,0,1,2]</code>, если его повернули <code>4</code> раза;</li><li><code>[0,1,2,4,5,6,7]</code>, если его повернули <code>7</code> раз.</li></ul><p>Один <strong>поворот</strong> Array <code>[a[0], a[1], a[2], ..., a[n-1]]</code> даёт Array <code>[a[n-1], a[0], a[1], a[2], ..., a[n-2]]</code>.</p><p>Дан упорядоченный повёрнутый Array <code>nums</code> из <strong>разных</strong> чисел. Верните <em>наименьший элемент этого Array</em>.</p><p>Нужен алгоритм со временем <code>O(log n)</code>.</p><p>Метод класса <code>Solution</code>: <code>def findMin(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [3,4,5,1,2]
<strong>Выход:</strong> 1
<strong>Пояснение:</strong> Исходный Array [1,2,3,4,5] повернули 3 раза.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [4,5,6,7,0,1,2]
<strong>Выход:</strong> 0
<strong>Пояснение:</strong> Исходный Array [0,1,2,4,5,6,7] повернули 4 раза.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [11,13,15,17]
<strong>Выход:</strong> 11
<strong>Пояснение:</strong> Исходный Array [11,13,15,17] повернули 4 раза.</pre><h3>Ограничения</h3><ul><li><code>n == nums.length</code></li><li><code>1 ≤ n ≤ 5000</code></li><li><code>-5000 ≤ nums[i] ≤ 5000</code></li><li>все числа <code>nums</code> <strong>разные</strong></li><li><code>nums</code> упорядочен и повёрнут от <code>1</code> до <code>n</code> раз</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "findMin"}, Cases: []sets.TestCase{
						{Input: "[[3,4,5,1,2]]", Expected: new("1")},
						{Input: "[[4,5,6,7,0,1,2]]", Expected: new("0")},
						{Input: "[[11,13,15,17]]", Expected: new("11")},
						{Input: "[[7]]", Expected: new("7")},
						{Input: "[[2,1]]", Expected: new("1")},
						{Input: "[[2,3,4,5,6,7,8,1]]", Expected: new("1")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/search-in-rotated-sorted-array/",
					Number:     new(int64(33)),
					Title:      "Search in Rotated Sorted Array",
					Difficulty: "medium",
					Topics:     []string{"Array", "Binary Search"},
					Note:       "Найдите индекс минимума p, как в LeetCode 153. Если target ≤ nums[−1], ищите в [p, n − 1], иначе в [0, p − 1]: обе части упорядочены. Время: O(log n), не больше 13 + 13 = 26 проверок для n = 5000. Память: O(1) дополнительно. Linear Scan даёт O(n). Для [4, 5, 6, 7, 0, 1, 2] и 0: p = 4, 0 ≤ 2, поиск в [4, 6], ответ 4.",
					Statement: `<p>Дан Array целых чисел <code>nums</code>, упорядоченный по возрастанию. Все числа в нём <strong>разные</strong>.</p><p>Перед вызовом функции <code>nums</code>, <strong>возможно, повернули влево</strong> на неизвестный индекс <code>k</code> (<code>1 ≤ k &lt; nums.length</code>), и получился Array <code>[nums[k], nums[k+1], ..., nums[n-1], nums[0], nums[1], ..., nums[k-1]]</code> (<strong>индексы с 0</strong>). Например, <code>[0,1,2,4,5,6,7]</code> можно повернуть влево на <code>3</code> индекса и получить <code>[4,5,6,7,0,1,2]</code>.</p><p>Дан Array <code>nums</code> <strong>после</strong> возможного поворота и целое число <code>target</code>. Верните <em>индекс</em> <code>target</code><em>, если он есть в</em> <code>nums</code><em>, или</em> <code>-1</code><em>, если его нет в</em> <code>nums</code>.</p><p>Нужен алгоритм со временем <code>O(log n)</code>.</p><p>Метод класса <code>Solution</code>: <code>def search(self, nums: list[int], target: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [4,5,6,7,0,1,2], target = 0
<strong>Выход:</strong> 4</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [4,5,6,7,0,1,2], target = 3
<strong>Выход:</strong> -1</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [1], target = 0
<strong>Выход:</strong> -1</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 5000</code></li><li><code>-10<sup>4</sup> ≤ nums[i] ≤ 10<sup>4</sup></code></li><li>все числа <code>nums</code> <strong>разные</strong></li><li><code>nums</code> упорядочен по возрастанию и, возможно, повёрнут</li><li><code>-10<sup>4</sup> ≤ target ≤ 10<sup>4</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "search"}, Cases: []sets.TestCase{
						{Input: "[[4,5,6,7,0,1,2],0]", Expected: new("4")},
						{Input: "[[4,5,6,7,0,1,2],3]", Expected: new("-1")},
						{Input: "[[1],0]", Expected: new("-1")},
						{Input: "[[1],1]", Expected: new("0")},
						{Input: "[[15,18,22,3,7,10],18]", Expected: new("1")},
						{Input: "[[6,7,1,2,3,4,5],5]", Expected: new("6")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:       "bs4-peak-bug",
					Type:     "code",
					Prompt:   "В поиске вершины горы (LeetCode 852) вместо hi = mid ошибочно написали hi = mid - 1. Что вернёт функция для горы arr = [1, 3, 9, 7, 5, 2]?",
					Language: "python",
					Code: `def peak(arr):
    lo, hi = 0, len(arr) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if arr[mid] > arr[mid + 1]:
            hi = mid - 1
        else:
            lo = mid + 1
    return lo`,
					Options: []string{"1", "2", "3", "Цикл не закончится"},
					Answer:  0,
					Explain: "1. Начинаем с lo = 0, hi = 5, середина mid = (0 + 5) // 2 = 2. 2. На индексе 2 стоит вершина 9: arr[2] = 9 > arr[3] = 7, поэтому срабатывает ветка hi = mid - 1 = 1, и вершина 2 выброшена из отрезка. 3. На втором шаге lo = 0, hi = 1, mid = 0: arr[0] = 1 < arr[1] = 3, поэтому lo = 1. 4. Цикл завершается при lo = hi = 1 и возвращает неверный индекс 1 (значение 3). Если arr[mid] > arr[mid + 1], сама позиция mid может быть вершиной, поэтому нужно hi = mid.",
					OptionExplains: []string{
						"",
						"2 это правильный индекс вершины 9, но при проверке mid = 2 ветка hi = mid - 1 выбрасывает индекс 2 и сдвигает hi на 1.",
						"3 это элемент после вершины, а на первом же шаге mid = 2 уменьшается правая граница до hi = 1.",
						"Оба сдвига строго уменьшают длину отрезка hi − lo (hi = mid - 1 < mid ≤ hi), поэтому цикл всегда завершается.",
					},
				},
				{
					ID:     "bs4-peak-hi",
					Type:   "choice",
					Prompt: "Почему в поиске вершины горы (arr[mid] > arr[mid + 1] в цикле while lo < hi) ставят hi = len(arr) - 1, а не hi = len(arr)?",
					Options: []string{
						"При hi = len(arr) может получиться mid = len(arr) - 1, и чтение arr[mid + 1] вызовет IndexError",
						"При hi = len(arr) вершина на последнем индексе потеряется из-за условия цикла",
						"Иначе время работы вырастет с O(log n) до O(n)",
						"При hi = len(arr) цикл while lo < hi зациклится, если вершина стоит в индексе 1",
					},
					Answer:  0,
					Explain: "1. Условие arr[i] > arr[i + 1] определено только для i = 0, ..., n − 2, а n − 1 это крайний возможный индекс. 2. При lo < hi и hi ≤ n − 1 всегда выполняется mid = (lo + hi) // 2 < hi ≤ n − 1, то есть mid ≤ n − 2, и сосед arr[mid + 1] точно существует. 3. Если же задать hi = n (например, для arr = [0, 1, 2, 3, 1], n = 5), на отрезке lo = 3, hi = 5 получится mid = 4 и попытка прочитать arr[5] приведёт к IndexError.",
					OptionExplains: []string{
						"",
						"По условию задачи о горе вершина строго внутри Array (0 < p < n − 1), после неё всегда есть спуск, поэтому последний индекс вообще не может быть вершиной.",
						"Значение hi на 1 больше влияет максимум на одну лишнюю проверку, время остаётся O(log n), но ломается безопасность доступа к arr[mid + 1].",
						"Выражение mid = (lo + hi) // 2 с ветками hi = mid и lo = mid + 1 всегда строго сужает отрезок при lo < hi на любом корректном входе.",
					},
				},
				{
					ID:       "bs4-rotated-half",
					Type:     "code",
					Prompt:   "LeetCode 33. После поиска индекса минимума p = find_min(nums) ученик выбирает часть повёрнутого Array для поиска target через условие target >= nums[0]. На каком входе (все числа разные) этот код вернёт неверный ответ?",
					Language: "python",
					Code: `p = find_min(nums)
if target >= nums[0]:
    lo, hi = 0, p - 1
else:
    lo, hi = p, len(nums) - 1
# дальше обычный Binary Search на [lo, hi]`,
					Options: []string{
						"nums = [4, 5, 6, 7, 0, 1, 2], target = 5",
						"nums = [4, 5, 6, 7, 0, 1, 2], target = 1",
						"nums = [2, 5, 8, 11], target = 8",
						"nums = [6, 7, 1, 2, 3, 4, 5], target = 9",
					},
					Answer:  2,
					Explain: "1. Для упорядоченного без поворота Array nums = [2, 5, 8, 11] индекс минимума равен p = 0. 2. Условие target >= nums[0] (8 ≥ 2) истинно, поэтому код ставит lo = 0 и hi = p − 1 = −1. 3. Отрезок [0, −1] пуст, и следующий Binary Search сразу возвращает -1 вместо индекса 2. 4. Надёжное правило сравнивает с концом: если target ≤ nums[-1], ищем в правой части [p, len(nums) − 1], иначе в [0, p − 1].",
					OptionExplains: []string{
						"Здесь p = 4, 5 ≥ 4 истинно, и поиск идёт по левой упорядоченной части [0, 3] = [4, 5, 6, 7], где верно находит индекс 1.",
						"Здесь p = 4, 1 ≥ 4 ложно, и поиск идёт по правой упорядоченной части [4, 6] = [0, 1, 2], где верно находит индекс 5.",
						"",
						"Числа 9 нет в Array: хотя код и ищет его в [0, 1] = [6, 7], ответ -1 всё равно совпадёт с правильным.",
					},
				},
				{
					ID:       "bs4-find-min-zero",
					Type:     "code",
					Prompt:   "В поиске минимума повёрнутого Array из разных чисел ученик решил сравнивать середину с первым элементом: nums[mid] <= nums[0]. Что вернёт функция на входе nums = [3, 1, 2]?",
					Language: "python",
					Code: `def find_min(nums):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] <= nums[0]:
            hi = mid
        else:
            lo = mid + 1
    return lo`,
					Options: []string{"0", "1", "2", "Цикл не закончится"},
					Answer:  0,
					Explain: "1. Для nums = [3, 1, 2] сначала lo = 0, hi = 2, mid = 1. Проверяем nums[1] = 1 ≤ 3: ставим hi = 1. 2. На втором шаге lo = 0, hi = 1, mid = (0 + 1) // 2 = 0. 3. Проверяем nums[0] = 3 ≤ nums[0] = 3: это всегда истинно, поэтому код ставит hi = 0. 4. Цикл завершается при lo = hi = 0 и возвращает индекс 0 (число 3) вместо индекса минимума 1 (число 1). Условие nums[i] ≤ nums[-1] разделяет части без этой ловушки.",
					OptionExplains: []string{
						"",
						"1 это индекс настоящего минимума, но на шаге lo = 0, hi = 1 при mid = 0 сравнение nums[0] <= nums[0] даёт True и заменяет hi на 0.",
						"2 это последний индекс; условие nums[1] = 1 <= 3 сразу сдвигает hi влево к 1, а затем к 0.",
						"Середина mid = (lo + hi) // 2 строго меньше hi, и ветка hi = mid или lo = mid + 1 сжимает отрезок на каждом шаге.",
					},
				},
				{
					ID:     "bs4-dups",
					Type:   "choice",
					Prompt: "Почему проверка nums[mid] <= nums[-1] для поиска минимума повёрнутого Array не работает, если в нём есть одинаковые числа, например [1, 1, 1, 0, 1]?",
					Options: []string{
						"При nums[mid] == nums[-1] минимум может лежать и левее, и правее mid",
						"Из-за равных элементов цикл while lo < hi не закончится",
						"При повторах нужно сравнивать nums[mid] < nums[0]",
						"Одинаковые числа нарушают условие while lo < hi и вызывают IndexError",
					},
					Answer:  0,
					Explain: "1. Возьмём два входа с одинаковым nums[mid] и nums[-1]: [1, 1, 1, 0, 1] и [1, 0, 1, 1, 1]. 2. В обоих случаях на первом шаге lo = 0, hi = 4, mid = 2: и nums[2], и nums[-1] равны 1, условие 1 ≤ 1 даёт «да» и ставит hi = 2. 3. В первом списке минимум 0 стоит на индексе 3 (правее 2) и оказывается потерян; во втором списке минимум 0 стоит на индексе 1 (левее 2). 4. Одна проверка середины при равенстве с концом не показывает, в какой половине находится минимум.",
					OptionExplains: []string{
						"",
						"Цикл всё равно сужает отрезок на каждом шаге и завершится за O(log n), но может остановиться на неверном индексе.",
						"На том же примере [1, 1, 1, 0, 1] условие nums[i] < nums[0] даёт «нет, нет, нет, да, нет», что нарушает переход «нет, ..., да» и тоже не позволяет выбрать половину.",
						"Середина mid при lo < hi всегда меньше hi ≤ len(nums) − 1, поэтому индекс mid не выходит за пределы Array.",
					},
				},
				{
					ID:      "bs4-klee",
					Type:    "short",
					Prompt:  "Codeforces 2009E. Дан Array a из n = 7 подряд идущих чисел, начиная с k = 3: a = [3, 4, 5, 6, 7, 8, 9] (сумма всех чисел 42). Найдите наименьшее значение |a₁ + ... + aᵢ − aᵢ₊₁ − ... − a₇| по всем i от 1 до 7.",
					Answer:  "6",
					Explain: "1. Обозначим S(i) сумму первых i чисел и d(i) = 2 · S(i) − 42. Значения d(i) строго растут. 2. Посчитаем соседние с переходом через ноль индексы: при i = 4 имеем S(4) = 3 + 4 + 5 + 6 = 18 и d(4) = 2 · 18 − 42 = −6. 3. При i = 5 имеем S(5) = 18 + 7 = 25 и d(5) = 2 · 25 − 42 = 8. 4. Первый индекс с d(i) ≥ 0 это i₀ = 5, а дно долины равно min(|d(4)|, |d(5)|) = min(6, 8) = 6.",
					CommonMistakes: map[string]string{
						"8":  "8 равно |d(5)| на первом индексе с d(i) ≥ 0, но нужно сравнить его с предыдущим шагом |d(4)| = 6, который ближе к нулю.",
						"18": "18 равно |d(3)| = |2 · 12 − 42| (при i = 3) или сумме S(4) = 18, а не наименьшему модулю разности.",
						"4":  "4 это индекс i = 4, на котором достигается минимум, а задача спрашивает само значение модуля разности.",
						"5":  "5 это индекс i₀ = 5 первого перехода d(i) ≥ 0, а не значение ответа.",
					},
					WrongHint: "Найдите границу, где сумма слева становится не меньше половины общей суммы 42 (это i = 4 и i = 5), и сравните модуль разности для обоих соседних разбиений.",
				},
				{
					ID:      "bs4-rows",
					Type:    "short",
					Prompt:  "LeetCode 1351. В Matrix размера 3 × 5 каждый ряд упорядочен по невозрастанию. Binary Search нашёл в трёх рядах индексы первых отрицательных чисел: 4, 2 и 0. Сколько всего отрицательных чисел в этой Matrix?",
					Answer:  "9",
					Explain: "1. В каждом ряду длины n = 5 после первого отрицательного числа в индексе j стоят только отрицательные числа до конца ряда (индексы от j до 4). 2. Их количество в ряду равно n − j. 3. Для первого ряда: 5 − 4 = 1; для второго: 5 − 2 = 3; для третьего: 5 − 0 = 5. 4. Всего в Matrix ровно 1 + 3 + 5 = 9 отрицательных чисел.",
					CommonMistakes: map[string]string{
						"6":  "6 равно сумме индексов 4 + 2 + 0, то есть количеству неотрицательных чисел в Matrix, а отрицательных ровно 15 − 6 = 9.",
						"12": "12 получается, если вычитать индексы из 6 или ошибиться со сдвигом на 1 в каждом ряду. В ряду ровно 5 клеток.",
						"3":  "3 это только количество рядов в Matrix (или отрицательных чисел во втором ряду), а не сумма по всем рядам.",
					},
					WrongHint: "В ряду из n = 5 элементов индекс j первого отрицательного числа равен числу неотрицательных элементов перед ним. Отсюда отрицательных в ряду ровно 5 − j.",
				},
				{
					ID:       "bs4-matrix-2d",
					Type:     "code",
					Prompt:   "LeetCode 74. Matrix mat размера m × n (m = len(mat), n = len(mat[0])) упорядочена ряд за рядом, так что её можно читать как один Array длины m · n. Какое выражение должно стоять на месте ___?",
					Language: "python",
					Code: `def search_matrix(mat, target):
    m, n = len(mat), len(mat[0])
    lo, hi = 0, m * n - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        val = ___
        if val == target:
            return True
        if val < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return False`,
					Options: []string{
						"mat[mid // n][mid % n]",
						"mat[mid // m][mid % m]",
						"mat[mid % n][mid // n]",
						"mat[mid // n][mid % m]",
					},
					Answer:  0,
					Explain: "1. Каждый ряд содержит n чисел (длину ряда), поэтому ряд r занимает номера от r · n до r · n + n − 1. 2. Номер mid записывается как mid = r · n + c, где 0 ≤ c < n: по делению с остатком номер ряда r = mid // n, а номер столбца c = mid % n. 3. Например, для Matrix 3 × 4 (m = 3, n = 4) позиция target = 60 с номером mid = 11 даёт клетку (11 // 4, 11 % 4) = (2, 3), что попадает точно в mat[2][3].",
					OptionExplains: []string{
						"",
						"Деление на число рядов m вместо длины ряда n портит и ряд, и столбец: например, в Matrix 3 × 4 при mid = 10 получим mat[10 // 3][10 % 3] = mat[3][1], что даёт IndexError.",
						"Индексы ряда и столбца перепутаны местами: например, в Matrix 3 × 4 при mid = 11 получим mat[11 % 4][11 // 4] = mat[3][2] и ошибку IndexError.",
						"Столбец берётся по модулю числа рядов m вместо длины ряда n: например, в Matrix 3 × 4 значения mid % 3 бывают только 0, 1, 2, поэтому столбец 3 вообще никогда не проверяется.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Поиск в повёрнутом Array", URL: "https://sprintcode.pro/ru/blog/search-rotated-sorted-array", Source: "SprintCode.pro"},
				{Title: "Повёрнутый Array и пик: задачи на Python", URL: "https://thecode.media/binarnyj-poisk-python/", Source: "Журнал «Код»"},
				{Title: "Поиск в упорядоченной Matrix", URL: "https://neerc.ifmo.ru/wiki/index.php?title=%D0%9F%D0%BE%D0%B8%D1%81%D0%BA_%D0%B2_%D0%BC%D0%B0%D1%82%D1%80%D0%B8%D1%86%D0%B5", Source: "Викиконспекты ИТМО"},
			},
			Figures: []sets.Figure{
				{
					ID:    "bs4-rows",
					Title: "Отрицательные числа в рядах Matrix",
					Frames: []sets.FigureFrame{
						{Caption: "Ряд 0 не возрастает. Binary Search за 2 проверки находит индекс первого отрицательного числа: 3. Отрицательных 4 − 3 = 1.", Rows: []sets.FigureRow{
							{Label: "ряд 0", Cells: []any{4, 3, 2, -1}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "граница", Cell: 3}}},
							{Label: "ряд 1", Cells: []any{3, 2, 1, -1}},
							{Label: "ряд 2", Cells: []any{1, 1, -1, -2}},
							{Label: "ряд 3", Cells: []any{-1, -1, -2, -3}},
						}},
						{Caption: "Ряд 1: граница 3 за 2 проверки, всего 2 отрицательных.", Rows: []sets.FigureRow{
							{Label: "ряд 0", Cells: []any{4, 3, 2, -1}, Marked: []int{3}},
							{Label: "ряд 1", Cells: []any{3, 2, 1, -1}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "граница", Cell: 3}}},
							{Label: "ряд 2", Cells: []any{1, 1, -1, -2}},
							{Label: "ряд 3", Cells: []any{-1, -1, -2, -3}},
						}},
						{Caption: "Ряд 2: граница 2 за 2 проверки, всего 4.", Rows: []sets.FigureRow{
							{Label: "ряд 0", Cells: []any{4, 3, 2, -1}, Marked: []int{3}},
							{Label: "ряд 1", Cells: []any{3, 2, 1, -1}, Marked: []int{3}},
							{Label: "ряд 2", Cells: []any{1, 1, -1, -2}, Marked: []int{2, 3}, Pointers: &sets.Pointers{{Name: "граница", Cell: 2}}},
							{Label: "ряд 3", Cells: []any{-1, -1, -2, -3}},
						}},
						{Caption: "Ряд 3: граница 0 за 3 проверки. Ответ 1 + 1 + 2 + 4 = 8 после 9 проверок; Linear Scan прочитал бы 16 клеток.", Rows: []sets.FigureRow{
							{Label: "ряд 0", Cells: []any{4, 3, 2, -1}, Marked: []int{3}},
							{Label: "ряд 1", Cells: []any{3, 2, 1, -1}, Marked: []int{3}},
							{Label: "ряд 2", Cells: []any{1, 1, -1, -2}, Marked: []int{2, 3}},
							{Label: "ряд 3", Cells: []any{-1, -1, -2, -3}, Marked: []int{0, 1, 2, 3}, Pointers: &sets.Pointers{{Name: "граница", Cell: 0}}},
						}},
					},
				},
				{
					ID:    "bs4-peak",
					Title: "Вершина горы: сравнение с соседом",
					Frames: []sets.FigureFrame{
						{Caption: "lo = 0, hi = 6, mid = 3: 9 > 7, спуск уже начался. Вершина не правее 3: hi = 3.", Rows: []sets.FigureRow{
							{Label: "arr", Cells: []any{1, 3, 6, 9, 7, 4, 2}, Marked: []int{3, 4}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 3}, {Name: "hi", Cell: 6}}, Window: &[2]int{0, 6}},
							{Label: "arr[i] > arr[i + 1]", Cells: []any{"нет", "нет", "нет", "да", "да", "да", ""}, Marked: []int{3}},
						}},
						{Caption: "mid = 1: 3 < 6, это подъём. Вершина правее: lo = 2.", Rows: []sets.FigureRow{
							{Label: "arr", Cells: []any{1, 3, 6, 9, 7, 4, 2}, Marked: []int{1, 2}, Dimmed: []int{4, 5, 6}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 1}, {Name: "hi", Cell: 3}}, Window: &[2]int{0, 3}},
							{Label: "arr[i] > arr[i + 1]", Cells: []any{"нет", "нет", "нет", "да", "да", "да", ""}, Marked: []int{1}},
						}},
						{Caption: "mid = 2: 6 < 9, lo = 3.", Rows: []sets.FigureRow{
							{Label: "arr", Cells: []any{1, 3, 6, 9, 7, 4, 2}, Marked: []int{2, 3}, Dimmed: []int{0, 1, 4, 5, 6}, Pointers: &sets.Pointers{{Name: "lo", Cell: 2}, {Name: "mid", Cell: 2}, {Name: "hi", Cell: 3}}, Window: &[2]int{2, 3}},
							{Label: "arr[i] > arr[i + 1]", Cells: []any{"нет", "нет", "нет", "да", "да", "да", ""}, Marked: []int{2}},
						}},
						{Caption: "lo = hi = 3: вершина arr[3] = 9 после 3 проверок.", Rows: []sets.FigureRow{
							{Label: "arr", Cells: []any{1, 3, 6, 9, 7, 4, 2}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "вершина", Cell: 3}}},
							{Label: "arr[i] > arr[i + 1]", Cells: []any{"нет", "нет", "нет", "да", "да", "да", ""}, Marked: []int{3}},
						}},
					},
				},
				{
					ID:    "bs4-valley",
					Title: "Klee: дно долины |d(i)|",
					Frames: []sets.FigureFrame{
						{Caption: "n = 5, k = 3, a = [3, 4, 5, 6, 7], сумма 25. d(i) растёт, а |d(i)| сначала убывает, потом растёт. mid = 3: d(3) = −1 < 0, lo = 4.", Rows: []sets.FigureRow{
							{Label: "i", Cells: []any{1, 2, 3, 4, 5}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 2}, {Name: "hi", Cell: 4}}, Window: &[2]int{0, 4}},
							{Label: "d(i)", Cells: []any{-19, -11, -1, 11, 25}, Marked: []int{2}},
							{Label: "|d(i)|", Cells: []any{19, 11, 1, 11, 25}},
						}},
						{Caption: "mid = 4: d(4) = 11 ≥ 0, hi = 4.", Rows: []sets.FigureRow{
							{Label: "i", Cells: []any{1, 2, 3, 4, 5}, Marked: []int{3}, Dimmed: []int{0, 1, 2}, Pointers: &sets.Pointers{{Name: "lo", Cell: 3}, {Name: "mid", Cell: 3}, {Name: "hi", Cell: 4}}, Window: &[2]int{3, 4}},
							{Label: "d(i)", Cells: []any{-19, -11, -1, 11, 25}, Marked: []int{3}},
							{Label: "|d(i)|", Cells: []any{19, 11, 1, 11, 25}},
						}},
						{Caption: "Первый i с d(i) ≥ 0 равен 4. Сравните |d(3)| = 1 и |d(4)| = 11: ответ 1, как в примере.", Rows: []sets.FigureRow{
							{Label: "i", Cells: []any{1, 2, 3, 4, 5}, Marked: []int{2, 3}, Pointers: &sets.Pointers{{Name: "i − 1", Cell: 2}, {Name: "i", Cell: 3}}},
							{Label: "d(i)", Cells: []any{-19, -11, -1, 11, 25}, Marked: []int{2, 3}},
							{Label: "|d(i)|", Cells: []any{19, 11, 1, 11, 25}, Marked: []int{2}},
						}},
					},
				},
				{
					ID:    "bs4-rotated",
					Title: "Минимум повёрнутого Array",
					Frames: []sets.FigureFrame{
						{Caption: "nums[−1] = 2. mid = 3: 7 > 2, минимум правее: lo = 4.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{4, 5, 6, 7, 0, 1, 2}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "mid", Cell: 3}, {Name: "hi", Cell: 6}}, Window: &[2]int{0, 6}},
							{Label: "nums[i] ≤ 2", Cells: []any{"нет", "нет", "нет", "нет", "да", "да", "да"}, Marked: []int{3}},
						}},
						{Caption: "mid = 5: 1 ≤ 2, минимум не правее 5: hi = 5.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{4, 5, 6, 7, 0, 1, 2}, Marked: []int{5}, Dimmed: []int{0, 1, 2, 3}, Pointers: &sets.Pointers{{Name: "lo", Cell: 4}, {Name: "mid", Cell: 5}, {Name: "hi", Cell: 6}}, Window: &[2]int{4, 6}},
							{Label: "nums[i] ≤ 2", Cells: []any{"нет", "нет", "нет", "нет", "да", "да", "да"}, Marked: []int{5}},
						}},
						{Caption: "mid = 4: 0 ≤ 2, hi = 4.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{4, 5, 6, 7, 0, 1, 2}, Marked: []int{4}, Dimmed: []int{0, 1, 2, 3, 6}, Pointers: &sets.Pointers{{Name: "lo", Cell: 4}, {Name: "mid", Cell: 4}, {Name: "hi", Cell: 5}}, Window: &[2]int{4, 5}},
							{Label: "nums[i] ≤ 2", Cells: []any{"нет", "нет", "нет", "нет", "да", "да", "да"}, Marked: []int{4}},
						}},
						{Caption: "lo = hi = 4: минимум nums[4] = 0 после 3 проверок. Части [4, 5, 6, 7] и [0, 1, 2] упорядочены.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{4, 5, 6, 7, 0, 1, 2}, Marked: []int{4}, Pointers: &sets.Pointers{{Name: "минимум", Cell: 4}}},
							{Label: "nums[i] ≤ 2", Cells: []any{"нет", "нет", "нет", "нет", "да", "да", "да"}, Marked: []int{4}},
						}},
					},
				},
			},
		},
		{
			Title:         "L1-медиана и Binary Search на выпуклых функциях",
			Summary:       "Докажем, почему сумму расстояний Σ|x − a_i| минимизирует медиана, а не среднее, и научимся находить минимум выпуклой целочисленной функции через Binary Search по условию f(mid) ≤ f(mid + 1).",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "prefix-sums", Chapter: 1}, {Set: "binary-search", Chapter: 1}, {Set: "binary-search", Chapter: 2}, {Set: "binary-search", Chapter: 3}},
			Lesson:        lesson5,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/minimum-moves-to-equal-array-elements-ii/",
					Number:     new(int64(462)),
					Title:      "Minimum Moves to Equal Array Elements II",
					Difficulty: "medium",
					Topics:     []string{"Array", "Math", "Sorting"},
					Note:       "Сумму Σ|x − nums[i]| минимизирует медиана отсортированного списка (nums[n // 2]). Эквивалентно, после Sorting сложите разности симметричных пар nums[n − 1 − i] − nums[i]. Время: O(n log n). Память: O(1) поверх входного списка.",
					Statement: `<p>Дан Array целых чисел <code>nums</code> длины <code>n</code>. За один ход можно увеличить или уменьшить один выбранный элемент на <code>1</code>.</p><p>Верните наименьшее количество ходов, за которое все элементы списка станут равными.</p><p>Метод класса <code>Solution</code>: <code>def minMoves2(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> 2</pre><p>Приводим все числа к медиане 2: |1 − 2| + |2 − 2| + |3 − 2| = 2.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,10,2,9]
<strong>Выход:</strong> 16</pre><p>После упорядочивания [1, 2, 9, 10] любое целевое число из [2..9] даёт 16.</p><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code>.</li><li><code>−10<sup>9</sup> ≤ nums[i] ≤ 10<sup>9</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "minMoves2", Cases: []sets.TestCase{
						{Input: "[[1,2,3]]", Expected: new("2")},
						{Input: "[[1,10,2,9]]", Expected: new("16")},
						{Input: "[[0,0,0,12]]", Expected: new("12")},
						{Input: "[[7]]", Expected: new("0")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/minimum-cost-to-make-array-equal/",
					Number:     new(int64(2448)),
					Title:      "Minimum Cost to Make Array Equal",
					Difficulty: "hard",
					Topics:     []string{"Array", "Binary Search", "Sorting", "Prefix Sum"},
					Note:       "Взвешенная сумма f(x) = Σ cost[i] · |x − nums[i]| выпукла (сумма выпуклых модулей). Ищите минимум целочисленным Binary Search на [min(nums)..max(nums)] по условию f(mid) ≤ f(mid + 1). Время: O(n log U), где U = max − min ≤ 10⁶. Память: O(1).",
					Statement: `<p>Даны два Array целых чисел <code>nums</code> и <code>cost</code> длины <code>n</code>. За одну операцию можно увеличить или уменьшить элемент <code>nums[i]</code> на <code>1</code>, заплатив за это <code>cost[i]</code>.</p><p>Верните наименьшую суммарную стоимость, за которую все элементы <code>nums</code> станут равными.</p><p>Метод класса <code>Solution</code>: <code>def minCost(self, nums: list[int], cost: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,3,5,2], cost = [2,3,1,14]
<strong>Выход:</strong> 8</pre><p>Приводим все числа к 2: 2·1 + 3·1 + 1·3 + 14·0 = 8.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [2,2,2,2,2], cost = [4,2,8,1,3]
<strong>Выход:</strong> 0</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 10<sup>5</sup></code>.</li><li><code>1 ≤ nums[i], cost[i] ≤ 10<sup>6</sup></code>.</li><li><code>ответ ≤ 2<sup>53</sup> - 1</code> (граница точной проверки целых чисел в тренажёре).</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "minCost", Cases: []sets.TestCase{
						{Input: "[[1,3,5,2],[2,3,1,14]]", Expected: new("8")},
						{Input: "[[2,2,2,2,2],[4,2,8,1,3]]", Expected: new("0")},
						{Input: "[[1,5],[10,1]]", Expected: new("4")},
						{Input: "[[1,4,7],[1,1,1]]", Expected: new("6")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/439/D",
					Title:      "Devu and his Brother",
					Difficulty: "medium",
					Topics:     []string{"Binary Search", "Sorting", "Two Pointers"},
					Note:       "Codeforces, рейтинг 1700. Если min(a) ≥ max(b), ответ 0. Иначе f(x) = Σ max(0, x − a[i]) + Σ max(0, b[j] − x) выпукла на [min(a)..max(b)], и целочисленный Binary Search по f(mid) ≤ f(mid + 1) находит минимум даже при плоском дне. Время: O((n + m) log U), где U = max(b) − min(a) ≤ 10⁹. Память: O(1).",
					Statement: `<p>Даны два Array целых чисел <code>a</code> длины <code>n</code> и <code>b</code> длины <code>m</code>. За одну операцию можно увеличить любой элемент <code>a</code> на <code>1</code> или уменьшить любой элемент <code>b</code> на <code>1</code> (либо наоборот).</p><p>Найдите наименьшее число операций, после которых наименьший элемент <code>a</code> станет не меньше наибольшего элемента <code>b</code> (<code>min(a) ≥ max(b)</code>).</p><h3>Входные данные</h3><p>В первой строке даны <code>n</code> и <code>m</code> (<code>1 ≤ n, m ≤ 10<sup>5</sup></code>). Во второй строке - <code>n</code> чисел <code>a<sub>i</sub></code>, в третьей - <code>m</code> чисел <code>b<sub>j</sub></code> (<code>1 ≤ a<sub>i</sub>, b<sub>j</sub> ≤ 10<sup>9</sup></code>).</p><h3>Выходные данные</h3><p>Выведите одно целое число - минимальное количество операций.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>2 2
2 3
3 5</pre><p><strong>Выходные данные:</strong></p><pre>3</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>3 2
1 2 3
3 4</pre><p><strong>Выходные данные:</strong></p><pre>4</pre><h3>Пример 3</h3><p><strong>Входные данные:</strong></p><pre>3 2
4 5 6
1 2</pre><p><strong>Выходные данные:</strong></p><pre>0</pre><h3>Ограничения</h3><ul><li><code>1 ≤ n, m ≤ 10<sup>5</sup></code>.</li><li><code>1 ≤ a<sub>i</sub>, b<sub>j</sub> ≤ 10<sup>9</sup></code>.</li><li>Ограничение по времени: 1 секунда, по памяти: 256 мегабайт.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "stdio", Cases: []sets.TestCase{
						{Input: "2 2\n2 3\n3 5\n", Expected: new("3\n")},
						{Input: "3 2\n1 2 3\n3 4\n", Expected: new("4\n")},
						{Input: "3 2\n4 5 6\n1 2\n", Expected: new("0\n")},
						{Input: "1 1\n1\n10\n", Expected: new("9\n")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1355/E",
					Title:      "Restorer Distance",
					Difficulty: "hard",
					Topics:     []string{"Binary Search", "Math", "Sorting"},
					Note:       "Codeforces, рейтинг 2100. Эта задача сложнее других задач главы. Замените цену переноса на m_cost = min(M, A + R). Для фиксированной высоты H посчитайте нехватку need и избыток extra: переносов mv = min(need, extra), остальное добираем по A или R. Функция f(H) выпукла на [min(h)..max(h)], ищем минимум по f(mid) ≤ f(mid + 1). Время: O(n log U), где U = max(h) − min(h) ≤ 10⁹. Память: O(1).",
					Statement: `<p>Дано <code>N</code> столбиков из кирпичей высотой <code>h<sub>1</sub>, h<sub>2</sub>, ..., h<sub>N</sub></code>. Нужно сделать высоты всех столбиков одинаковыми с помощью трёх операций:</p><ul><li>добавить один кирпич на вершину любого столбика за цену <code>A</code>;</li><li>убрать один кирпич с вершины любого столбика за цену <code>R</code>;</li><li>перенести один кирпич с одного столбика на другой за цену <code>M</code>.</li></ul><p>Найдите наименьшую суммарную стоимость выравнивания всех столбиков.</p><h3>Входные данные</h3><p>В первой строке даны <code>N, A, R, M</code> (<code>1 ≤ N ≤ 10<sup>5</sup></code>, <code>0 ≤ A, R, M ≤ 10<sup>4</sup></code>). Во второй строке записаны <code>N</code> целых чисел <code>h<sub>i</sub></code> (<code>0 ≤ h<sub>i</sub> ≤ 10<sup>9</sup></code>).</p><h3>Выходные данные</h3><p>Выведите одно целое число - минимальную стоимость.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>3 1 100 100
1 3 8</pre><p><strong>Выходные данные:</strong></p><pre>12</pre><h3>Пример 2</h3><p><strong>Входные данные:</strong></p><pre>3 100 1 100
1 3 8</pre><p><strong>Выходные данные:</strong></p><pre>9</pre><h3>Пример 3</h3><p><strong>Входные данные:</strong></p><pre>3 100 100 1
1 3 8</pre><p><strong>Выходные данные:</strong></p><pre>4</pre><h3>Пример 4</h3><p><strong>Входные данные:</strong></p><pre>5 1 2 4
5 5 3 6 5</pre><p><strong>Выходные данные:</strong></p><pre>4</pre><h3>Пример 5</h3><p><strong>Входные данные:</strong></p><pre>5 1 2 2
5 5 3 6 5</pre><p><strong>Выходные данные:</strong></p><pre>3</pre><h3>Ограничения</h3><ul><li><code>1 ≤ N ≤ 10<sup>5</sup></code>, <code>0 ≤ A, R, M ≤ 10<sup>4</sup></code>, <code>0 ≤ h<sub>i</sub> ≤ 10<sup>9</sup></code>.</li><li>Ограничение по времени: 1 секунда, по памяти: 256 мегабайт.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "stdio", Cases: []sets.TestCase{
						{Input: "3 1 100 100\n1 3 8\n", Expected: new("12\n")},
						{Input: "3 100 1 100\n1 3 8\n", Expected: new("9\n")},
						{Input: "3 100 100 1\n1 3 8\n", Expected: new("4\n")},
						{Input: "5 1 2 4\n5 5 3 6 5\n", Expected: new("4\n")},
						{Input: "5 1 2 2\n5 5 3 6 5\n", Expected: new("3\n")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "bs5-mean-fail", Type: "short", Prompt: "Дома стоят в координатах a = [0, 0, 0, 12]. Чему равна наименьшая возможная сумма расстояний Σ|x − a_i|?", Answer: "12",
					Explain: "Медиана равна 0, сумма |0 − 0| + |0 − 0| + |0 − 0| + |0 − 12| = 12. Среднее x = 3 даёт 3 + 3 + 3 + 9 = 18 - хуже.",
					CommonMistakes: map[string]string{
						"18": "18 получается в среднем арифметическом x = 3, а сумму модулей минимизирует медиана x = 0.",
						"0":  "0 - это координата медианы x, а вопрос просит саму сумму расстояний Σ|0 − a_i| = 12.",
					},
					WrongHint: "Подставьте медиану x = 0 в сумму |x − 0| + |x − 0| + |x − 0| + |x − 12|.",
				},
				{
					ID: "bs5-slope-why", Type: "choice", Prompt: "При сдвиге точки x вправо на +1 (x → x + 1) как меняется сумма расстояний Σ|x − a_i|, если слева (a_i ≤ x) лежит L точек, а справа (a_i > x) лежит R точек?",
					Options: []string{
						"Увеличивается на L + R",
						"Уменьшается на R − L только если все числа чётные",
						"Меняется ровно на L − R (отдаляемся от L точек и приближаемся к R точкам)",
					}, Answer: 2,
					Explain: "До каждой из L точек слева расстояние растёт на 1, до каждой из R точек справа падает на 1. Поэтому при L < R выгодно двигаться вправо, а минимум достигается там, где L сравнивается с R (в медиане).",
					OptionExplains: []string{
						"До точек справа расстояние уменьшается на 1, а не увеличивается.",
						"Чётность чисел здесь ни при чём - правило верно для любых координат.",
						"",
					},
				},
				{
					ID: "bs5-even-median", Type: "choice", Prompt: "Для чётного числа точек a = [1, 2, 9, 10] какие целые значения x минимизируют сумму Σ|x − a_i|?",
					Options: []string{
						"Только среднее значение x = 5, так как оно равноудалено от краёв",
						"Любое целое x из отрезка [2..9], везде сумма одинакова и равна 16",
						"Только левый средний элемент x = 2, а при x = 3..9 сумма уже растёт",
					}, Answer: 1,
					Explain: "На всём отрезке [2..9] слева 2 точки (1 и 2), справа 2 точки (9 и 10), поэтому L − R = 0 и сумма постоянна и равна 16.",
					OptionExplains: []string{
						"x = 5 действительно даёт 16, но x = 2, 3, ..., 9 дают ровно те же 16.",
						"",
						"x = 2 даёт 16, но x = 3..9 также дают 16 - на плато все точки равноценны.",
					},
				},
				{
					ID: "bs5-convex-sum", Type: "choice", Prompt: "Почему взвешенная функция f(x) = Σ cost[i] · |x − nums[i]| (при cost[i] > 0) всегда выпукла?",
					Options: []string{
						"У каждого слагаемого c_i · |x − a_i| разность не убывает, а сумма выпуклых функций выпукла",
						"Все веса cost[i] различны и образуют строго возрастающую последовательность значений",
						"Список nums всегда можно считать упорядоченным, а сумма модулей растёт только вправо",
					}, Answer: 0,
					Explain: "У функции c_i · |x − a_i| шаг при сдвиге x → x + 1 равен −c_i слева от a_i и +c_i справа от a_i (не убывает). Сумма неубывающих разностей тоже не убывает.",
					OptionExplains: []string{
						"",
						"Одинаковые стоимости тоже дают выпуклую функцию (например, все cost[i] = 1).",
						"Выпуклость суммы не зависит от порядка элементов в nums, а слева от минимума сумма убывает.",
					},
				},
				{
					ID: "bs5-cond-code", Type: "code", Prompt: "Какое условие в целочисленном Binary Search находит минимум выпуклой функции f на [lo..hi] (включая случаи с плоским дном)?", Language: "python", Code: "while lo < hi:\n    mid = (lo + hi) // 2\n    if ___:\n        hi = mid\n    else:\n        lo = mid + 1",
					Options: []string{
						"f(mid) >= f(mid + 1)",
						"f(mid) <= f(mid + 1)",
						"f(mid) == f(lo)",
					}, Answer: 1,
					Explain: "Если f(mid) ≤ f(mid + 1), мы уже не спускаемся (стоим на дне или на подъёме), поэтому минимум не правее mid (hi = mid). Иначе спуск продолжается справа (lo = mid + 1).",
					OptionExplains: []string{
						"При f(mid) > f(mid + 1) функция ещё убывает - минимум лежит правее mid, нельзя сдвигать hi влево.",
						"",
						"Равенство значений в двух удалённых точках ничего не говорит о направлении спуска в mid.",
					},
				},
				{
					ID: "bs5-plateau-safe", Type: "choice", Prompt: "Чем целочисленный Binary Search по f(mid) ≤ f(mid + 1) удобнее Ternary Search при поиске минимума выпуклой функции?",
					Options: []string{
						"Ternary Search вообще не применим к целочисленным выпуклым функциям даже без плато",
						"Binary Search вычисляет функцию f за O(1) вызовов независимо от ширины отрезка U",
						"Он режет отрезок вдвое (≈ 1,7× меньше вызовов f), не зацикливается при hi − lo ≤ 2 и даёт левый край минимума",
					}, Answer: 2,
					Explain: "Binary Search делит отрезок в 2 раза вместо 3/2 (≈ 60 вызовов f вместо ≈ 102 при U = 10⁹), обходится без отдельного добора при hi − lo ≤ 2 и сразу останавливается на самом левом минимуме.",
					OptionExplains: []string{
						"Ternary Search работает на выпуклых функциях (с аккуратной остановкой при hi − lo ≤ 2), но требует больше вызовов f и добора концов.",
						"Binary Search делает 2 log₂ U вызовов f (около 60 при U = 10⁹), а не O(1).",
						"",
					},
				},
				{
					ID: "bs5-move-cap", Type: "short", Prompt: "В Restorer Distance (CF 1355E) цены равны A = 2 (добавить), R = 3 (убрать), M = 10 (перенести). Какую эффективную цену переноса m_cost нужно использовать в формуле?", Answer: "5",
					Explain: "Убрать лишний кирпич за 3 и добавить в другой столбик за 2 стоит 2 + 3 = 5, что дешевле прямого переноса M = 10. Берём m_cost = min(M, A + R) = min(10, 5) = 5.",
					CommonMistakes: map[string]string{
						"10": "Перенос за 10 невыгоден: пара «убрать + добавить» даёт тот же результат за 2 + 3 = 5.",
						"2":  "2 - цена только добавления кирпича, но чтобы перенести лишний кирпич, его нужно ещё и убрать (+3).",
					},
					WrongHint: "Сравните цену прямого переноса M = 10 и сумму «убрать + добавить» A + R.",
				},
				{
					ID: "bs5-devu-zero", Type: "choice", Prompt: "В Devu and his Brother (CF 439D) при каком условии ответ сразу равен 0 без единой операции?",
					Options: []string{
						"min(a) ≥ max(b)",
						"max(a) ≥ min(b)",
						"sum(a) ≥ sum(b)",
					}, Answer: 0,
					Explain: "Требуемое условие задачи min(a) ≥ max(b) уже выполнено, поэтому менять элементы не нужно.",
					OptionExplains: []string{
						"",
						"Даже если max(a) ≥ min(b), минимальный элемент a всё ещё может быть меньше максимального элемента b.",
						"Равенство или перевес сумм не гарантирует, что каждый элемент a не меньше каждого элемента b.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Ternary Search (троичный поиск)", URL: "https://neerc.ifmo.ru/wiki/index.php?title=%D0%A2%D1%80%D0%BE%D0%B8%D1%87%D0%BD%D1%8B%D0%B9_%D0%BF%D0%BE%D0%B8%D1%81%D0%BA", Source: "Викиконспекты ИТМО"},
				{Title: "Ternary Search и поиск на целых аргументах", URL: "https://cp-algorithms.com/num_methods/ternary_search.html", Source: "cp-algorithms (англ.)"},
				{Title: "Троичный поиск: обзор и область применения", URL: "https://ru.wikipedia.org/wiki/%D0%A2%D1%80%D0%BE%D0%B8%D1%87%D0%BD%D1%8B%D0%B9_%D0%BF%D0%BE%D0%B8%D1%81%D0%BA", Source: "Википедия"},
				{Title: "Median: свойство минимума суммы модулей (L1)", URL: "https://en.wikipedia.org/wiki/Median#Optimality_property", Source: "Википедия (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "bs5-median",
					Title: "L1-расстояние f(x) = Σ|x − a_i| на [1, 2, 9, 10] и плато медиан",
					Frames: []sets.FigureFrame{
						{Caption: "a = [1, 2, 9, 10]. Посчитаем f(x) = Σ|x − a_i| для целых x от 1 до 10: при сдвиге x → x + 1 сумма меняется на (число ≤ x) − (число > x).", Rows: []sets.FigureRow{
							{Label: "x", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10}},
							{Label: "f(x)", Cells: []any{18, 16, 16, 16, 16, 16, 16, 16, 16, 18}},
						}},
						{Caption: "На отрезке [2..9] слева и справа по 2 точки (2 − 2 = 0), поэтому f(x) образует плоское плато минимума 16. Любая медиана на [2..9] оптимальна!", Rows: []sets.FigureRow{
							{Label: "x", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10}, Window: &[2]int{1, 8}},
							{Label: "f(x)", Cells: []any{18, 16, 16, 16, 16, 16, 16, 16, 16, 18}, Marked: []int{1, 2, 3, 4, 5, 6, 7, 8}},
						}},
					},
				},
				{
					ID:    "bs5-convex",
					Title: "Binary Search по условию f(mid) ≤ f(mid + 1) на выпуклой функции",
					Frames: []sets.FigureFrame{
						{Caption: "Пример 1 (nums = [1, 3, 5, 2], cost = [2, 3, 1, 14]): f(x) = [24, 8, 20, 38, 56] выпукла. Границы lo = 1, hi = 5.", Rows: []sets.FigureRow{
							{Label: "x", Cells: []any{1, 2, 3, 4, 5}, Window: &[2]int{0, 4}},
							{Label: "f(x)", Cells: []any{24, 8, 20, 38, 56}, Pointers: &sets.Pointers{{Name: "lo", Cell: 0}, {Name: "hi", Cell: 4}}},
						}},
						{Caption: "mid = 3: сравниваем f(3) = 20 и f(4) = 38. Так как 20 ≤ 38, мы уже на подъёме → hi = 3.", Rows: []sets.FigureRow{
							{Label: "x", Cells: []any{1, 2, 3, 4, 5}, Window: &[2]int{0, 2}},
							{Label: "f(x)", Cells: []any{24, 8, 20, 38, 56}, Marked: []int{2, 3}, Pointers: &sets.Pointers{{Name: "mid", Cell: 2}}},
						}},
						{Caption: "mid = 2: f(2) = 8 ≤ f(3) = 20 → hi = 2. Следующий шаг mid = 1: f(1) = 24 > f(2) = 8 → lo = 2. Стоп: x = 2, ответ 8!", Rows: []sets.FigureRow{
							{Label: "x", Cells: []any{1, 2, 3, 4, 5}, Window: &[2]int{1, 1}},
							{Label: "f(x)", Cells: []any{24, 8, 20, 38, 56}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "lo", Cell: 1}, {Name: "hi", Cell: 1}}},
						}},
					},
				},
			},
		},
	},
}
