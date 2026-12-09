// Package twopointers is the learning set "Two Pointers".
package twopointers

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
	Slug:    "two-pointers",
	Title:   "Two Pointers",
	Group:   "Указатели, префиксы и поиск",
	Summary: "Two Pointers сокращает число проверок в Array. Вы учите три формы приёма, доказываете каждый ход и считаете время, дополнительную память и стоимость Sorting.",
	Topics:  []string{"Two Pointers", "Array", "Sorting"},
	Chapters: []sets.Chapter{
		{
			Title:         "Навстречу",
			Summary:       "Two Pointers проходит отсортированный Array с двух концов. Каждый ход убирает строку или столбец таблицы сумм, и вы доказываете, что там нет ответа. Тот же приём с другими доводами решает Container With Most Water, K-Sum Pairs и Boats to Save People, а для Greedy нужен обмен.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}},
			Lesson:        lesson1,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/",
					Number:     number(167),
					Title:      "Two Sum II - Input Array Is Sorted",
					Difficulty: "medium",
					Topics:     []string{"Array", "Two Pointers"},
					Note:       "n - длина уже отсортированного Array. При малой сумме убирайте левое число, при большой - правое. Время: не более n − 1 вычислений суммы, O(n). Память: O(1) дополнительной. Brute Force проверяет до n(n − 1)/2 пар, O(n²).",
					Statement: `<p>Дан Array целых чисел <code>numbers</code>. Номера элементов в нём <strong>начинаются с 1</strong>. Array уже <strong>отсортирован по неубыванию</strong> (каждое следующее число не меньше предыдущего).</p><p>Найдите <strong>два</strong> числа, сумма которых равна числу <code>target</code>. Пусть это числа <code>numbers[index<sub>1</sub>]</code> и <code>numbers[index<sub>2</sub>]</code>, где <code>1 ≤ index<sub>1</sub> &lt; index<sub>2</sub> ≤ numbers.length</code>.</p><p>Верните номера этих двух чисел <code>index<sub>1</sub></code> и <code>index<sub>2</sub></code> в виде Array <code>[index<sub>1</sub>, index<sub>2</sub>]</code> длины 2.</p><p>Тесты составлены так, что решение <strong>ровно одно</strong>. Один и тот же элемент <strong>нельзя</strong> брать два раза.</p><p>Ваше решение должно использовать только постоянную дополнительную память.</p><p>Метод класса <code>Solution</code>: <code>def twoSum(self, numbers: list[int], target: int) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> numbers = [2,7,11,15], target = 9
<strong>Выход:</strong> [1,2]
<strong>Пояснение:</strong> Сумма 2 и 7 равна 9. Значит, index1 = 1, index2 = 2. Верните [1, 2].</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> numbers = [2,3,4], target = 6
<strong>Выход:</strong> [1,3]
<strong>Пояснение:</strong> Сумма 2 и 4 равна 6. Значит, index1 = 1, index2 = 3. Верните [1, 3].</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> numbers = [-1,0], target = -1
<strong>Выход:</strong> [1,2]
<strong>Пояснение:</strong> Сумма -1 и 0 равна -1. Значит, index1 = 1, index2 = 2. Верните [1, 2].</pre><h3>Ограничения</h3><ul><li><code>2 ≤ numbers.length ≤ 3 · 10<sup>4</sup></code></li><li><code>-1000 ≤ numbers[i] ≤ 1000</code></li><li><code>numbers</code> отсортирован по неубыванию</li><li><code>-1000 ≤ target ≤ 1000</code></li><li>тесты составлены так, что решение ровно одно</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "twoSum"}, Cases: []sets.TestCase{
						{Input: "[[2,7,11,15],9]", Expected: text("[1,2]")},
						{Input: "[[2,3,4],6]", Expected: text("[1,3]")},
						{Input: "[[-1,0],-1]", Expected: text("[1,2]")},
						{Input: "[[5,25,75],100]", Expected: text("[2,3]")},
						{Input: "[[1,2,3,4,4,9,56,90],8]", Expected: text("[4,5]")},
						{Input: "[[-1000,-3,0,1000],0]", Expected: text("[1,4]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/valid-palindrome/",
					Number:     number(125),
					Title:      "Valid Palindrome",
					Difficulty: "easy",
					Topics:     []string{"String", "Two Pointers"},
					Note:       "n - длина String из ASCII. Пропускайте символы, кроме букв и цифр, и сравнивайте края без учёта регистра. Время: каждый шаг уменьшает r − l хотя бы на 1, поэтому шагов не больше n − 1, O(n). Память: O(1) дополнительной.",
					Statement: `<p>Palindrome читается одинаково слева направо и справа налево после двух действий: все заглавные буквы заменили на строчные и удалили все символы, кроме букв и цифр.</p><p>Дана String <code>s</code>. Верните <code>True</code>, если это <strong>Palindrome</strong>, иначе верните <code>False</code>.</p><p>Метод класса <code>Solution</code>: <code>def isPalindrome(self, s: str) -&gt; bool</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> s = "A man, a plan, a canal: Panama"
<strong>Выход:</strong> True
<strong>Пояснение:</strong> "amanaplanacanalpanama" читается одинаково в обоих направлениях.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> s = "race a car"
<strong>Выход:</strong> False
<strong>Пояснение:</strong> "raceacar" читается по-разному в двух направлениях.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> s = " "
<strong>Выход:</strong> True
<strong>Пояснение:</strong> После удаления всех символов, кроме букв и цифр, s становится пустой String "".
Пустая String читается одинаково в обоих направлениях, поэтому это Palindrome.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ s.length ≤ 2 · 10<sup>5</sup></code></li><li><code>s</code> состоит только из печатаемых символов ASCII</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "isPalindrome"}, Cases: []sets.TestCase{
						{Input: `["A man, a plan, a canal: Panama"]`, Expected: text("True")},
						{Input: `["race a car"]`, Expected: text("False")},
						{Input: `[" "]`, Expected: text("True")},
						{Input: `["0P"]`, Expected: text("False")},
						{Input: `[".,"]`, Expected: text("True")},
						{Input: `["ab_a"]`, Expected: text("True")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/max-number-of-k-sum-pairs/",
					Number:     number(1679),
					Title:      "Max Number of K-Sum Pairs",
					Difficulty: "medium",
					Topics:     []string{"Array", "Two Pointers", "Sorting"},
					Note:       "n - длина Array. Sorting допустим: нужно количество пар, а не исходные индексы. При сумме k используйте оба числа: обмен пар показывает, что ответ не уменьшится. Время: O(n log n) на Sorting плюс O(n) на проход. Память: O(n) дополнительной на Sorting.",
					Statement: `<p>Дан Array целых чисел <code>nums</code> и целое число <code>k</code>.</p><p>За одну операцию можно выбрать в Array два числа с суммой <code>k</code> и удалить их.</p><p>Верните <em>наибольшее количество таких операций</em>.</p><p>Метод класса <code>Solution</code>: <code>def maxOperations(self, nums: List[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,3,4], k = 5
<strong>Выход:</strong> 2
<strong>Пояснение:</strong> Начинаем с nums = [1,2,3,4]:
- Удаляем числа 1 и 4, получаем nums = [2,3]
- Удаляем числа 2 и 3, получаем nums = []
Пар с суммой 5 больше нет, поэтому всего 2 операции.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [3,1,3,4,3], k = 6
<strong>Выход:</strong> 1
<strong>Пояснение:</strong> Начинаем с nums = [3,1,3,4,3]:
- Удаляем первые две тройки, получаем nums = [1,4,3]
Пар с суммой 6 больше нет, поэтому всего 1 операция.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>1 ≤ nums[i] ≤ 10<sup>9</sup></code></li><li><code>1 ≤ k ≤ 10<sup>9</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "maxOperations"}, Cases: []sets.TestCase{
						{Input: "[[1,2,3,4],5]", Expected: text("2")},
						{Input: "[[3,1,3,4,3],6]", Expected: text("1")},
						{Input: "[[5],10]", Expected: text("0")},
						{Input: "[[2,2,2,2,2],4]", Expected: text("2")},
						{Input: "[[1,999999999],1000000000]", Expected: text("1")},
						{Input: "[[4,4,1,3,1,3,2,2,5,5,1,5,2,1,2,3,5,4],2]", Expected: text("2")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/container-with-most-water/",
					Number:     number(11),
					Title:      "Container With Most Water",
					Difficulty: "medium",
					Topics:     []string{"Array", "Two Pointers"},
					Note:       "n - число линий. Площадь равна min(h[l], h[r]) · (r − l). Убирайте меньшую высоту: площадь любой более узкой пары с ней не больше текущей. Время: n − 1 вычислений площади, O(n). Память: O(1) дополнительной. Brute Force проверяет n(n − 1)/2 пар, O(n²).",
					Statement: `<p>Дан Array целых чисел <code>height</code> длины <code>n</code>. Нарисовано <code>n</code> вертикальных линий. Концы <code>i</code>-й линии находятся в точках <code>(i, 0)</code> и <code>(i, height[i])</code>.</p><p>Найдите две линии, которые вместе с осью x образуют сосуд, в котором больше всего воды.</p><p>Верните <em>наибольшее количество воды, которое может вместить сосуд</em>.</p><p><strong>Обратите внимание:</strong> сосуд нельзя наклонять.</p><p>Метод класса <code>Solution</code>: <code>def maxArea(self, height: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> height = [1,8,6,2,5,4,8,3,7]
<strong>Выход:</strong> 49
<strong>Пояснение:</strong> Вертикальные линии заданы Array [1,8,6,2,5,4,8,3,7]. Наибольшая площадь равна 49: линии с индексами 1 и 8 дают min(8,7) · (8-1) = 49.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> height = [1,1]
<strong>Выход:</strong> 1</pre><h3>Ограничения</h3><ul><li><code>n == height.length</code></li><li><code>2 ≤ n ≤ 10<sup>5</sup></code></li><li><code>0 ≤ height[i] ≤ 10<sup>4</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "maxArea"}, Cases: []sets.TestCase{
						{Input: "[[1,8,6,2,5,4,8,3,7]]", Expected: text("49")},
						{Input: "[[1,1]]", Expected: text("1")},
						{Input: "[[0,0]]", Expected: text("0")},
						{Input: "[[4,3,2,1,4]]", Expected: text("16")},
						{Input: "[[1,2,1]]", Expected: text("2")},
						{Input: "[[2,3,4,5,18,17,6]]", Expected: text("17")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/boats-to-save-people/",
					Number:     number(881),
					Title:      "Boats to Save People",
					Difficulty: "medium",
					Topics:     []string{"Array", "Two Pointers", "Sorting"},
					Note:       "n - число людей, в лодке не больше двух. После Sorting самый тяжёлый едет с самым лёгким, если они помещаются, иначе один. Время: O(n log n) на Sorting и O(n) на посадку. Память: O(n) дополнительной на Sorting.",
					Statement: `<p>Дан Array <code>people</code>, где <code>people[i]</code> это вес <code>i</code>-го человека. Лодок <strong>сколько угодно</strong>, и каждая лодка выдерживает вес не больше <code>limit</code>. В одной лодке может быть не больше двух человек сразу, если их общий вес не больше <code>limit</code>.</p><p>Верните <em>наименьшее количество лодок, чтобы перевезти всех людей</em>.</p><p>Метод класса <code>Solution</code>: <code>def numRescueBoats(self, people: list[int], limit: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> people = [1,2], limit = 3
<strong>Выход:</strong> 1
<strong>Пояснение:</strong> 1 лодка: (1, 2)</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> people = [3,2,2,1], limit = 3
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> 3 лодки: (1, 2), (2) и (3)</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> people = [3,5,3,4], limit = 5
<strong>Выход:</strong> 4
<strong>Пояснение:</strong> 4 лодки: (3), (3), (4), (5)</pre><h3>Ограничения</h3><ul><li><code>1 ≤ people.length ≤ 5 · 10<sup>4</sup></code></li><li><code>1 ≤ people[i] ≤ limit ≤ 3 · 10<sup>4</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "numRescueBoats"}, Cases: []sets.TestCase{
						{Input: "[[1,2],3]", Expected: text("1")},
						{Input: "[[3,2,2,1],3]", Expected: text("3")},
						{Input: "[[3,5,3,4],5]", Expected: text("4")},
						{Input: "[[5],5]", Expected: text("1")},
						{Input: "[[2,2,2,2],4]", Expected: text("2")},
						{Input: "[[1,1,1,1,1],3]", Expected: text("3")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:      "tp1-less-move",
					Type:    "choice",
					Prompt:  "Отсортированный Array a = [2, 3, 5, 8, 9, 13], target = 14. После первого хода указатели Two Pointers стоят на l = 0 и r = 4. Программа проверяет сумму a[l] + a[r] и делает один ход. Какие пары значений, кроме проверенной, исключает этот ход?",
					Options: []string{"2 + 3, 2 + 5, 2 + 8", "3 + 9, 5 + 9, 8 + 9", "2 + 3, 2 + 5, 2 + 8, 2 + 13", "3 + 9, 5 + 9, 8 + 9, 9 + 13"},
					Answer:  0,
					Explain: "1. При l = 0 и r = 4 сумма a[0] + a[4] = 2 + 9 = 11 меньше target = 14, поэтому двигается левый указатель: l += 1. 2. Все элементы окна справа от 2 до индекса 4 (числа 3, 5, 8) не больше a[4] = 9, значит суммы 2 + 3 = 5, 2 + 5 = 7 и 2 + 8 = 10 тоже меньше 14. 3. Ход l += 1 исключает всю оставшуюся в окне [0, 4] строку числа 2: это пары 2 + 3, 2 + 5 и 2 + 8. (Пара 2 + 13 уже была исключена раньше, когда r сдвинулся с 5 на 4.)",
					OptionExplains: []string{
						"",
						"3 + 9, 5 + 9, 8 + 9 это пары столбца r = 4, которые исключил бы ход r -= 1. Но 2 + 9 = 11 < 14, а 5 + 9 = 14 это как раз искомый ответ, убирать столбец 4 нельзя.",
						"Пара 2 + 13 лежала в столбце r = 5 и уже была убрана первым ходом r -= 1 (потому что 2 + 13 = 15 > 14). Текущее окно [0, 4] заканчивается на индексе 4.",
						"Столбец r = 4 нельзя убирать при сумме 11 < 14 (в нём есть ответ 5 + 9 = 14), а пара 9 + 13 уже вышла из окна на первом шаге r -= 1.",
					},
				},
				{
					ID:       "tp1-why-not-r",
					Type:     "code",
					Prompt:   "Что вернёт этот код для отсортированного Array a = [2, 5, 6, 9], target = 14 и какие суммы проверит цикл while?",
					Language: "python",
					Code: `def find_pair(a, target):
    l, r = 0, len(a) - 1
    while l < r:
        s = a[l] + a[r]
        if s == target:
            return [l + 1, r + 1]
        if s < target:
            r -= 1
        else:
            l += 1
    return []`,
					Options: []string{
						"Вернёт [2, 4], проверив суммы 11 и 14",
						"Вернёт [], проверив суммы 11, 8 и 7",
						"Вернёт [], проверив суммы 11 и 8",
						"Вернёт [], проверив суммы 11, 8, 7 и 4",
					},
					Answer:  1,
					Explain: "1. На старте l = 0, r = 3: сумма s = 2 + 9 = 11 меньше 14, но в ветке s < target стоит ошибочный ход r -= 1, и r становится равен 2. 2. Этот первый неверный ход сразу вывел число 9 за границы окна и потерял ответ 5 + 9 = 14. 3. На втором шаге l = 0, r = 2: s = 2 + 6 = 8 < 14, снова r -= 1 (r = 1). 4. На третьем шаге l = 0, r = 1: s = 2 + 5 = 7 < 14, ход r -= 1 делает r = 0. Условие l < r (0 < 0) становится ложным, цикл завершается и возвращает [].",
					OptionExplains: []string{
						"Ответ [2, 4] (сумма 5 + 9 = 14) получился бы при правильном ходе l += 1 в ветке s < target. В этом коде ветки перепутаны, и первый же ход r -= 1 выбрасывает девятку.",
						"",
						"После проверки 2 + 6 = 8 указатель r равен 2, а затем 1. При l = 0 и r = 1 условие while l < r (0 < 1) ещё истинно, поэтому сумма 2 + 5 = 7 тоже будет вычислена.",
						"После третьей проверки (2 + 5 = 7) указатель r уменьшается до 0, и становится l == r == 0. Цикл while l < r останавливается и не вычисляет 2 + 2 = 4.",
					},
				},
				{
					ID:      "tp1-invariant",
					Type:    "short",
					Prompt:  "В отсортированном Array 8 чисел с индексами 0..7. Сейчас указатели Two Pointers стоят на l = 2 и r = 5, сумму a[2] + a[5] ещё не проверяли. Сколько пар индексов (i, j) с условием i < j внутри окна [l, r] ещё могут быть ответом?",
					Answer:  "6",
					Explain: "1. В окне [2, 5] находятся 4 элемента с индексами 2, 3, 4 и 5. 2. Посчитаем все пары (i, j) с условием i < j: с индексом 2 образуются 3 пары (с 3, 4, 5), с индексом 3 образуются 2 пары (с 4, 5), с индексом 4 образуется 1 пара (с 5). 3. Складываем: 3 + 2 + 1 = 6 пар (или по формуле числа пар: 4 · 3 / 2 = 6). Остальные 28 − 6 = 22 пары из всех 8 · 7 / 2 = 28 пар уже исключены прошлыми ходами.",
					CommonMistakes: map[string]string{
						"3":  "3 это только число пар в одной строке l = 2 (или в одном столбце r = 5) окна, то есть r − l = 3. Внутри окна [2, 5] остаются также пары (3, 4), (3, 5) и (4, 5).",
						"4":  "4 это количество чисел в окне [2, 5] (5 − 2 + 1 = 4), а не количество пар индексов (i, j) с i < j.",
						"10": "10 это 4 · 5 / 2: так получилось, если разрешить i == j и посчитать лишние 4 пары вида (i, i). Условие требует строго i < j.",
						"28": "28 это 8 · 7 / 2: все пары исходного Array длины 8. Но по инварианту все пары вне окна [2, 5] уже исключены прошлыми сдвигами указателей.",
					},
					WrongHint: "В окне [2, 5] лежат 4 индекса: 2, 3, 4, 5. Выпишите все пары (i, j) с i < j между ними или примените формулу k · (k − 1) / 2 для k = 4.",
				},
				{
					ID:       "tp1-code-greater",
					Type:     "code",
					Prompt:   "Это попытка решить LeetCode 1679 (число пар с суммой k). Что вернёт этот код на nums = [1, 4, 1], k = 5 и в чём ошибка?",
					Language: "python",
					Code: `nums.sort()
l, r = 0, len(nums) - 1
ops = 0
while l < r:
    s = nums[l] + nums[r]
    if s == k:
        ops += 1
        l += 1
    elif s < k:
        l += 1
    else:
        r -= 1
return ops`,
					Options: []string{
						"Вернёт 1: после Sorting [1, 1, 4] код найдёт одну пару (1, 4) и остановится",
						"Вернёт 2 вместо 1: при s == k не сдвинули r, и число 4 на месте r посчиталось дважды",
						"Вернёт 0: при s == k нужно сдвигать оба указателя, без этого условие не засчитывает пару",
						"Вернёт 2, и это верный ответ: каждая из двух единиц может образовать пару с четвёркой",
					},
					Answer:  1,
					Explain: "1. После nums.sort() получаем [1, 1, 4], l = 0, r = 2. 2. Шаг 1: nums[0] + nums[2] = 1 + 4 = 5 == k. Код делает ops = 1 и сдвигает только l = 1, оставляя r = 2 на четвёрке. 3. Шаг 2: while l < r (1 < 2) ещё истинно, nums[1] + nums[2] = 1 + 4 = 5 == k. Код снова прибавляет ops = 2 и двигает l = 2. 4. На самом деле число 4 уже удалено первой операцией, поэтому верный ответ равен 1; при s == k нужно двигать оба указателя: l += 1 и r -= 1.",
					OptionExplains: []string{
						"Указатель r остался на индексе 2, а после l += 1 имеем l = 1 < r = 2. Поэтому цикл войдёт в следующую итерацию и снова проверит nums[1] + nums[2] = 1 + 4 = 5.",
						"",
						"Строка ops += 1 выполняется при s == k и засчитывает пару на каждой итерации, но из-за отсутствия r -= 1 четвёрка используется повторно.",
						"По условию задачи каждая операция удаляет оба выбранных числа из Array. Одно и то же число nums[2] = 4 нельзя забрать в две разные операции.",
					},
				},
				{
					ID:      "tp1-trace",
					Type:    "short",
					Prompt:  "В отсортированном Array a = [3, 4, 6, 8, 11, 12, 16] ищем пару с суммой target = 17. Сколько сумм вычислит Two Pointers до нахождения ответа, считая последнюю, равную 17?",
					Answer:  "5",
					Explain: "1. На старте l = 0, r = 6: 3 + 16 = 19 > 17, поэтому r -= 1 (r = 5). 2. l = 0, r = 5: 3 + 12 = 15 < 17, поэтому l += 1 (l = 1). 3. l = 1, r = 5: 4 + 12 = 16 < 17, поэтому l += 1 (l = 2). 4. l = 2, r = 5: 6 + 12 = 18 > 17, поэтому r -= 1 (r = 4). 5. l = 2, r = 4: 6 + 11 = 17 == 17, пара найдена. Всего вычислено 5 сумм (и сделано 4 сдвига указателей).",
					CommonMistakes: map[string]string{
						"4":  "4 это количество сдвигов указателей (4 хода), но до первого сдвига была вычислена сумма 3 + 16 = 19, а при последнем совпадении 6 + 11 = 17 сдвиг уже не делается: сумм на 1 больше, то есть 5.",
						"6":  "6 это n − 1, наибольшее возможное число сумм для Array длины 7 в худшем случае, когда ответ находится в самом конце или его нет. Здесь ответ найден раньше.",
						"7":  "7 это длина Array n, а не число проверенных сумм. Даже в худшем случае Two Pointers вычисляет не больше n − 1 = 6 сумм.",
						"21": "21 это 7 · 6 / 2, общее число пар индексов i < j, которые проверил бы Brute Force. Two Pointers пропускает строки и столбцы без ответа.",
					},
					WrongHint: "Проследите шаги от l = 0, r = 6 (3 + 16 = 19): сдвигайте l при сумме меньше 17 и r при сумме больше 17, считая каждое вычисление a[l] + a[r] вплоть до 6 + 11 = 17.",
				},
				{
					ID:       "tp1-boats-loop",
					Type:     "code",
					Prompt:   "В решении LeetCode 881 лодка вмещает до двух человек с суммой весов ≤ limit. Что вернёт этот код на people = [3, 2, 2, 1], limit = 3 и в чём ошибка?",
					Language: "python",
					Code: `def num_boats(people, limit):
    people.sort()
    l, r = 0, len(people) - 1
    boats = 0
    while l < r:
        if people[l] + people[r] <= limit:
            l += 1
        r -= 1
        boats += 1
    return boats`,
					Options: []string{
						"Вернёт 2 вместо 3: при l == r последний человек не садится в лодку, нужно условие while l <= r",
						"Вернёт 3, код верный: когда l == r, всех людей уже перевезли",
						"Вернёт 4: в ветке <= нельзя уменьшать r, иначе один человек посчитается дважды",
						"Вернёт 1: цикл завершится сразу после шага 1 + 3 > 3",
					},
					Answer:  0,
					Explain: "1. После people.sort() получаем [1, 2, 2, 3], l = 0, r = 3. 2. Шаг 1: 1 + 3 = 4 > 3, самый тяжёлый (индекс 3, вес 3) едет один: r = 2, boats = 1. 3. Шаг 2: l = 0, r = 2, 1 + 2 = 3 ≤ 3, едут вместе: l = 1, r = 1, boats = 2. 4. На следующей проверке l < r (1 < 1) ложно, и цикл выходит, возвращая 2. Человек с весом 2 на индексе 1 остался на берегу! В отличие от поиска пары, одному человеку тоже нужна лодка, поэтому нужно условие while l <= r.",
					OptionExplains: []string{
						"",
						"После второго шага l = 1 и r = 1: человек на индексе 1 (вторая двойка) ещё не посажен в лодку, а условие l < r остановило цикл.",
						"Когда l и r садятся в одну лодку, оба индекса должны уйти из окна неперевезённых людей: поэтому r -= 1 после if нужен всегда.",
						"На первом шаге 1 + 3 > 3 не заходит в if (l += 1), но выполняет r -= 1 и boats += 1, поэтому цикл продолжается с l = 0 и r = 2.",
					},
				},
				{
					ID:     "tp1-sort-allowed",
					Type:   "choice",
					Prompt: "Во всех четырёх задачах дан неотсортированный Array nums. В какой задаче НЕЛЬЗЯ сразу вызвать nums.sort() и запустить обычный Two Pointers, не сохраняя исходные индексы?",
					Options: []string{
						"Посчитать наибольшее число непересекающихся пар с суммой k",
						"Найти наименьшее число лодок (до двух человек в лодке с суммой весов ≤ limit)",
						"Найти два числа с суммой target и вернуть их исходные индексы в nums",
						"Проверить, есть ли в nums два разных элемента с суммой target (вернуть True или False)",
					},
					Answer:  2,
					Explain: "1. Вызов nums.sort() переставляет числа местами, поэтому исходные позиции элементов теряются. 2. В задачах на подсчёт числа операций, минимальное число лодок или ответ True/False порядок элементов во входе не входит в ответ: важны только сами значения чисел. 3. Если требуется вернуть исходные индексы пары с суммой target, после nums.sort() индексы уже относятся к отсортированному Array, а не к исходному (нужно либо сортировать пары (значение, индекс), либо использовать Hash Table).",
					OptionExplains: []string{
						"Для подсчёта количества операций (LeetCode 1679) важны только сами значения чисел и сколько их раз можно объединить в пары: изменение порядка элементов не меняет ответ.",
						"Наименьшее число лодок (LeetCode 881) зависит только от весов людей, а не от их номеров во входном списке, поэтому Sorting не меняет ответ.",
						"",
						"Для ответа True или False нужно лишь узнать, существует ли пара: от изменения порядка чисел в Array наличие такой пары не меняется.",
					},
				},
				{
					ID:      "tp1-container",
					Type:    "choice",
					Prompt:  "В задаче Container With Most Water (LeetCode 11) высоты линий h = [2, 7, 5, 6, 3]. Ученик каждый раз двигает указатель у более высокой линии (а при равенстве двигает l). Какую наибольшую площадь найдёт его код?",
					Options: []string{"12", "9", "8", "6"},
					Answer:  2,
					Explain: "1. На старте l = 0, r = 4: площадь min(2, 3) · (4 − 0) = 2 · 4 = 8. Так как h[4] = 3 > h[0] = 2, неверный код двигает более высокую правую линию: r = 3. 2. l = 0, r = 3: min(2, 6) · 3 = 6; так как 6 > 2, снова r = 2. 3. l = 0, r = 2: min(2, 5) · 2 = 4; снова r = 1. 4. l = 0, r = 1: min(2, 7) · 1 = 2; далее r = 0, цикл завершён. Наибольшая из проверенных площадей (8, 6, 4, 2) равна 8 (а оптимальная пара (1, 3) с площадью 12 так и не проверена).",
					OptionExplains: []string{
						"12 это верный ответ для пары (1, 3) с высотами 7 и 6: min(7, 6) · 2 = 12. Но неверный код держит l = 0 (высота 2 меньше каждой правой линии) и никогда не доходит до l = 1.",
						"9 это площадь пары (1, 4) на втором шаге правильного алгоритма, который убирает меньшую высоту 2. Неверный алгоритм сдвинул r вместо l.",
						"",
						"6 это площадь пары (0, 3) на втором шаге неверного кода, но best = max(best, area) сохранит 8 с первого шага (0, 4).",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Задачи LeetCode: Two Pointers", URL: "https://habr.com/ru/articles/964104/", Source: "Хабр"},
				{Title: "Two Pointers: навстречу и в одну сторону", URL: "https://habr.com/ru/articles/1020222/", Source: "Хабр"},
				{Title: "Two Pointers: Two Sum и Sliding Window", URL: "https://usaco.guide/silver/two-pointers", Source: "USACO Guide (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "tp1-table",
					Title: "Two Pointers: 5 сумм и 4 хода среди 21 пары",
					Frames: []sets.FigureFrame{
						{Caption: "l = 0, r = 6: 1 + 16 = 17. Остальные суммы столбца 6 не меньше 17. Следующий ход r -= 1 безопасен. Таблица иллюстрирует пары; алгоритм её не хранит.", Rows: []sets.FigureRow{
							{Label: `i \ j`, Cells: []any{1, 2, 3, 4, 5, 6}},
							{Label: "0", Cells: []any{5, 6, 8, 11, 13, 17}, Marked: []int{5}},
							{Label: "1", Cells: []any{"", 9, 11, 14, 16, 20}},
							{Label: "2", Cells: []any{"", "", 12, 15, 17, 21}},
							{Label: "3", Cells: []any{"", "", "", 17, 19, 23}},
							{Label: "4", Cells: []any{"", "", "", "", 22, 26}},
							{Label: "5", Cells: []any{"", "", "", "", "", 28}},
							{Label: "Сумм вычислено", Cells: []any{1}},
							{Label: "Ходов сделано", Cells: []any{0}},
							{Label: "Всего пар", Cells: []any{21}},
						}},
						{Caption: "l = 0, r = 5: 1 + 12 = 13. Остальные суммы строки 0 в окне не больше 13. Следующий ход l += 1 уберёт строку без ответа.", Rows: []sets.FigureRow{
							{Label: `i \ j`, Cells: []any{1, 2, 3, 4, 5, 6}, Dimmed: []int{5}},
							{Label: "0", Cells: []any{5, 6, 8, 11, 13, 17}, Marked: []int{4}, Dimmed: []int{5}},
							{Label: "1", Cells: []any{"", 9, 11, 14, 16, 20}, Dimmed: []int{5}},
							{Label: "2", Cells: []any{"", "", 12, 15, 17, 21}, Dimmed: []int{5}},
							{Label: "3", Cells: []any{"", "", "", 17, 19, 23}, Dimmed: []int{5}},
							{Label: "4", Cells: []any{"", "", "", "", 22, 26}, Dimmed: []int{5}},
							{Label: "5", Cells: []any{"", "", "", "", "", 28}, Dimmed: []int{5}},
							{Label: "Сумм вычислено", Cells: []any{2}},
							{Label: "Ходов сделано", Cells: []any{1}},
							{Label: "Всего пар", Cells: []any{21}},
						}},
						{Caption: "l = 1, r = 5: 4 + 12 = 16. Остальные суммы столбца 5 в окне не меньше 16. Следующий ход r -= 1 уберёт его.", Rows: []sets.FigureRow{
							{Label: `i \ j`, Cells: []any{1, 2, 3, 4, 5, 6}, Dimmed: []int{5}},
							{Label: "0", Cells: []any{5, 6, 8, 11, 13, 17}, Dimmed: []int{0, 1, 2, 3, 4, 5}},
							{Label: "1", Cells: []any{"", 9, 11, 14, 16, 20}, Marked: []int{4}, Dimmed: []int{5}},
							{Label: "2", Cells: []any{"", "", 12, 15, 17, 21}, Dimmed: []int{5}},
							{Label: "3", Cells: []any{"", "", "", 17, 19, 23}, Dimmed: []int{5}},
							{Label: "4", Cells: []any{"", "", "", "", 22, 26}, Dimmed: []int{5}},
							{Label: "5", Cells: []any{"", "", "", "", "", 28}, Dimmed: []int{5}},
							{Label: "Сумм вычислено", Cells: []any{3}},
							{Label: "Ходов сделано", Cells: []any{2}},
							{Label: "Всего пар", Cells: []any{21}},
						}},
						{Caption: "l = 1, r = 4: 4 + 10 = 14. Остальные суммы строки 1 в окне не больше 14. Следующий ход l += 1 уберёт её.", Rows: []sets.FigureRow{
							{Label: `i \ j`, Cells: []any{1, 2, 3, 4, 5, 6}, Dimmed: []int{4, 5}},
							{Label: "0", Cells: []any{5, 6, 8, 11, 13, 17}, Dimmed: []int{0, 1, 2, 3, 4, 5}},
							{Label: "1", Cells: []any{"", 9, 11, 14, 16, 20}, Marked: []int{3}, Dimmed: []int{4, 5}},
							{Label: "2", Cells: []any{"", "", 12, 15, 17, 21}, Dimmed: []int{4, 5}},
							{Label: "3", Cells: []any{"", "", "", 17, 19, 23}, Dimmed: []int{4, 5}},
							{Label: "4", Cells: []any{"", "", "", "", 22, 26}, Dimmed: []int{4, 5}},
							{Label: "5", Cells: []any{"", "", "", "", "", 28}, Dimmed: []int{4, 5}},
							{Label: "Сумм вычислено", Cells: []any{4}},
							{Label: "Ходов сделано", Cells: []any{3}},
							{Label: "Всего пар", Cells: []any{21}},
						}},
						{Caption: "l = 2, r = 4: 5 + 10 = 15. Получились 5 сумм и 4 хода. Ещё 14 пар исключены без вычисления, 2 не потребовались после успеха.", Rows: []sets.FigureRow{
							{Label: `i \ j`, Cells: []any{1, 2, 3, 4, 5, 6}, Dimmed: []int{4, 5}},
							{Label: "0", Cells: []any{5, 6, 8, 11, 13, 17}, Dimmed: []int{0, 1, 2, 3, 4, 5}},
							{Label: "1", Cells: []any{"", 9, 11, 14, 16, 20}, Dimmed: []int{0, 1, 2, 3, 4, 5}},
							{Label: "2", Cells: []any{"", "", 12, 15, 17, 21}, Marked: []int{3}, Dimmed: []int{4, 5}},
							{Label: "3", Cells: []any{"", "", "", 17, 19, 23}, Dimmed: []int{4, 5}},
							{Label: "4", Cells: []any{"", "", "", "", 22, 26}, Dimmed: []int{4, 5}},
							{Label: "5", Cells: []any{"", "", "", "", "", 28}, Dimmed: []int{4, 5}},
							{Label: "Сумм вычислено", Cells: []any{5}},
							{Label: "Ходов сделано", Cells: []any{4}},
							{Label: "Всего пар", Cells: []any{21}},
						}},
					},
				},
				{
					ID:    "tp1-window",
					Title: "Two Pointers: окно [l, r] на каждом шаге",
					Frames: []sets.FigureFrame{
						{Caption: "Окно содержит весь Array. 1 + 16 = 17; любая другая пара с 16 внутри окна даёт не меньше 17. Следующий ход r -= 1.", Rows: []sets.FigureRow{
							{Label: "Array, n = 7", Cells: []any{1, 4, 5, 7, 10, 12, 16}, Marked: []int{0, 6}, Pointers: &sets.Pointers{{Name: "l", Cell: 0}, {Name: "r", Cell: 6}}, Window: &[2]int{0, 6}},
							{Label: "Сумм вычислено", Cells: []any{1}},
							{Label: "Ходов сделано", Cells: []any{0}},
						}},
						{Caption: "1 + 12 = 13; любая другая пара с 1 внутри окна даёт не больше 13. Следующий ход l += 1.", Rows: []sets.FigureRow{
							{Label: "Array, n = 7", Cells: []any{1, 4, 5, 7, 10, 12, 16}, Marked: []int{0, 5}, Dimmed: []int{6}, Pointers: &sets.Pointers{{Name: "l", Cell: 0}, {Name: "r", Cell: 5}}, Window: &[2]int{0, 5}},
							{Label: "Сумм вычислено", Cells: []any{2}},
							{Label: "Ходов сделано", Cells: []any{1}},
						}},
						{Caption: "4 + 12 = 16; любая другая пара окна с 12 даёт не меньше 16. Следующий ход r -= 1.", Rows: []sets.FigureRow{
							{Label: "Array, n = 7", Cells: []any{1, 4, 5, 7, 10, 12, 16}, Marked: []int{1, 5}, Dimmed: []int{0, 6}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 5}}, Window: &[2]int{1, 5}},
							{Label: "Сумм вычислено", Cells: []any{3}},
							{Label: "Ходов сделано", Cells: []any{2}},
						}},
						{Caption: "4 + 10 = 14; любая другая пара окна с 4 даёт не больше 14. Следующий ход l += 1.", Rows: []sets.FigureRow{
							{Label: "Array, n = 7", Cells: []any{1, 4, 5, 7, 10, 12, 16}, Marked: []int{1, 4}, Dimmed: []int{0, 5, 6}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 4}}, Window: &[2]int{1, 4}},
							{Label: "Сумм вычислено", Cells: []any{4}},
							{Label: "Ходов сделано", Cells: []any{3}},
						}},
						{Caption: "5 + 10 = 15: ответ [3,5] с единицы. Проверены 5 сумм из 21 возможной, сделаны 4 хода.", Rows: []sets.FigureRow{
							{Label: "Array, n = 7", Cells: []any{1, 4, 5, 7, 10, 12, 16}, Marked: []int{2, 4}, Dimmed: []int{0, 1, 5, 6}, Pointers: &sets.Pointers{{Name: "l", Cell: 2}, {Name: "r", Cell: 4}}, Window: &[2]int{2, 4}},
							{Label: "Сумм вычислено", Cells: []any{5}},
							{Label: "Ходов сделано", Cells: []any{4}},
						}},
					},
				},
			},
		},
		{
			Title:         "Читатель и писатель",
			Summary:       "Указатели read и write идут в одну сторону и меняют Array на месте. Вы доказываете write ≤ read и сохранение порядка, а Dutch National Flag раскладывает 0, 1 и 2 за один проход.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}},
			Lesson:        lesson2,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/remove-duplicates-from-sorted-array/",
					Number:     number(26),
					Title:      "Remove Duplicates from Sorted Array",
					Difficulty: "easy",
					Topics:     []string{"Array", "Two Pointers"},
					Note:       "n - длина отсортированного Array, k - число разных значений; числа ограниченного размера. Сравнивайте с nums[write − 1]: повтор равен последнему оставленному числу. Время: n − 1 сравнений и k − 1 записей, O(n). Память: O(1) дополнительной, ответ в первых k ячейках входа.",
					Statement: `<p>Дан Array целых чисел <code>nums</code>, который <strong>отсортирован по неубыванию</strong> (каждое следующее число не меньше предыдущего). Удалите повторы <strong>на месте</strong> (in-place), чтобы каждое число встречалось только <strong>один раз</strong>. <strong>Порядок</strong> элементов должен остаться <strong>тем же</strong>.</p><p>Пусть <code>k</code> это количество разных чисел в <code>nums</code>. После удаления повторов верните <code>k</code>.</p><p>Первые <code>k</code> элементов <code>nums</code> должны содержать разные числа в отсортированном порядке. Элементы после индекса <code>k - 1</code> не важны.</p><p><strong>Как проверяют решение.</strong> Проверяющая программа делает так:</p><ol><li>Вызывает ваш метод: <code>k = removeDuplicates(nums)</code>.</li><li>Проверяет, что <code>k</code> равно длине правильного ответа <code>expectedNums</code>.</li><li>Проверяет, что <code>nums[i] == expectedNums[i]</code> для каждого <code>i</code> от <code>0</code> до <code>k - 1</code>.</li></ol><p>Если все проверки прошли, решение <strong>принято</strong>.</p><p>Метод класса <code>Solution</code>: <code>def removeDuplicates(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,1,2]
<strong>Выход:</strong> 2, nums = [1,2,_]
<strong>Пояснение:</strong> Метод должен вернуть k = 2, и первые два элемента nums должны быть 1 и 2.
Что лежит после первых k элементов, не важно (поэтому там стоят подчёркивания).</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [0,0,1,1,1,2,2,3,3,4]
<strong>Выход:</strong> 5, nums = [0,1,2,3,4,_,_,_,_,_]
<strong>Пояснение:</strong> Метод должен вернуть k = 5, и первые пять элементов nums должны быть 0, 1, 2, 3 и 4.
Что лежит после первых k элементов, не важно (поэтому там стоят подчёркивания).</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 3 · 10<sup>4</sup></code></li><li><code>-100 ≤ nums[i] ≤ 100</code></li><li><code>nums</code> отсортирован по неубыванию</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "removeDuplicates", Check: "prefix"}, Cases: []sets.TestCase{
						{Input: "[[1,1,2]]", Expected: text("[1,2]")},
						{Input: "[[0,0,1,1,1,2,2,3,3,4]]", Expected: text("[0,1,2,3,4]")},
						{Input: "[[7]]", Expected: text("[7]")},
						{Input: "[[-100,-100,-100]]", Expected: text("[-100]")},
						{Input: "[[-3,-1,0,2]]", Expected: text("[-3,-1,0,2]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/remove-element/",
					Number:     number(27),
					Title:      "Remove Element",
					Difficulty: "easy",
					Topics:     []string{"Array", "Two Pointers"},
					Note:       "n - длина Array, k - число элементов, не равных val; сравнение чисел стоит O(1). Время: n проверок и k записей, O(n). Память: O(1) дополнительной, ответ в первых k входных ячейках. Повторные удаления из середины list делают до n(n − 1)/2 сдвигов, O(n²) времени.",
					Statement: `<p>Дан Array целых чисел <code>nums</code> и целое число <code>val</code>. Удалите все вхождения <code>val</code> из <code>nums</code> <strong>на месте</strong> (in-place). Порядок элементов можно менять. Затем верните <em>количество элементов</em> <code>nums</code><em>, которые не равны</em> <code>val</code>.</p><p>Пусть <code>k</code> это количество элементов <code>nums</code>, которые не равны <code>val</code>. Чтобы решение приняли, сделайте так:</p><ul><li>Измените Array <code>nums</code> так, чтобы в первых <code>k</code> элементах лежали элементы, которые не равны <code>val</code>. Остальные элементы <code>nums</code> и размер <code>nums</code> не важны.</li><li>Верните <code>k</code>.</li></ul><p><strong>Как проверяют решение.</strong> Проверяющая программа делает так:</p><ol><li>Вызывает ваш метод: <code>k = removeElement(nums, val)</code>.</li><li>Проверяет, что <code>k</code> равно длине правильного ответа <code>expectedNums</code>. В <code>expectedNums</code> нет значений <code>val</code>, и он отсортирован.</li><li>Применяет Sorting к первым <code>k</code> элементам <code>nums</code>.</li><li>Проверяет, что <code>nums[i] == expectedNums[i]</code> для каждого <code>i</code> от <code>0</code> до <code>k - 1</code>.</li></ol><p>Если все проверки прошли, решение <strong>принято</strong>.</p><p>Метод класса <code>Solution</code>: <code>def removeElement(self, nums: list[int], val: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [3,2,2,3], val = 3
<strong>Выход:</strong> 2, nums = [2,2,_,_]
<strong>Пояснение:</strong> Метод должен вернуть k = 2, и первые два элемента nums должны быть равны 2.
Что лежит после первых k элементов, не важно (поэтому там стоят подчёркивания).</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [0,1,2,2,3,0,4,2], val = 2
<strong>Выход:</strong> 5, nums = [0,1,4,0,3,_,_,_]
<strong>Пояснение:</strong> Метод должен вернуть k = 5, и в первых пяти элементах nums должны лежать 0, 0, 1, 3 и 4.
Эти пять элементов могут идти в любом порядке.
Что лежит после первых k элементов, не важно (поэтому там стоят подчёркивания).</pre><h3>Ограничения</h3><ul><li><code>0 ≤ nums.length ≤ 100</code></li><li><code>0 ≤ nums[i] ≤ 50</code></li><li><code>0 ≤ val ≤ 100</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "removeElement", Check: "prefix", Order: "any"}, Cases: []sets.TestCase{
						{Input: "[[3,2,2,3],3]", Expected: text("[2,2]")},
						{Input: "[[0,1,2,2,3,0,4,2],2]", Expected: text("[0,0,1,3,4]")},
						{Input: "[[],0]", Expected: text("[]")},
						{Input: "[[1],1]", Expected: text("[]")},
						{Input: "[[4,5],3]", Expected: text("[4,5]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/move-zeroes/",
					Number:     number(283),
					Title:      "Move Zeroes",
					Difficulty: "easy",
					Topics:     []string{"Array", "Two Pointers"},
					Note:       "n - длина Array, k - число ненулевых элементов; числа ограниченного размера. Время: n проверок и k обменов, O(n). Память: O(1) дополнительной, результат остаётся во входном Array.",
					Statement: `<p>Дан Array целых чисел <code>nums</code>. Переместите все <code>0</code> в конец Array. Порядок ненулевых элементов должен остаться прежним.</p><p><strong>Обратите внимание:</strong> это нужно сделать на месте, без копии Array. Метод ничего не возвращает. В примерах «Выход» показывает <code>nums</code> после вызова.</p><p>Метод класса <code>Solution</code>: <code>def moveZeroes(self, nums: list[int]) -&gt; None</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [0,1,0,3,12]
<strong>Выход:</strong> [1,3,12,0,0]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [0]
<strong>Выход:</strong> [0]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>4</sup></code></li><li><code>-2<sup>31</sup> ≤ nums[i] ≤ 2<sup>31</sup> - 1</code></li></ul><p><strong>Дополнительный вопрос:</strong> Можете ли вы сделать как можно меньше операций?</p>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "moveZeroes", Check: "arg0"}, Cases: []sets.TestCase{
						{Input: "[[0,1,0,3,12]]", Expected: text("[1,3,12,0,0]")},
						{Input: "[[0]]", Expected: text("[0]")},
						{Input: "[[1,2,3]]", Expected: text("[1,2,3]")},
						{Input: "[[0,0,1]]", Expected: text("[1,0,0]")},
						{Input: "[[-1,0,0,-2147483648,2147483647]]", Expected: text("[-1,-2147483648,2147483647,0,0]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/remove-duplicates-from-sorted-array-ii/",
					Number:     number(80),
					Title:      "Remove Duplicates from Sorted Array II",
					Difficulty: "medium",
					Topics:     []string{"Array", "Two Pointers"},
					Note:       "n - длина отсортированного Array, k - длина ответа; сравнение чисел стоит O(1). Пока write < 2, число оставляйте, затем сравнивайте с nums[write − 2], а не с nums[read − 2]: ячейку read − 2 код мог уже переписать. Время: n проверок и k записей, O(n). Память: O(1) дополнительной; первые k входных ячеек содержат ответ.",
					Statement: `<p>Дан Array целых чисел <code>nums</code>, который <strong>отсортирован по неубыванию</strong> (каждое следующее число не меньше предыдущего). Удалите часть повторов <strong>на месте</strong> (in-place), чтобы каждое число встречалось <strong>не больше двух раз</strong>. <strong>Порядок</strong> элементов должен остаться <strong>тем же</strong>.</p><p>В некоторых языках длину Array менять нельзя. Поэтому результат должен лежать в <strong>первой части</strong> Array <code>nums</code>. Точнее: если после удаления повторов осталось <code>k</code> элементов, то первые <code>k</code> элементов <code>nums</code> должны содержать итоговый результат. Что лежит после первых <code>k</code> элементов, не важно.</p><p>Поместите итоговый результат в первые <code>k</code> ячеек <code>nums</code> и верните <code>k</code>.</p><p><strong>Не</strong> создавайте другой Array. Меняйте входной Array <strong>на месте</strong> и используйте O(1) дополнительной памяти.</p><p><strong>Как проверяют решение.</strong> Проверяющая программа делает так:</p><ol><li>Вызывает ваш метод: <code>k = removeDuplicates(nums)</code>.</li><li>Проверяет, что <code>k</code> равно длине правильного ответа <code>expectedNums</code>.</li><li>Проверяет, что <code>nums[i] == expectedNums[i]</code> для каждого <code>i</code> от <code>0</code> до <code>k - 1</code>.</li></ol><p>Если все проверки прошли, решение <strong>принято</strong>.</p><p>Метод класса <code>Solution</code>: <code>def removeDuplicates(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,1,1,2,2,3]
<strong>Выход:</strong> 5, nums = [1,1,2,2,3,_]
<strong>Пояснение:</strong> Метод должен вернуть k = 5, и первые пять элементов nums должны быть 1, 1, 2, 2 и 3.
Что лежит после первых k элементов, не важно (поэтому там стоят подчёркивания).</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [0,0,1,1,1,1,2,3,3]
<strong>Выход:</strong> 7, nums = [0,0,1,1,2,3,3,_,_]
<strong>Пояснение:</strong> Метод должен вернуть k = 7, и первые семь элементов nums должны быть 0, 0, 1, 1, 2, 3 и 3.
Что лежит после первых k элементов, не важно (поэтому там стоят подчёркивания).</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 3 · 10<sup>4</sup></code></li><li><code>-10<sup>4</sup> ≤ nums[i] ≤ 10<sup>4</sup></code></li><li><code>nums</code> отсортирован по неубыванию</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "removeDuplicates", Check: "prefix"}, Cases: []sets.TestCase{
						{Input: "[[1,1,1,2,2,3]]", Expected: text("[1,1,2,2,3]")},
						{Input: "[[0,0,1,1,1,1,2,3,3]]", Expected: text("[0,0,1,1,2,3,3]")},
						{Input: "[[5]]", Expected: text("[5]")},
						{Input: "[[1,1]]", Expected: text("[1,1]")},
						{Input: "[[-2,-2,-2,-2,0,1,1,1]]", Expected: text("[-2,-2,0,1,1]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/sort-colors/",
					Number:     number(75),
					Title:      "Sort Colors",
					Difficulty: "medium",
					Topics:     []string{"Array", "Two Pointers", "Sorting"},
					Note:       "n - длина Array со значениями 0, 1, 2. Dutch National Flag: mid и high ограничивают неизвестную часть [mid, high], а нули лежат в [0, low). Время: она сокращается на 1 в каждой из n итераций, O(n). Память: O(1) дополнительной, результат во входном Array.",
					Statement: `<p>Дан Array <code>nums</code> из <code>n</code> предметов. Каждый предмет красный, белый или синий. Расставьте их <strong>на месте</strong> (in-place) так, чтобы предметы одного цвета шли подряд, а цвета шли в порядке: красный, белый, синий.</p><p>Цвета обозначены целыми числами: 0 это красный, 1 это белый, 2 это синий.</p><p>Решите задачу без библиотечной функции Sorting. Метод ничего не возвращает. В примерах «Выход» показывает <code>nums</code> после вызова.</p><p>Метод класса <code>Solution</code>: <code>def sortColors(self, nums: list[int]) -&gt; None</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [2,0,2,1,1,0]
<strong>Выход:</strong> [0,0,1,1,2,2]
<strong>Пояснение:</strong> В Array два 0, две 1 и две 2. После Sorting на месте сначала идут все 0, потом все 1, потом все 2.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [2,0,1]
<strong>Выход:</strong> [0,1,2]
<strong>Пояснение:</strong> В Array по одному 0, 1 и 2. После Sorting на месте они идут в порядке 0, 1, 2.</pre><h3>Ограничения</h3><ul><li><code>n == nums.length</code></li><li><code>1 ≤ n ≤ 300</code></li><li><code>nums[i]</code> равно <code>0</code>, <code>1</code> или <code>2</code></li></ul><p><strong>Дополнительный вопрос:</strong> Можете ли вы придумать алгоритм, который делает один проход по Array и использует только постоянную дополнительную память?</p>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "sortColors", Check: "arg0"}, Cases: []sets.TestCase{
						{Input: "[[2,0,2,1,1,0]]", Expected: text("[0,0,1,1,2,2]")},
						{Input: "[[2,0,1]]", Expected: text("[0,1,2]")},
						{Input: "[[1]]", Expected: text("[1]")},
						{Input: "[[2,2,2]]", Expected: text("[2,2,2]")},
						{Input: "[[1,0]]", Expected: text("[0,1]")},
						{Input: "[[2,1,0,0,1,2,1]]", Expected: text("[0,0,1,1,1,2,2]")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:      "tp2-zones",
					Type:    "choice",
					Prompt:  "LeetCode 27, val = 2, nums = [2, 5, 2, 7, 9], в начале write = 0. Обработаны шаги read = 0, 1, 2, 3, сейчас начнётся шаг read = 4. Что лежит между write и read, то есть в nums[write:read]?",
					Options: []string{"[2, 2]", "[5, 7]", "[2]", "[2, 7]"},
					Answer:  3,
					Explain: "1. read = 0: nums[0] == 2 (пропуск), write = 0, nums = [2, 5, 2, 7, 9]. 2. read = 1: nums[1] = 5 != 2, пишем в ячейку 0, write = 1, nums = [5, 5, 2, 7, 9]. 3. read = 2: nums[2] == 2 (пропуск), write = 1. 4. read = 3: nums[3] = 7 != 2, пишем в ячейку 1, write = 2, nums = [5, 7, 2, 7, 9]. 5. Сейчас write = 2, read = 4: слева в [0:2] лежит готовый ответ [5, 7], а между write и read (ячейки nums[2:4]) лежит мусор из уже прочитанных элементов: 2 и старая копия 7, то есть [2, 7].",
					OptionExplains: []string{
						"[2, 2] это значения, которые пропустили во входном Array, но ячейку 3 никто не затирал: в ней осталась старая семёрка после переноса на место 1.",
						"[5, 7] это готовый ответ в начале Array (ячейки nums[0:write]), а не зона мусора между write и read.",
						"[2] это только один элемент на позиции 2, но write = 2, а read = 4: диапазон nums[2:4] содержит две ячейки (индексы 2 и 3).",
						"",
					},
				},
				{
					ID:       "tp2-no-overtake",
					Type:     "code",
					Prompt:   "В задаче LeetCode 27 порядок оставшихся элементов не важен. Ученик решил писать нужные элементы с конца Array (write -= 1), пока read идёт слева направо. Каким станет nums = [5, 6, 7] при val = 0?",
					Language: "python",
					Code: `write = len(nums) - 1
for read in range(len(nums)):
    if nums[read] != val:
        nums[write] = nums[read]
        write -= 1`,
					Options: []string{"[7, 6, 5]", "[5, 6, 7]", "[5, 6, 5]", "[7, 6, 7]"},
					Answer:  2,
					Explain: "1. На старте write = 2, nums = [5, 6, 7]. 2. read = 0: nums[0] = 5 != 0, код пишет 5 в ячейку write = 2, затирая непрочитанную 7, и ставит write = 1. Теперь nums = [5, 6, 5]. 3. read = 1: nums[1] = 6 != 0, пишет 6 в ячейку 1 (в себя), write = 0. 4. read = 2: код читает nums[2], где уже лежит 5, и пишет 5 в ячейку 0. Итог: [5, 6, 5]. Чтобы запись не портила непрочитанные данные, нужно условие write ≤ read.",
					OptionExplains: []string{
						"[7, 6, 5] получилось бы, если бы чтение брало исходные значения [5, 6, 7] без перезаписи на месте. Но при read = 0 запись в nums[2] уничтожила число 7.",
						"Запись меняет Array на месте: уже на первом шаге nums[2] становится равен 5, а не остаётся прежней семёркой.",
						"",
						"Число 7 потерялось уже на первом шаге (read = 0), когда в nums[2] записали 5; взяться в ячейке 0 ему неоткуда.",
					},
				},
				{
					ID:       "tp2-what-changes",
					Type:     "code",
					Prompt:   "Для Move Zeroes (LeetCode 283) в шаблон читателя и писателя подставили условие «число не равно 0» без обменов. Что окажется в nums после цикла для nums = [0, 1, 0, 3]?",
					Language: "python",
					Code: `write = 0
for read in range(len(nums)):
    if nums[read] != 0:
        nums[write] = nums[read]
        write += 1`,
					Options: []string{"[1, 3, 0, 3]", "[1, 3, 0, 0]", "[1, 3]", "[0, 1, 3, 0]"},
					Answer:  0,
					Explain: "1. read = 0: 0 == 0, пропуск (write = 0). 2. read = 1: 1 != 0, пишем 1 в ячейку 0, write = 1, nums = [1, 1, 0, 3]. 3. read = 2: 0 == 0, пропуск (write = 1). 4. read = 3: 3 != 0, пишем 3 в ячейку 1, write = 2, nums = [1, 3, 0, 3]. 5. Хвост nums[2:4] никто не занулял, поэтому старая тройка осталась на месте 3. Для 283 нужно либо заполнить хвост от write до конца нулями, либо менять nums[write] и nums[read] местами.",
					OptionExplains: []string{
						"",
						"Код только копирует ненулевые числа в начало Array, но не ставит нули в ячейки от write до конца: старая тройка в nums[3] остаётся нетронутой.",
						"Присваивание nums[write] = nums[read] не удаляет элементы и не меняет длину list: длина остаётся равной 4.",
						"Первый ноль пропускается и затирается единицей в ячейке 0, а тройка попадает в ячейку 1; сдвига всего списка вправо код не делает.",
					},
				},
				{
					ID:       "tp2-dnf-two-step",
					Type:     "code",
					Prompt:   "Это попытка решить Sort Colors (LeetCode 75, Dutch National Flag). Что окажется в nums = [1, 2, 0] после цикла?",
					Language: "python",
					Code: `low, mid, high = 0, 0, len(nums) - 1
while mid <= high:
    if nums[mid] == 0:
        nums[low], nums[mid] = nums[mid], nums[low]
        low += 1
        mid += 1
    elif nums[mid] == 1:
        mid += 1
    else:
        nums[mid], nums[high] = nums[high], nums[mid]
        high -= 1
        mid += 1`,
					Options: []string{"[0, 1, 2]", "[1, 0, 2]", "[2, 0, 1]", "[1, 2, 0]"},
					Answer:  1,
					Explain: "1. На старте low = 0, mid = 0, high = 2, nums = [1, 2, 0]. 2. Шаг 1: nums[0] == 1, сдвигаем mid = 1 (low = 0, high = 2). 3. Шаг 2: nums[1] == 2. Код меняет nums[1] и nums[2] местами: nums = [1, 0, 2], уменьшает high = 1, но в ветке else ошибочно стоит mid += 1, поэтому mid = 2. 4. Проверка while mid <= high (2 <= 1) ложна, цикл выходит с неверным [1, 0, 2]. Число 0 пришло из непроверенной зоны справа (high), поэтому в ветке == 2 указатель mid должен оставаться на месте.",
					OptionExplains: []string{
						"[0, 1, 2] получилось бы без лишнего mid += 1 в ветке else: тогда на следующем шаге mid = 1 проверил бы пришедший 0 и обменял бы его с low = 0.",
						"",
						"На втором шаге (mid = 1) двойка уходит в конец к high = 2, поэтому в nums[2] точно стоит 2.",
						"Цикл заходит на шаг 1 (mid = 0, видит 1) и на шаг 2 (mid = 1, видит 2 и меняет его с nums[2] = 0), поэтому Array меняется.",
					},
				},
				{
					ID:       "tp2-code-dedup",
					Type:     "code",
					Prompt:   "Это попытка решить LeetCode 26 (убрать повторы из отсортированного Array на месте). Что вернёт этот код и что будет лежать в первых k ячейках для nums = [1, 2, 3]?",
					Language: "python",
					Code: `write = 1
for read in range(1, len(nums)):
    if nums[read] != nums[write]:
        nums[write] = nums[read]
        write += 1
return write`,
					Options: []string{
						"k = 3, в начале [1, 2, 3]",
						"k = 2, в начале [1, 2]",
						"k = 2, в начале [1, 3]",
						"k = 1, в начале [1]",
					},
					Answer:  2,
					Explain: "1. На старте write = 1, в готовой части [0:1] лежит [1]. 2. Шаг read = 1: условие сравнивает nums[1] != nums[1] (то есть 2 != 2, ложь), поэтому число 2 пропущено, write остаётся 1. 3. Шаг read = 2: сравнивает nums[2] != nums[1] (то есть 3 != 2, истина), пишет 3 в ячейку write = 1 и ставит write = 2. 4. Возвращается k = 2 и [1, 3] в начале. Сравнивать нужно с nums[write − 1], последним оставленным числом.",
					OptionExplains: []string{
						"k = 3 и [1, 2, 3] получилось бы при правильном сравнении с nums[write − 1]. Из-за ошибки nums[write] на шаге read = 1 двойка сравнивается сама с собой и теряется.",
						"Хотя при read = 1 двойка не перезаписана и на месте 1 ещё лежит 2, при read = 2 число 3 записывается именно в ячейку write = 1 и затирает 2.",
						"",
						"При read = 2 указатель write ещё равен 1, а read = 2: числа nums[2] = 3 и nums[1] = 2 различны, поэтому 3 записывается в ячейку 1.",
					},
				},
				{
					ID:       "tp2-dedup2-read",
					Type:     "code",
					Prompt:   "В задаче LeetCode 80 каждое число можно оставить не больше двух раз. Что вернёт этот код и что окажется в первых k ячейках для nums = [1, 1, 1, 2, 2, 3]?",
					Language: "python",
					Code: `write = 0
for read in range(len(nums)):
    if write < 2 or nums[read] != nums[read - 2]:
        nums[write] = nums[read]
        write += 1
return write`,
					Options: []string{
						"k = 5, в начале [1, 1, 2, 2, 3]",
						"k = 4, в начале [1, 1, 2, 3]",
						"k = 3, в начале [1, 2, 3]",
						"k = 6, в начале [1, 1, 1, 2, 2, 3]",
					},
					Answer:  1,
					Explain: "1. read = 0 и read = 1: write < 2, обе единицы остаются, write = 2. 2. read = 2: nums[2] = 1 равно nums[0] = 1, пропуск (write = 2). 3. read = 3: nums[3] = 2 != nums[1] = 1, пишем 2 в ячейку 2, write = 3, теперь nums = [1, 1, 2, 2, 2, 3]. 4. read = 4: условие по ошибке смотрит в nums[read − 2] = nums[2], где уже лежит новая 2 вместо старой 1! Видит 2 == 2 и пропускает вторую двойку. 5. read = 5: 3 != nums[3] = 2, пишем 3 в ячейку 3, write = 4. Итог: k = 4, [1, 1, 2, 3]. Правильно сравнивать с nums[write − 2], в готовой части.",
					OptionExplains: []string{
						"k = 5 и [1, 1, 2, 2, 3] это верный ответ для кода с nums[write − 2]. При использовании nums[read − 2] на шаге read = 4 проверяется уже перезаписанная ячейка nums[2] = 2.",
						"",
						"Первые две единицы проходят проверку write < 2 без сравнения, поэтому минимум две единицы [1, 1] точно останутся.",
						"Третья единица при read = 2 равна nums[0] = 1 и пропускается, а при read = 4 пропускается и вторая двойка.",
					},
				},
				{
					ID:      "tp2-self-write",
					Type:    "short",
					Prompt:  "Шаблон Two Pointers (write = 0) с условием nums[read] != 0 запускают на nums = [1, 2, 0, 3, 4]. Сколько раз строка nums[write] = nums[read] запишет число в ту же ячейку, то есть при write == read?",
					Answer:  "2",
					Explain: "1. read = 0: write = 0 (write == read), пишем 1 в ячейку 0, write = 1. 2. read = 1: write = 1 (write == read), пишем 2 в ячейку 1, write = 2. 3. read = 2: nums[2] == 0, пропуск (write = 2), теперь read − write после шага становится 1. 4. Дальше разность read − write не уменьшается, поэтому при read = 3 (write = 2) и read = 4 (write = 3) запись идёт строго левее текущей ячейки. Итого ровно 2 записи в ту же ячейку.",
					CommonMistakes: map[string]string{
						"4": "4 это общее число записей (для 1, 2, 3, 4). Но 3 и 4 записываются уже в ячейки 2 и 3 (при write < read), а не в свои прежние места.",
						"5": "5 это длина Array, но ноль вообще не записывается, а 3 и 4 меняют свои индексы.",
						"1": "Оба числа 1 и 2 до первого нуля (при read = 0 и read = 1) записываются при write == read, а не одно из них.",
						"0": "До первого пропущенного нуля read и write растут синхронно с нуля, поэтому первые элементы пишутся в те же ячейки.",
					},
					WrongHint: "Проследите пары (read, write) перед каждой записью: до первого нуля write == read, а после пропуска нуля write всегда отстаёт от read.",
				},
			},
			Links: []sets.Link{
				{Title: "Two Pointers: краткий конспект", URL: "https://server.179.ru/wiki/files/global/two_pointers.pdf", Source: "Школа 179"},
				{Title: "Подходы к алгоритмическим задачам: Two Pointers", URL: "https://habr.com/ru/companies/avito/articles/806711/", Source: "Хабр"},
				{Title: "Two Pointers в Array: быстрый и медленный указатели", URL: "https://labuladong.online/en/algo/essential-technique/array-two-pointers-summary/", Source: "labuladong (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "tp2-dedup",
					Title: "LeetCode 26: 4 сравнения, 2 записи",
					Frames: []sets.FigureFrame{
						{Caption: "После read = 1: число 1 совпало с первым оставленным. Повтор пропущен, write = 1. Счётчики показывают выполненные сравнения и записи, а не номер кадра.", Rows: []sets.FigureRow{
							{Label: "Array, n = 5", Cells: []any{1, 1, 2, 3, 3}, Marked: []int{0, 1}, Pointers: &sets.Pointers{{Name: "write", Cell: 1}, {Name: "read", Cell: 1}}, Window: &[2]int{0, 0}},
							{Label: "Сравнений чисел", Cells: []any{1}},
							{Label: "Записей в Array", Cells: []any{0}},
						}},
						{Caption: "После read = 2: число 2 отличается от последнего оставленного 1. Число 2 записано в ячейку 1; write = 2.", Rows: []sets.FigureRow{
							{Label: "Array, n = 5", Cells: []any{1, 2, 2, 3, 3}, Marked: []int{1, 2}, Pointers: &sets.Pointers{{Name: "write", Cell: 2}, {Name: "read", Cell: 2}}, Window: &[2]int{0, 1}},
							{Label: "Сравнений чисел", Cells: []any{2}},
							{Label: "Записей в Array", Cells: []any{1}},
						}},
						{Caption: "После read = 3: число 3 отличается от последнего оставленного 2. Число 3 записано в ячейку 2; write = 3.", Rows: []sets.FigureRow{
							{Label: "Array, n = 5", Cells: []any{1, 2, 3, 3, 3}, Marked: []int{2, 3}, Pointers: &sets.Pointers{{Name: "write", Cell: 3}, {Name: "read", Cell: 3}}, Window: &[2]int{0, 2}},
							{Label: "Сравнений чисел", Cells: []any{3}},
							{Label: "Записей в Array", Cells: []any{2}},
						}},
						{Caption: "После read = 4: число 3 совпало с последним оставленным. Новых записей нет. Готовый ответ содержит 3 входные ячейки.", Rows: []sets.FigureRow{
							{Label: "Array, n = 5", Cells: []any{1, 2, 3, 3, 3}, Marked: []int{2, 4}, Dimmed: []int{3}, Pointers: &sets.Pointers{{Name: "write", Cell: 3}, {Name: "read", Cell: 4}}, Window: &[2]int{0, 2}},
							{Label: "Сравнений чисел", Cells: []any{4}},
							{Label: "Записей в Array", Cells: []any{2}},
						}},
						{Caption: "Готово: k = 3, ответ [1,2,3] в исходном Array. n − 1 = 4 сравнения, k − 1 = 2 записи.", Rows: []sets.FigureRow{
							{Label: "Array, n = 5", Cells: []any{1, 2, 3, 3, 3}, Dimmed: []int{3, 4}, Pointers: &sets.Pointers{{Name: "write", Cell: 3}}, Window: &[2]int{0, 2}},
							{Label: "Сравнений чисел", Cells: []any{4}},
							{Label: "Записей в Array", Cells: []any{2}},
						}},
					},
				},
				{
					ID:    "tp2-remove",
					Title: "LeetCode 27: 4 проверки условия, 2 записи",
					Frames: []sets.FigureFrame{
						{Caption: "После read = 0: условие nums[read] != 3 ложно. Записей нет, write = 0.", Rows: []sets.FigureRow{
							{Label: "Array, n = 4", Cells: []any{3, 2, 2, 3}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "write", Cell: 0}, {Name: "read", Cell: 0}}},
							{Label: "Проверок != val", Cells: []any{1}},
							{Label: "Записей в Array", Cells: []any{0}},
						}},
						{Caption: "После read = 1: условие 2 != 3 истинно. Число 2 записано в ячейку 0; write = 1.", Rows: []sets.FigureRow{
							{Label: "Array, n = 4", Cells: []any{2, 2, 2, 3}, Marked: []int{0, 1}, Pointers: &sets.Pointers{{Name: "write", Cell: 1}, {Name: "read", Cell: 1}}, Window: &[2]int{0, 0}},
							{Label: "Проверок != val", Cells: []any{2}},
							{Label: "Записей в Array", Cells: []any{1}},
						}},
						{Caption: "После read = 2: условие 2 != 3 истинно. Число 2 записано в ячейку 1; write = 2.", Rows: []sets.FigureRow{
							{Label: "Array, n = 4", Cells: []any{2, 2, 2, 3}, Marked: []int{1, 2}, Pointers: &sets.Pointers{{Name: "write", Cell: 2}, {Name: "read", Cell: 2}}, Window: &[2]int{0, 1}},
							{Label: "Проверок != val", Cells: []any{3}},
							{Label: "Записей в Array", Cells: []any{2}},
						}},
						{Caption: "После read = 3: условие 3 != 3 ложно. Записей по-прежнему 2, write = 2.", Rows: []sets.FigureRow{
							{Label: "Array, n = 4", Cells: []any{2, 2, 2, 3}, Marked: []int{3}, Dimmed: []int{2}, Pointers: &sets.Pointers{{Name: "write", Cell: 2}, {Name: "read", Cell: 3}}, Window: &[2]int{0, 1}},
							{Label: "Проверок != val", Cells: []any{4}},
							{Label: "Записей в Array", Cells: []any{2}},
						}},
						{Caption: "Готово: k = 2, в начале [2,2]. Выполнены n = 4 проверки условия и k = 2 записи.", Rows: []sets.FigureRow{
							{Label: "Array, n = 4", Cells: []any{2, 2, 2, 3}, Dimmed: []int{2, 3}, Pointers: &sets.Pointers{{Name: "write", Cell: 2}}, Window: &[2]int{0, 1}},
							{Label: "Проверок != val", Cells: []any{4}},
							{Label: "Записей в Array", Cells: []any{2}},
						}},
					},
				},
			},
		},
		{
			Title:         "Две последовательности",
			Summary:       "Две последовательности: Merge, Merge Sort, подсчёт меньших чисел, Subsequence и пересечение. Для каждого хода указателя вы доказываете, что пропущенное число или буква больше не нужны.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 2}, {Set: "two-pointers", Chapter: 1}},
			Lesson:        lesson3,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/merge-sorted-array/",
					Number:     number(88),
					Title:      "Merge Sorted Array",
					Difficulty: "easy",
					Topics:     []string{"Array", "Two Pointers", "Sorting"},
					Note:       "m и n - числа элементов двух отсортированных входов. Заполняйте nums1 с конца и остановитесь, когда закончится nums2. Перед каждым шагом write = i + j + 1, поэтому запись не затрёт непрочитанное число nums1. Время: O(m + n), не больше m + n записей. Память: O(1) дополнительная, три индекса.",
					Statement: `<p>Даны два Array целых чисел <code>nums1</code> и <code>nums2</code>. Каждый <strong>отсортирован по неубыванию</strong> (каждое следующее число не меньше предыдущего). Ещё даны <code>m</code> и <code>n</code>: числа значимых элементов в <code>nums1</code> и <code>nums2</code>.</p><p>Выполните <strong>Merge</strong> двух входов в один Array, отсортированный по неубыванию.</p><p>Запишите результат в <code>nums1</code>. Длина <code>nums1</code> равна <code>m + n</code>: первые <code>m</code> элементов содержат входные числа, а последние <code>n</code> элементов равны <code>0</code> и служат свободными ячейками. Длина <code>nums2</code> равна <code>n</code>.</p><p>Метод ничего не возвращает. В примерах «Выход» показывает <code>nums1</code> после вызова.</p><p>Метод класса <code>Solution</code>: <code>def merge(self, nums1: list[int], m: int, nums2: list[int], n: int) -&gt; None</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums1 = [1,2,3,0,0,0], m = 3, nums2 = [2,5,6], n = 3
<strong>Выход:</strong> [1,2,2,3,5,6]
<strong>Пояснение:</strong> Merge двух Array [1,2,3] и [2,5,6].
Элементы с индексами 0, 1 и 3 пришли из nums1.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums1 = [1], m = 1, nums2 = [], n = 0
<strong>Выход:</strong> [1]
<strong>Пояснение:</strong> Второй Array пуст. Первый уже содержит результат.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums1 = [0], m = 0, nums2 = [1], n = 1
<strong>Выход:</strong> [1]
<strong>Пояснение:</strong> При m = 0 в nums1 нет значимых элементов. Ноль обозначает свободную ячейку для числа 1.</pre><h3>Ограничения</h3><ul><li><code>nums1.length == m + n</code></li><li><code>nums2.length == n</code></li><li><code>0 ≤ m, n ≤ 200</code></li><li><code>1 ≤ m + n ≤ 200</code></li><li><code>-10<sup>9</sup> ≤ nums1[i], nums2[j] ≤ 10<sup>9</sup></code></li></ul><p><strong>Дополнительный вопрос:</strong> Можете ли вы выполнить Merge за <code>O(m + n)</code> времени?</p>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "merge", Check: "arg0"}, Cases: []sets.TestCase{
						{Input: "[[1,2,3,0,0,0],3,[2,5,6],3]", Expected: text("[1,2,2,3,5,6]")},
						{Input: "[[1],1,[],0]", Expected: text("[1]")},
						{Input: "[[0],0,[1],1]", Expected: text("[1]")},
						{Input: "[[4,5,6,0,0,0],3,[1,2,3],3]", Expected: text("[1,2,3,4,5,6]")},
						{Input: "[[-5,0,0,0,0],1,[-5,-5,2,3],4]", Expected: text("[-5,-5,-5,2,3]")},
						{Input: "[[0,0,3,0,0,0],3,[-1,1,1],3]", Expected: text("[-1,0,0,1,1,3]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/is-subsequence/",
					Number:     number(392),
					Title:      "Is Subsequence",
					Difficulty: "easy",
					Topics:     []string{"String", "Two Pointers"},
					Note:       "n = len(s), m = len(t). Двигайте i по s при совпадении, j по t всегда: первое совпадение не хуже любого более позднего. Время: O(m), до m сравнений, с ранним успехом при i = n. Память: O(1) дополнительная.",
					Statement: `<p>Даны две String <code>s</code> и <code>t</code>. Верните <code>True</code>, если <code>s</code> является <strong>Subsequence</strong> от <code>t</code>, иначе верните <code>False</code>.</p><p><strong>Subsequence</strong> получают удалением символов исходной String без изменения порядка оставшихся. Можно не удалять ни одного символа. Например, <code>"ace"</code> является Subsequence от <code>"abcde"</code>, а <code>"aec"</code> не является.</p><p>Метод класса <code>Solution</code>: <code>def isSubsequence(self, s: str, t: str) -&gt; bool</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> s = "abc", t = "ahbgdc"
<strong>Выход:</strong> True</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> s = "axc", t = "ahbgdc"
<strong>Выход:</strong> False</pre><h3>Ограничения</h3><ul><li><code>0 ≤ s.length ≤ 100</code></li><li><code>0 ≤ t.length ≤ 10<sup>4</sup></code></li><li><code>s</code> и <code>t</code> состоят только из строчных английских букв</li></ul><p><strong>Дополнительный вопрос:</strong> Пусть String <code>s</code> много: <code>s<sub>1</sub>, s<sub>2</sub>, ..., s<sub>k</sub></code>, где <code>k ≥ 10<sup>9</sup></code>. Нужно по очереди проверить, является ли каждая из них Subsequence от <code>t</code>. Как изменить код?</p>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "isSubsequence"}, Cases: []sets.TestCase{
						{Input: `["abc","ahbgdc"]`, Expected: text("True")},
						{Input: `["axc","ahbgdc"]`, Expected: text("False")},
						{Input: `["",""]`, Expected: text("True")},
						{Input: `["a",""]`, Expected: text("False")},
						{Input: `["aab","ab"]`, Expected: text("False")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/merge-strings-alternately/",
					Number:     number(1768),
					Title:      "Merge Strings Alternately",
					Difficulty: "easy",
					Topics:     []string{"String", "Two Pointers"},
					Note:       "n и m - длины word1 и word2. Добавляйте буквы по очереди в list, затем используйте join. Время: O(n + m), n + m добавлений и столько же символов при join. Память: O(n + m) дополнительная для list. Повторное сложение String может каждый раз копировать растущее начало ответа: O((n + m)²).",
					Statement: `<p>Даны две String <code>word1</code> и <code>word2</code>. Берите буквы по очереди, начиная с <code>word1</code>. Если одна String длиннее другой, допишите её оставшиеся буквы в конец результата.</p><p>Верните <em>итоговую String</em>.</p><p>Метод класса <code>Solution</code>: <code>def mergeAlternately(self, word1: str, word2: str) -&gt; str</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> word1 = "abc", word2 = "pqr"
<strong>Выход:</strong> "apbqcr"
<strong>Пояснение:</strong> Буквы чередуются так:
word1:  a   b   c
word2:    p   q   r
итог:   a p b q c r</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> word1 = "ab", word2 = "pqrs"
<strong>Выход:</strong> "apbqrs"
<strong>Пояснение:</strong> word2 длиннее, поэтому "rs" дописывается в конец.
word1:  a   b
word2:    p   q   r   s
итог:   a p b q   r   s</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> word1 = "abcd", word2 = "pq"
<strong>Выход:</strong> "apbqcd"
<strong>Пояснение:</strong> word1 длиннее, поэтому "cd" дописывается в конец.
word1:  a   b   c   d
word2:    p   q
итог:   a p b q c   d</pre><h3>Ограничения</h3><ul><li><code>1 ≤ word1.length, word2.length ≤ 100</code></li><li><code>word1</code> и <code>word2</code> состоят из строчных английских букв</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "mergeAlternately"}, Cases: []sets.TestCase{
						{Input: `["abc","pqr"]`, Expected: text(`"apbqcr"`)},
						{Input: `["ab","pqrs"]`, Expected: text(`"apbqrs"`)},
						{Input: `["abcd","pq"]`, Expected: text(`"apbqcd"`)},
						{Input: `["a","b"]`, Expected: text(`"ab"`)},
						{Input: `["x","yzzz"]`, Expected: text(`"xyzzz"`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/intersection-of-two-arrays/",
					Number:     number(349),
					Title:      "Intersection of Two Arrays",
					Difficulty: "easy",
					Topics:     []string{"Array", "Two Pointers", "Sorting"},
					Note:       "n и m - длины входных Array, k - число разных общих значений. После Sorting двигайте указатель у меньшего числа: в остатке другого Array равного ему нет. При равенстве сравнивайте число только с последним в ответе. Время: O(n log n + m log m), проход не больше n + m шагов. Память: O(n + m) дополнительная для Sorting, ответ O(k).",
					Statement: `<p>Даны два Array целых чисел <code>nums1</code> и <code>nums2</code>. Верните <em>Array их пересечения</em>. Каждый элемент в ответе должен быть <strong>уникальным</strong>. Порядок в ответе <strong>любой</strong>.</p><p>Пересечение двух Array содержит все значения, которые есть в обоих.</p><p>Метод класса <code>Solution</code>: <code>def intersection(self, nums1: list[int], nums2: list[int]) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums1 = [1,2,2,1], nums2 = [2,2]
<strong>Выход:</strong> [2]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums1 = [4,9,5], nums2 = [9,4,9,8,4]
<strong>Выход:</strong> [9,4]
<strong>Пояснение:</strong> Ответ [4,9] тоже правильный.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums1.length, nums2.length ≤ 1000</code></li><li><code>0 ≤ nums1[i], nums2[i] ≤ 1000</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "intersection", Order: "any"}, Cases: []sets.TestCase{
						{Input: "[[1,2,2,1],[2,2]]", Expected: text("[2]")},
						{Input: "[[4,9,5],[9,4,9,8,4]]", Expected: text("[4,9]")},
						{Input: "[[1,3],[2,4]]", Expected: text("[]")},
						{Input: "[[0],[0]]", Expected: text("[0]")},
						{Input: "[[1000,0,7,7],[7,1000,1000]]", Expected: text("[7,1000]")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:       "tp3-code-tail",
					Type:     "code",
					Prompt:   "В последней строке этого Merge ошибка. На каком входе код вернёт неверный ответ?",
					Language: "python",
					Code: `i = j = 0
out = []
while i < len(a) and j < len(b):
    if a[i] <= b[j]:
        out.append(a[i])
        i += 1
    else:
        out.append(b[j])
        j += 1
out += b[j:]`,
					Options: []string{"a = [5], b = [1, 2]", "a = [1, 5], b = [1, 5]", "a = [], b = [3, 4]", "a = [1, 2], b = [5]"},
					Answer:  0,
					Explain: "1. Последняя строка дописывает только остаток b[j:], забывая про остаток a[i:]. 2. Проверим a = [5], b = [1, 2]: шаги (5, 1) -> берём 1, (5, 2) -> берём 2. Теперь j = 2 == len(b), цикл while завершается, а в a остался элемент 5 (i = 0). 3. Строка out += b[2:] добавляет пустой список, и код вернёт [1, 2] вместо [1, 2, 5]. 4. Правильный хвост: out += a[i:] + b[j:].",
					OptionExplains: []string{
						"",
						"На [1, 5] и [1, 5] при равенстве 1 <= 1 первым берётся a[0], затем b[0] = 1, затем при 5 <= 5 берётся a[1]. В итоге раньше заканчивается a (i = 2, j = 1), и b[1:] = [5] дописывается верно.",
						"При пустом a = [] цикл while сразу не запускается, а всё содержимое b[0:] = [3, 4] полностью дописывается в последней строке.",
						"На [1, 2] и [5] оба числа из a меньше 5, поэтому сначала полностью заканчивается a (i = 2, j = 0), и остаток b[0:] = [5] дописывается верно.",
					},
				},
				{
					ID:      "tp3-loop-count",
					Type:    "short",
					Prompt:  "Merge двух отсортированных Array запускают на a = [1, 7, 8, 9] и b = [2, 3] (условие цикла: while i < len(a) and j < len(b)). Сколько раз выполнится тело цикла while?",
					Answer:  "3",
					Explain: "1. Шаг 1: i = 0, j = 0 (1 <= 2), берём 1 из a, i = 1. 2. Шаг 2: i = 1, j = 0 (7 > 2), берём 2 из b, j = 1. 3. Шаг 3: i = 1, j = 1 (7 > 3), берём 3 из b, j = 2. 4. После шага 3 имеем j == len(b), условие while ложно: тело цикла выполнилось ровно 3 раза, а хвост [7, 8, 9] дописывается после цикла без сравнений.",
					CommonMistakes: map[string]string{
						"5": "5 это n + m − 1 = 4 + 2 − 1, оценка сверху для худшего случая. Здесь Array b закончился быстрее, и остаток [7, 8, 9] из трёх элементов ушёл в хвост без цикла.",
						"6": "6 это общая длина n + m = 4 + 2, столько записей в итоге окажется в out, но элементы оставшегося хвоста [7, 8, 9] добавляются уже вне цикла while.",
						"4": "4 это либо длина a, либо число проверок заголовка while с учётом последней ложной проверки. Вопрос спрашивает, сколько раз выполнилось тело цикла.",
						"2": "2 это длина b, но за первые две итерации b ещё не кончается: на первом шаге из b ничего не взяли, так как 1 <= 2.",
					},
					WrongHint: "Проследите шаги цикла while начиная с i = 0, j = 0: цикл остановится сразу, как только один из указателей дойдёт до конца своего Array.",
				},
				{
					ID:       "tp3-merge-sort",
					Type:     "code",
					Prompt:   "Это итеративный Merge Sort без Recursion (функция merge работает верно). Что вернёт этот код для nums = [6, 2, 7, 1, 5] и в чём ошибка?",
					Language: "python",
					Code: `parts = [[x] for x in nums]
while len(parts) > 1:
    nxt = []
    for k in range(0, len(parts) - 1, 2):
        nxt.append(merge(parts[k], parts[k + 1]))
    parts = nxt
return parts[0]`,
					Options: []string{
						"[1, 2, 5, 6, 7]: Merge Sort пройдёт все 5 элементов без потерь",
						"[1, 2, 6, 7]: при нечётной длине parts список [5] без пары потерялся",
						"Ошибку IndexError на первом уровне при обращении к parts[5]",
						"[1, 2, 6, 7, 5]: список [5] без пары автоматически останется в конце",
					},
					Answer:  1,
					Explain: "1. На старте parts = [[6], [2], [7], [1], [5]], длина 5. 2. range(0, 5 - 1, 2) даёт k = 0 и k = 2: соединяются пары (0, 1) -> [2, 6] и (2, 3) -> [1, 7]. 3. Пятый список [5] остался без пары, но в коде забыли перенести его в nxt: пропущена ветка if len(parts) % 2 == 1: nxt.append(parts[-1]). 4. На уровне 2 parts = [[2, 6], [1, 7]] даёт [[1, 2, 6, 7]], и функция возвращает [1, 2, 6, 7].",
					OptionExplains: []string{
						"Пятый элемент [5] не попадает в пары (0, 1) и (2, 3) на первом уровне, а отдельной переноски parts[-1] при нечётном числе списков здесь нет.",
						"",
						"Ошибку IndexError вызвал бы range(0, len(parts), 2) без вычитания единицы. С границей len(parts) − 1 индекс k доходит только до 2, поэтому k + 1 = 3 не выходит за границу.",
						"В конце каждой итерации while выполняется parts = nxt, поэтому в следующий уровень переходит только то, что явно добавлено в nxt.",
					},
				},
				{
					ID:      "tp3-count-smaller",
					Type:    "short",
					Prompt:  "Через модифицированный Merge для двух отсортированных Array a и b считают, сколько чисел в a строго меньше b[j]. В момент, когда в общий список out ставят элемент b[2] = 10, в out уже лежат 6 чисел: [1, 2, 4, 5, 7, 9]. Какой ответ для числа 10?",
					Answer:  "4",
					Explain: "1. Каждый элемент в out к этому моменту пришёл либо из a (первые i чисел), либо из b (первые j чисел). 2. Мы ставим b[2], значит перед ним из b уже были взяты ровно j = 2 элемента: b[0] и b[1]. 3. Всего в out уже 6 чисел, то есть i + j = 6. Вычитаем взятые из b элементы: i = 6 − 2 = 4. 4. Именно столько чисел из a строго меньше b[2] = 10.",
					CommonMistakes: map[string]string{
						"6": "6 это все числа в out (i + j = 6), но среди них лежат не только элементы a, а ещё и два более ранних элемента b[0] и b[1].",
						"2": "2 это индекс j элемента b[2] (число уже взятых элементов из b), а нужно количество элементов из a, то есть i.",
						"3": "Ошибка на 1: индекс b[2] равен 2 (перед ним b[0] и b[1], это 2 элемента, а не 3). Поэтому из 6 вычитаем 2, а не 3.",
						"5": "Ошибка на 1: перед b[2] уже взяты два элемента b[0] и b[1], а не один, поэтому вычитать нужно 2.",
					},
					WrongHint: "В списке out сейчас i элементов из a и j элементов из b (i + j = 6). Узнайте j по индексу b[2] и найдите i.",
				},
				{
					ID:       "tp3-equal-first",
					Type:     "code",
					Prompt:   "Для каждого числа b[j] нужно найти, сколько чисел в отсортированном Array a строго меньше него. Что вернёт этот код для a = [1, 3, 3, 5] и b = [3, 5]?",
					Language: "python",
					Code: `i = j = 0
res = []
while i < len(a) and j < len(b):
    if a[i] <= b[j]:
        i += 1
    else:
        res.append(i)
        j += 1
res += [i] * (len(b) - j)
return res`,
					Options: []string{"[2, 3]", "[3, 4]", "[1, 3]", "[3]"},
					Answer:  1,
					Explain: "1. При j = 0 (b[0] = 3) условие <= пропускает 1, затем обе тройки (i становится 1, 2, 3), и останавливается только на a[3] = 5 > 3: в res добавляется 3, j = 1. 2. При j = 1 (b[1] = 5) условие a[3] <= b[1] (5 <= 5) тоже истинно! Указатель i растёт до 4 == len(a), и цикл while завершается. 3. Последняя строка добавляет [4] * (2 − 1) = [4]. Итог: [3, 4]. 4. Чтобы не считать равные числа, нужно строгое условие a[i] < b[j], тогда верный ответ будет [1, 3].",
					OptionExplains: []string{
						"Код с <= учитывает все копии равного числа: в a лежат две тройки (1, 3, 3), поэтому для b[0] = 3 получается i = 3, а для b[1] = 5 учитывается и 5, что даёт 4.",
						"",
						"[1, 3] это правильный ответ для задачи (строго меньше), который получился бы при условии a[i] < b[j]. В коде же стоит <=.",
						"После завершения цикла при i == len(a) строка res += [i] * (len(b) - j) дописывает ответ i = 4 для оставшегося элемента b[1] = 5.",
					},
				},
				{
					ID:      "tp3-merge-back",
					Type:    "short",
					Prompt:  "LeetCode 88: nums1 = [2, 5, 7, 0, 0], m = 3, nums2 = [3, 6]. Ученик выполняет Merge слева направо прямо в nums1: i, j и write начинают с 0, и каждый шаг пишет меньшее из nums1[i] и nums2[j] в nums1[write]. Какое непрочитанное число из nums1 пропадёт первым?",
					Answer:  "5",
					Explain: "1. Шаг 1 (i = 0, j = 0, write = 0): nums1[0] = 2 <= nums2[0] = 3. Число 2 пишется на своё место в ячейку 0 (i = 1, write = 1). 2. Шаг 2 (i = 1, j = 0, write = 1): nums2[0] = 3 < nums1[1] = 5. Код записывает 3 в ячейку write = 1, затирая непрочитанное число 5. 3. Именно поэтому в LeetCode 88 Merge выполняют справа налево: с больших элементов в свободный хвост.",
					CommonMistakes: map[string]string{
						"2": "Число 2 лежит в nums1[0] и при первом сравнении 2 <= 3 записывается само на себя в ячейку 0, не пропадая.",
						"7": "Число 7 пропадёт позже, а первым будет затёрто число 5 на шаге 2, когда 3 из nums2 записывается в ячейку 1.",
						"3": "3 это число из nums2, которое записывается в nums1[1] и затирает лежащее там число из nums1.",
						"0": "Нули в конце nums1 это свободные буферные ячейки, а не значимые входные элементы из первых m позиций.",
					},
					WrongHint: "Проследите первые два шага с i = 0, j = 0, write = 0: на каком шаге элемент из nums2 окажется меньше nums1[i] и перезапишет непрочитанную ячейку?",
				},
				{
					ID:     "tp3-subsequence",
					Type:   "choice",
					Prompt: "LeetCode 392: s является Subsequence от t, если s можно получить вычёркиванием некоторых символов из t без изменения порядка оставшихся. Для какой пары s НЕ является Subsequence от t?",
					Options: []string{
						`s = "abb", t = "babab"`,
						`s = "", t = "xyz"`,
						`s = "aba", t = "aabb"`,
						`s = "aa", t = "baba"`,
					},
					Answer:  2,
					Explain: `1. Проверим s = "aba" в t = "aabb": первую "a" находим на индексе 0, далее "b" находим на индексе 2. 2. После индекса 2 в t осталась только буква "b" на индексе 3, второй "a" справа от "b" уже нет. 3. Хотя в "aabb" есть две буквы "a" и две "b", важен их порядок. (Если выполнить Sorting для t или s, порядок нарушится и ответ изменится.)`,
					OptionExplains: []string{
						`В "babab" буквы "a", "b", "b" стоят в нужном порядке на позициях 1, 2, 4 (или 1, 3, 4), поэтому "abb" это Subsequence.`,
						`Пустая String получается из любой String, если вычеркнуть все её символы, поэтому "" всегда является Subsequence.`,
						"",
						`В "baba" буквы "a" и "a" стоят на позициях 1 и 3: оставив только их и вычеркнув обе "b", получаем "aa".`,
					},
				},
				{
					ID:       "tp3-common-move",
					Type:     "code",
					Prompt:   "Этот код ищет уникальные общие числа двух Array для задачи Intersection of Two Arrays (LeetCode 349). Что вернёт код на nums1 = [1, 2, 2, 1], nums2 = [2, 2] и какая проверка пропущена?",
					Language: "python",
					Code: `a, b = sorted(nums1), sorted(nums2)
i = j = 0
res = []
while i < len(a) and j < len(b):
    if a[i] == b[j]:
        res.append(a[i])
        i += 1
        j += 1
    elif a[i] < b[j]:
        i += 1
    else:
        j += 1
return res`,
					Options: []string{
						"[2]: сдвиг i += 1 и j += 1 при равенстве исключает повторы",
						"[2, 2]: при a[i] == b[j] пишется повтор, нужна проверка not res or res[-1] != a[i]",
						"[1, 2]: после a[i] < b[j] число 1 всё равно попадает в res",
						"[2]: цикл останавливается сразу после первой общей пары",
					},
					Answer:  1,
					Explain: "1. После Sorting имеем a = [1, 1, 2, 2] и b = [2, 2]. 2. Шаги 1 и 2: 1 < 2, указатель i проходит обе единицы (i = 2, j = 0). 3. Шаг 3: a[2] == b[0] == 2, код добавляет 2 в res ([2]) и сдвигает i = 3, j = 1. 4. Шаг 4: a[3] == b[1] == 2, код снова добавляет 2 в res ([2, 2]) и сдвигает i = 4, j = 2. 5. Чтобы в ответе не было повторов, перед записью нужно проверить, отличается ли a[i] от последнего добавленного числа: if not res or res[-1] != a[i].",
					OptionExplains: []string{
						"Сдвиг i += 1 и j += 1 уходит с текущих позиций 2 и 0 на следующие индексы 3 и 1, но там снова стоят двойки: пара (2, 2) совпадает второй раз.",
						"",
						"При a[i] < b[j] срабатывает только elif и i += 1: число 1 не равно b[0] = 2 и в res не добавляется.",
						"В ветке a[i] == b[j] нет оператора break: цикл while продолжается до конца одного из отсортированных Array.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Sorting: Merge двух отсортированных Array", URL: "https://algorithmica.org/ru/sorting", Source: "Алгоритмика"},
				{Title: "Merge Sort", URL: "https://ru.wikipedia.org/wiki/Сортировка_слиянием", Source: "Википедия"},
				{Title: "Two Pointers по разным Array", URL: "https://habr.com/ru/articles/883030/", Source: "Хабр"},
			},
			Figures: []sets.Figure{
				{
					ID:    "tp3-merge",
					Title: "Merge: сравнения и записи",
					Frames: []sets.FigureFrame{
						{Caption: "До первого сравнения: 1 <= 2. Следующий ход добавит 1 из a и увеличит i.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 0}}},
							{Label: "b", Cells: []any{2, 3, 6, 7, 9}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
							{Label: "out", Cells: []any{"", "", "", "", "", "", "", "", ""}},
							{Label: "Сравнения", Cells: []any{0}},
							{Label: "Записи в out", Cells: []any{0}},
						}},
						{Caption: "Одно сравнение и одна запись завершены. Далее 3 > 2: добавим 2 из b, увеличим j.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}},
							{Label: "b", Cells: []any{2, 3, 6, 7, 9}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
							{Label: "out", Cells: []any{1, "", "", "", "", "", "", "", ""}},
							{Label: "Сравнения", Cells: []any{1}},
							{Label: "Записи в out", Cells: []any{1}},
						}},
						{Caption: "Два сравнения завершены. Далее 3 <= 3: при равенстве добавим число из a.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}},
							{Label: "b", Cells: []any{2, 3, 6, 7, 9}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}},
							{Label: "out", Cells: []any{1, 2, "", "", "", "", "", "", ""}},
							{Label: "Сравнения", Cells: []any{2}},
							{Label: "Записи в out", Cells: []any{2}},
						}},
						{Caption: "Три сравнения завершены. Далее 5 > 3: добавим 3 из b.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{2}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}},
							{Label: "b", Cells: []any{2, 3, 6, 7, 9}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}},
							{Label: "out", Cells: []any{1, 2, 3, "", "", "", "", "", ""}},
							{Label: "Сравнения", Cells: []any{3}},
							{Label: "Записи в out", Cells: []any{3}},
						}},
						{Caption: "Четыре сравнения завершены. Далее 5 <= 6: добавим 5 из a.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{2}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}},
							{Label: "b", Cells: []any{2, 3, 6, 7, 9}, Marked: []int{2}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "out", Cells: []any{1, 2, 3, 3, "", "", "", "", ""}},
							{Label: "Сравнения", Cells: []any{4}},
							{Label: "Записи в out", Cells: []any{4}},
						}},
						{Caption: "Пять сравнений завершены. Далее 8 > 6: добавим 6 из b.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{3}, Dimmed: []int{0, 1, 2}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}},
							{Label: "b", Cells: []any{2, 3, 6, 7, 9}, Marked: []int{2}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "out", Cells: []any{1, 2, 3, 3, 5, "", "", "", ""}},
							{Label: "Сравнения", Cells: []any{5}},
							{Label: "Записи в out", Cells: []any{5}},
						}},
						{Caption: "Шесть сравнений завершены. Далее 8 > 7: добавим 7 из b.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{3}, Dimmed: []int{0, 1, 2}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}},
							{Label: "b", Cells: []any{2, 3, 6, 7, 9}, Marked: []int{3}, Dimmed: []int{0, 1, 2}, Pointers: &sets.Pointers{{Name: "j", Cell: 3}}},
							{Label: "out", Cells: []any{1, 2, 3, 3, 5, 6, "", "", ""}},
							{Label: "Сравнения", Cells: []any{6}},
							{Label: "Записи в out", Cells: []any{6}},
						}},
						{Caption: "Семь сравнений завершены. Далее 8 <= 9: добавим 8 из a. После этого i = 4, j = 4.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{3}, Dimmed: []int{0, 1, 2}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}},
							{Label: "b", Cells: []any{2, 3, 6, 7, 9}, Marked: []int{4}, Dimmed: []int{0, 1, 2, 3}, Pointers: &sets.Pointers{{Name: "j", Cell: 4}}},
							{Label: "out", Cells: []any{1, 2, 3, 3, 5, 6, 7, "", ""}},
							{Label: "Сравнения", Cells: []any{7}},
							{Label: "Записи в out", Cells: []any{7}},
						}},
						{Caption: "Array a закончился: восемь сравнений и восемь сдвигов. Остаток [9] добавляется без сравнений значений.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Dimmed: []int{0, 1, 2, 3}},
							{Label: "b", Cells: []any{2, 3, 6, 7, 9}, Marked: []int{4}, Dimmed: []int{0, 1, 2, 3}, Pointers: &sets.Pointers{{Name: "j", Cell: 4}}},
							{Label: "out", Cells: []any{1, 2, 3, 3, 5, 6, 7, 8, ""}},
							{Label: "Сравнения", Cells: []any{8}},
							{Label: "Записи в out", Cells: []any{8}},
						}},
						{Caption: "Готово: 8 сравнений значений, 9 записей в out, 8 сдвигов указателей. i = 4, j = 4: копирование остатка не меняет индексы.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Dimmed: []int{0, 1, 2, 3}},
							{Label: "b", Cells: []any{2, 3, 6, 7, 9}, Dimmed: []int{0, 1, 2, 3, 4}, Pointers: &sets.Pointers{{Name: "j", Cell: 4}}},
							{Label: "out", Cells: []any{1, 2, 3, 3, 5, 6, 7, 8, 9}},
							{Label: "Сравнения", Cells: []any{8}},
							{Label: "Записи в out", Cells: []any{9}},
						}},
					},
				},
				{
					ID:    "tp3-count",
					Title: "Подсчёт: сравнения и сдвиги i",
					Frames: []sets.FigureFrame{
						{Caption: "До первого сравнения: 1 < 2. Увеличим i, ответ пока не записываем.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 0}}},
							{Label: "b", Cells: []any{2, 3, 6}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
							{Label: "ответ", Cells: []any{"", "", ""}},
							{Label: "Сравнения", Cells: []any{0}},
							{Label: "Сдвиги i", Cells: []any{0}},
						}},
						{Caption: "Одно сравнение завершено. Далее 3 < 2 неверно: запишем i = 1 для b[0] = 2.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}, Window: &[2]int{0, 0}},
							{Label: "b", Cells: []any{2, 3, 6}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
							{Label: "ответ", Cells: []any{"", "", ""}},
							{Label: "Сравнения", Cells: []any{1}},
							{Label: "Сдвиги i", Cells: []any{1}},
						}},
						{Caption: "Два сравнения завершены. Далее 3 < 3 неверно: равное число не учитываем, запишем i = 1 для b[1] = 3.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}, Window: &[2]int{0, 0}},
							{Label: "b", Cells: []any{2, 3, 6}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}},
							{Label: "ответ", Cells: []any{1, "", ""}},
							{Label: "Сравнения", Cells: []any{2}},
							{Label: "Сдвиги i", Cells: []any{1}},
						}},
						{Caption: "Три сравнения завершены. Далее 3 < 6: увеличим i.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}},
							{Label: "b", Cells: []any{2, 3, 6}, Marked: []int{2}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "ответ", Cells: []any{1, 1, ""}},
							{Label: "Сравнения", Cells: []any{3}},
							{Label: "Сдвиги i", Cells: []any{1}},
						}},
						{Caption: "Четыре сравнения завершены. Далее 5 < 6: увеличим i ещё раз.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{2}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}},
							{Label: "b", Cells: []any{2, 3, 6}, Marked: []int{2}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "ответ", Cells: []any{1, 1, ""}},
							{Label: "Сравнения", Cells: []any{4}},
							{Label: "Сдвиги i", Cells: []any{2}},
						}},
						{Caption: "Пять сравнений завершены. Далее 8 < 6 неверно: запишем i = 3 для b[2] = 6.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{3}, Dimmed: []int{0, 1, 2}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}, Window: &[2]int{0, 2}},
							{Label: "b", Cells: []any{2, 3, 6}, Marked: []int{2}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "ответ", Cells: []any{1, 1, ""}},
							{Label: "Сравнения", Cells: []any{5}},
							{Label: "Сдвиги i", Cells: []any{3}},
						}},
						{Caption: "Все числа b обработаны: [1, 1, 3]. Всего 6 сравнений значений и 3 сдвига i.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{1, 3, 5, 8}, Marked: []int{3}, Dimmed: []int{0, 1, 2}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}},
							{Label: "b", Cells: []any{2, 3, 6}, Dimmed: []int{0, 1, 2}},
							{Label: "ответ", Cells: []any{1, 1, 3}},
							{Label: "Сравнения", Cells: []any{6}},
							{Label: "Сдвиги i", Cells: []any{3}},
						}},
					},
				},
			},
		},
		{
			Title:         "Карта Two Pointers",
			Summary:       "Выбираем форму Two Pointers и проверяем два условия: указатели не возвращаются, и каждый ход доказан. Two Sum с dict, Sliding Window, пары в отрезке сумм и 3Sum.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 1}, {Set: "permutations-and-combinations", Chapter: 3}, {Set: "two-pointers", Chapter: 1}, {Set: "two-pointers", Chapter: 2}},
			Lesson:        lesson4,
			Tasks: []sets.Task{
				{
					URL:        "https://codeforces.com/problemset/problem/1538/C",
					Title:      "Number of Pairs",
					Difficulty: "medium",
					Topics:     []string{"Array", "Two Pointers", "Sorting"},
					Note:       "Codeforces, рейтинг 1300. Задача сложнее других задач главы. n - длина Array одного теста. После Sorting count(x) считает пары с суммой не больше x, ответ count(r) − count(l − 1), потому что суммы целые. Время: O(n log n) на тест: Sorting и два прохода, в каждом не больше n − 1 проверок; всего O(N log N), N = Σn. Память: O(n) дополнительной для Sorting. Ответ до n(n − 1)/2 = 19 999 900 000 при n = 2 · 10⁵, это больше 2³¹ − 1 = 2 147 483 647.",
					Statement: `<p>Дан Array <code>a</code> из <code>n</code> целых чисел. Найдите количество пар <code>(i, j)</code> (<code>1 ≤ i &lt; j ≤ n</code>), для которых сумма <code>a<sub>i</sub> + a<sub>j</sub></code> больше или равна <code>l</code> и меньше или равна <code>r</code> (то есть <code>l ≤ a<sub>i</sub> + a<sub>j</sub> ≤ r</code>).</p><p>Например, если <code>n = 3</code>, <code>a = [5, 1, 2]</code>, <code>l = 4</code> и <code>r = 7</code>, то подходят две пары:</p><ul><li><code>i = 1</code> и <code>j = 2</code> (<code>4 ≤ 5 + 1 ≤ 7</code>);</li><li><code>i = 1</code> и <code>j = 3</code> (<code>4 ≤ 5 + 2 ≤ 7</code>).</li></ul><h3>Входные данные</h3><p>В первой строке записано целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>). Дальше идут <code>t</code> наборов входных данных.</p><p>В первой строке каждого набора записаны три целых числа <code>n, l, r</code> (<code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>, <code>1 ≤ l ≤ r ≤ 10<sup>9</sup></code>): длина Array и границы для суммы пары.</p><p>Во второй строке записаны <code>n</code> целых чисел <code>a<sub>1</sub>, a<sub>2</sub>, ..., a<sub>n</sub></code> (<code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code>).</p><p>Гарантируется, что сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите одно целое число: количество пар индексов <code>(i, j)</code> (<code>i &lt; j</code>), для которых <code>l ≤ a<sub>i</sub> + a<sub>j</sub> ≤ r</code>.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>4
3 4 7
5 1 2
5 5 8
5 1 2 4 3
4 100 1000
1 1 1 1
5 9 13
2 5 5 1 1</pre><p><strong>Выходные данные:</strong></p><pre>2
7
0
1</pre><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>, <code>1 ≤ l ≤ r ≤ 10<sup>9</sup></code></li><li><code>1 ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `4
3 4 7
5 1 2
5 5 8
5 1 2 4 3
4 100 1000
1 1 1 1
5 9 13
2 5 5 1 1
`, Expected: text(`2
7
0
1
`)},
						{Input: `1
1 1 2
1
`, Expected: text(`0
`)},
						{Input: `1
2 2 2
1 1
`, Expected: text(`1
`)},
						{Input: `1
4 1 1000000000
1000000000 1 1 1
`, Expected: text(`3
`)},
						{Input: `1
5 2 2
1 1 1 1 1
`, Expected: text(`10
`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/3sum/",
					Number:     number(15),
					Title:      "3Sum",
					Difficulty: "medium",
					Topics:     []string{"Array", "Two Pointers", "Sorting"},
					Note:       "n = len(nums), q - число разных троек ответа. После Sorting фиксируйте x = nums[i] и ищите пару с суммой −x правее i. Пропускайте равные соседние значения. Время: O(n²): не больше (n − 2)(n − 1)/2 проверок, Sorting O(n log n). Память: O(n) дополнительной для Sorting, ответ O(q) троек отдельно. Brute Force проверяет C(n, 3) троек: O(n³).",
					Statement: `<p>Дан Array целых чисел <code>nums</code>. Верните все тройки <code>[nums[i], nums[j], nums[k]]</code>, для которых <code>i != j</code>, <code>i != k</code>, <code>j != k</code> и <code>nums[i] + nums[j] + nums[k] == 0</code>.</p><p>В ответе не должно быть одинаковых троек.</p><p>Метод класса <code>Solution</code>: <code>def threeSum(self, nums: list[int]) -&gt; list[list[int]]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [-1,0,1,2,-1,-4]
<strong>Выход:</strong> [[-1,-1,2],[-1,0,1]]
<strong>Пояснение:</strong>
nums[0] + nums[1] + nums[2] = (-1) + 0 + 1 = 0.
nums[1] + nums[2] + nums[4] = 0 + 1 + (-1) = 0.
nums[0] + nums[3] + nums[4] = (-1) + 2 + (-1) = 0.
Различные тройки: [-1,0,1] и [-1,-1,2].
Порядок троек в ответе и порядок чисел в тройке не важен.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [0,1,1]
<strong>Выход:</strong> []
<strong>Пояснение:</strong> Единственная возможная тройка не даёт в сумме 0.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [0,0,0]
<strong>Выход:</strong> [[0,0,0]]
<strong>Пояснение:</strong> Единственная возможная тройка даёт в сумме 0.</pre><h3>Ограничения</h3><ul><li><code>3 ≤ nums.length ≤ 3000</code></li><li><code>-10<sup>5</sup> ≤ nums[i] ≤ 10<sup>5</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "threeSum", Order: "any-nested"}, Cases: []sets.TestCase{
						{Input: "[[-1,0,1,2,-1,-4]]", Expected: text("[[-1,-1,2],[-1,0,1]]")},
						{Input: "[[0,1,1]]", Expected: text("[]")},
						{Input: "[[0,0,0]]", Expected: text("[[0,0,0]]")},
						{Input: "[[0,0,0,0]]", Expected: text("[[0,0,0]]")},
						{Input: "[[-2,0,1,1,2]]", Expected: text("[[-2,0,2],[-2,1,1]]")},
						{Input: "[[-4,-2,-2,-2,0,1,2,2,2,3,3,4,4,6,6]]", Expected: text("[[-4,-2,6],[-4,0,4],[-4,1,3],[-4,2,2],[-2,-2,4],[-2,0,2]]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/string-compression/",
					Number:     number(443),
					Title:      "String Compression",
					Difficulty: "medium",
					Topics:     []string{"String", "Two Pointers"},
					Note:       "n = len(chars). Читайте группы и пишите символ с длиной в начало того же Array. Группа длины L пишет не больше L ячеек, поэтому write ≤ read. Время: O(n), n продвижений read и не больше n записей. Память: O(1) дополнительной: при n ≤ 2000 у длины группы не больше 4 цифр, поэтому str(L) хранит не больше 4 символов.",
					Statement: `<p>Дан Array символов <code>chars</code>. Сожмите его по такому алгоритму:</p><p>Начните с пустой String <code>s</code>. Для каждой группы <strong>одинаковых символов подряд</strong> в <code>chars</code>:</p><ul><li>Если длина группы равна <code>1</code>, допишите символ в <code>s</code>.</li><li>Иначе допишите символ, а после него длину группы.</li></ul><p>Итоговую String <code>s</code> <strong>не нужно возвращать отдельно</strong>. Запишите её <strong>во входной Array символов <code>chars</code></strong>. Если длина группы равна <code>10</code> или больше, её цифры займут несколько ячеек.</p><p>Верните <em>длину записанного префикса</em>.</p><p>Условие требует постоянную дополнительную память. Способ записи цифр должен выполнять это требование.</p><p><strong>Примечание:</strong> символы Array после возвращённой длины не важны, на них не смотрят.</p><p>Метод класса <code>Solution</code>: <code>def compress(self, chars: list[str]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> chars = ["a","a","b","b","c","c","c"]
<strong>Выход:</strong> 6
<strong>Пояснение:</strong> Группы: "aa", "bb" и "ccc". Итоговая String: "a2b2c3".
Первые 6 символов chars после записи на месте: ["a","2","b","2","c","3"].</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> chars = ["a"]
<strong>Выход:</strong> 1
<strong>Пояснение:</strong> Единственная группа "a" содержит один символ.
Первый символ chars после записи: ["a"].</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> chars = ["a","b","b","b","b","b","b","b","b","b","b","b","b"]
<strong>Выход:</strong> 4
<strong>Пояснение:</strong> Группы: "a" и "bbbbbbbbbbbb". Итоговая String: "ab12".
Первые 4 символа chars после записи на месте: ["a","b","1","2"].</pre><h3>Ограничения</h3><ul><li><code>1 ≤ chars.length ≤ 2000</code></li><li><code>chars[i]</code> это строчная английская буква, заглавная английская буква, цифра или другой символ</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "compress", Check: "prefix"}, Cases: []sets.TestCase{
						{Input: `[["a","a","b","b","c","c","c"]]`, Expected: text(`["a","2","b","2","c","3"]`)},
						{Input: `[["a"]]`, Expected: text(`["a"]`)},
						{Input: `[["a","b","b","b","b","b","b","b","b","b","b","b","b"]]`, Expected: text(`["a","b","1","2"]`)},
						{Input: `[["a","a","a","b","b","a","a"]]`, Expected: text(`["a","3","b","2","a","2"]`)},
						{Input: `[["#","#","1"]]`, Expected: text(`["#","2","1"]`)},
						{Input: `[["z","z","z","z","z","z","z","z","z","z"]]`, Expected: text(`["z","1","0"]`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:       "tp4-law-steps",
					Type:     "code",
					Prompt:   "Это часть решения LeetCode 443. В Array chars ровно 1000 символов. Сколько раз всего выполнится строка read += 1?",
					Language: "python",
					Code: `read = 0
while read < len(chars):
    start = read
    while read < len(chars) and chars[read] == chars[start]:
        read += 1
    # дальше пишем символ и длину группы read - start`,
					Options: []string{"1 000 000", "Столько, сколько в chars групп одинаковых символов", "500 500", "1000"},
					Answer:  3,
					Explain: "1. Внутренний цикл while НЕ сбрасывает read обратно на 0 или start: он продолжает движение вперёд с того же значения read. 2. Указатель read начинается с 0, двигается только вправо по 1 и доходит ровно до len(chars) = 1000. 3. Так как каждая итерация внутреннего цикла увеличивает read ровно на 1, строка read += 1 выполнится ровно 1000 раз при любом числе групп (даже при двух вложенных циклах это O(n)).",
					OptionExplains: []string{
						"1 000 000 (то есть n²) было бы при вложенном цикле, который каждый раз заново проходит все элементы. Здесь указатель read никогда не возвращается назад.",
						"Число групп равно числу итераций внешнего цикла, а внутри каждой группы строка read += 1 выполняется столько раз, какова длина этой группы.",
						"500 500 это 1000 · 1001 / 2: так было бы, если бы внутренний цикл каждый раз начинался с нуля или сдвигался к концу, а не продолжал с текущей позиции без возврата.",
						"",
					},
				},
				{
					ID:       "tp4-sw-negatives",
					Type:     "code",
					Prompt:   "Функция ищет наибольшую длину Subarray с суммой ≤ S. Что она вернёт для a = [3, −2, 1], S = 2 и почему?",
					Language: "python",
					Code: `def longest(a, S):
    l = 0
    s = 0
    best = 0
    for r in range(len(a)):
        s += a[r]
        while s > S:
            s -= a[l]
            l += 1
        best = max(best, r - l + 1)
    return best`,
					Options: []string{
						"Вернёт 3: цикл найдёт весь Subarray [3, −2, 1] с суммой 2",
						"Вернёт 2 вместо 3: удаление при s > S навсегда убрало число 3, хотя −2 дальше уменьшает сумму",
						"Уйдёт в бесконечный цикл на отрицательном числе −2",
						"Вернёт 1: сумма [−2, 1] больше 2, поэтому 1 тоже удалится",
					},
					Answer:  1,
					Explain: "1. На шаге r = 0: s = 3 > 2, поэтому цикл while вычитает a[0] = 3 и сдвигает l = 1 (s = 0, best = 0). 2. На шаге r = 1: s = −2 ≤ 2, best = max(0, 1 − 1 + 1) = 1. 3. На шаге r = 2: s = −2 + 1 = −1 ≤ 2, best = max(1, 2 − 1 + 1) = 2. Функция возвращает 2. 4. На самом деле весь Subarray [3, −2, 1] имеет сумму 3 − 2 + 1 = 2 ≤ 2 и длину 3. Удаление слева без возврата верно только при положительных числах, когда новое число всегда увеличивает сумму.",
					OptionExplains: []string{
						"На шаге r = 0 сумма окна [0, 0] равна 3 > 2, и код сразу сдвигает l = 1, навсегда отбрасывая индекс 0 до того, как увидит −2.",
						"",
						"На каждом шаге while указатель l растёт на 1 (не дальше r + 1, где пустая сумма s = 0 ≤ 2), а внешний цикл делает ровно 3 шага.",
						"Для окна [−2, 1] сумма равна −2 + 1 = −1 ≤ 2, поэтому при r = 2 цикл while не запускается и длина окна равна 2.",
					},
				},
				{
					ID:     "tp4-3sum-cost",
					Type:   "choice",
					Prompt: "В решении 3Sum (LeetCode 15) после Sorting для каждого i указатели l = i + 1 и r = n − 1 идут навстречу и пропускают повторы. Почему время работы алгоритма равно O(n²), а не O(n)?",
					Options: []string{
						"Каждое новое i сбрасывает l и r на i + 1 и n − 1: в сумме по всем i указатели делают (n − 2) + (n − 3) + ... + 1 = O(n²) шагов",
						"Предварительный Sorting стоит O(n²), а цикл указателей работает за O(n)",
						"Внутри while l < r есть ещё два цикла while для пропуска повторов, поэтому один проход при одном i уже стоит O(n²)",
						"Суммарное время O(n²) возникает только из-за добавления найденных троек в список res",
					},
					Answer:  0,
					Explain: "1. Условие линейного прохода требует, чтобы каждый указатель двигался только в одну сторону за всё выполнение программы. 2. Здесь внешний цикл for i in range(n − 2) на каждой итерации заново ставит l = i + 1 и r = n − 1. 3. Для одного фиксированного i проход (включая внутренние циклы пропуска повторов) действительно сдвигает l и r только навстречу и делает не больше n − 2 − i шагов. 4. Сложив эти шаги по всем i от 0 до n − 3, получаем (n − 2)(n − 1) / 2 проверок, то есть O(n²), а Sorting стоит O(n log n) ≤ O(n²).",
					OptionExplains: []string{
						"",
						"Timsort (как и Merge Sort) работает за O(n log n) в худшем случае, а не за O(n²). Главная цена O(n²) возникает именно из-за повторного запуска Two Pointers для каждого i.",
						"Внутренние циклы пропуска повторов сдвигают те же указатели l и r только внутрь окна: они не сбрасывают их назад, поэтому внутри одного i весь while l < r всё равно делает O(n) шагов.",
						"Даже если ответов вообще нет (список res пустой, например в [1, 2, 3, 4]), тройка указателей всё равно сделает (n − 2)(n − 1) / 2 проверок.",
					},
				},
				{
					ID:     "tp4-diff-trap",
					Type:   "choice",
					Prompt: "В отсортированном Array a = [1, 7, 9, 10] ищем пару с положительной разностью a[r] − a[l] = 2. Ученик идёт навстречу с двух концов: если a[r] − a[l] > 2, то r -= 1, иначе при < 2 делает l += 1. Что произойдёт?",
					Options: []string{
						"Указатели встретятся при l == r, и пара 7 и 9 потеряется",
						"Цикл уйдёт в бесконечный цикл",
						"Найдёт 7 и 9, если при разности больше 2 сдвигать l += 1 вместо r -= 1",
						"Найдёт 7 и 9 на третьем шаге",
					},
					Answer:  0,
					Explain: "1. На старте l = 0, r = 3: 10 − 1 = 9 > 2, код делает r = 2. 2. l = 0, r = 2: 9 − 1 = 8 > 2, код снова уменьшает r и ставит r = 1, навсегда выбрасывая число 9 (хотя 9 − 7 = 2 это ответ). 3. l = 0, r = 1: 7 − 1 = 6 > 2, r = 0. При l == r цикл завершается, пара потеряна. 4. Причина: уменьшить разность a[r] − a[l] могут оба хода (и l += 1, и r -= 1), поэтому сравнение с 2 не доказывает, какой край можно отбросить.",
					OptionExplains: []string{
						"",
						"Каждый шаг уменьшает расстояние r − l на 1, поэтому цикл while l < r обязательно остановится не больше чем за n − 1 шагов.",
						"Если при > 2 делать l += 1: сначала 10 − 1 = 9 > 2 даст l = 1, затем 10 − 7 = 3 > 2 выбросит и число 7 (l = 2), а 10 − 9 = 1 < 2 завершит цикл без ответа. Оба хода уменьшают разность, поэтому противоположные указатели здесь не работают.",
						"На первых трёх проверках разность равна 9, 8 и 6 (всегда > 2), поэтому l остаётся на 0, и указатель r проходит мимо числа 9 к нулю.",
					},
				},
				{
					ID:       "tp4-two-sum",
					Type:     "code",
					Prompt:   "В решении Two Sum (найти два разных индекса с суммой X) через dict (Hash Table) поменяли порядок строк в цикле. Что вернёт вызов two_sum([3, 2, 4], 6)?",
					Language: "python",
					Code: `def two_sum(nums, X):
    seen = {}
    for i, x in enumerate(nums):
        seen[x] = i
        if X - x in seen:
            return [seen[X - x], i]
    return None`,
					Options: []string{"[1, 2]", "[0, 0]", "None", "[0, 1]"},
					Answer:  1,
					Explain: "1. На первом шаге цикла (i = 0, x = 3) код сначала записывает seen[3] = 0. 2. Затем проверяет условие X − x in seen, то есть 6 − 3 = 3 in seen. Ключ 3 уже лежит в dict! 3. Код возвращает [seen[3], 0], то есть [0, 0]: элемент 3 сложился сам с собой. 4. Верный порядок: сначала искать X − x среди ранее записанных элементов, и только потом добавлять x в seen (тогда вызов вернёт [1, 2]).",
					OptionExplains: []string{
						"[1, 2] это верный ответ (2 + 4 = 6), который получился бы, если бы проверка X − x in seen стояла до записи seen[x] = i.",
						"",
						"На самом первом шаге i = 0 ключ 3 уже записан в seen, поэтому проверка 6 − 3 in seen сразу срабатывает и не доходит до return None.",
						"Для индекса 0 и индекса 1 числа 3 и 2 дают сумму 5 != 6; индекс 0 на первом шаге находит сам себя.",
					},
				},
				{
					ID:      "tp4-compress-len",
					Type:    "short",
					Prompt:  `LeetCode 443: chars = ["a", "a", "b", "c", "c", "c", "c", "c", "c", "c", "c", "c", "c", "c"] (две "a", одна "b" и одиннадцать "c"). Какое число вернёт функция compress(chars)?`,
					Answer:  "6",
					Explain: `1. Первая группа "aa" (длина 2) записывается как символ и длина: "a", "2" (2 ячейки). 2. Вторая группа "b" (длина 1) записывается без цифры: "b" (1 ячейка). 3. Третья группа из одиннадцати "c" (длина 11) записывается как символ и две цифры числа 11: "c", "1", "1" (3 ячейки). 4. Вместе в начале chars окажется ["a", "2", "b", "c", "1", "1"], функция вернёт 2 + 1 + 3 = 6.`,
					CommonMistakes: map[string]string{
						"7":  `Ошибка на группе из одной "b": для группы длины 1 цифру "1" писать не нужно, поэтому получается "a2bc11" (6 ячеек), а не "a2b1c11" (7 ячеек).`,
						"5":  `Число 11 состоит из двух цифр ("1" и "1") и занимает две ячейки в chars, а не одну, поэтому длина равна 2 + 1 + 3 = 6, а не 5.`,
						"3":  `3 это количество групп ("aa", "b", "c...c"), а функция возвращает длину сжатой записи в Array chars.`,
						"14": "14 это исходная длина Array chars до сжатия, а не длина записанного префикса.",
					},
					WrongHint: `Запишите подряд символы каждой группы: группа длины 1 пишется без цифры, а двузначная длина 11 занимает две отдельные ячейки ("1" и "1").`,
				},
				{
					ID:       "tp4-count-row",
					Type:     "code",
					Prompt:   "Функция count(a, x) считает количество пар (i, j) с i < j и суммой a[i] + a[j] ≤ x в отсортированном Array a. Что нужно вписать вместо ___?",
					Language: "python",
					Code: `lo, hi = 0, len(a) - 1
res = 0
while lo < hi:
    if a[lo] + a[hi] <= x:
        res += ___
        lo += 1
    else:
        hi -= 1
return res`,
					Options: []string{"1", "hi", "hi - lo", "hi - lo + 1"},
					Answer:  2,
					Explain: "1. Если a[lo] + a[hi] ≤ x, то для любого индекса k от lo + 1 до hi верно a[k] ≤ a[hi], а значит a[lo] + a[k] ≤ a[lo] + a[hi] ≤ x. 2. Поэтому к элементу a[lo] подходят все элементы окна с индексами от lo + 1 до hi включительно. 3. Число таких индексов равно hi − (lo + 1) + 1 = hi − lo. После этого указатель lo сдвигается на 1, и каждая подходящая пара учитывается ровно один раз.",
					OptionExplains: []string{
						"1 посчитает только пару (lo, hi) и пропустит все остальные подходящие пары вида (lo, k) при lo < k < hi, когда lo сдвинется вправо.",
						"hi добавит также пары с элементами левее lo (от 0 до lo − 1), которые уже были учтены на прошлых шагах, и пару (lo, lo).",
						"",
						"hi − lo + 1 на 1 больше нужного: туда попадает лишняя пара (lo, lo) элемента с самим собой.",
					},
				},
				{
					ID:     "tp4-count-bounds",
					Type:   "choice",
					Prompt: "Codeforces 1538C: count(x) возвращает число пар (i, j) с i < j и суммой ≤ x. Ученик вычисляет ответ для отрезка [l, r] формулой count(r) − count(l). На каком тесте его ответ будет неверным?",
					Options: []string{
						"a = [5, 1, 2], l = 4, r = 7",
						"Ни на одном: count(r) − count(l) всегда совпадает с верным ответом",
						"a = [2, 5, 5, 1, 1], l = 9, r = 13",
						"a = [5, 1, 2, 4, 3], l = 5, r = 8",
					},
					Answer:  3,
					Explain: "1. Нужно оставить пары с суммой от l до r включительно, то есть убрать пары с суммой строго меньше l (для целых чисел это ≤ l − 1). 2. Вычитание count(l) убирает также пары с суммой ровно l. 3. В тесте a = [5, 1, 2, 4, 3], l = 5, r = 8 есть две пары с суммой 5: 1 + 4 = 5 и 2 + 3 = 5. Всего пар ≤ 8 ровно 9, ≤ 4 ровно 2 (верный ответ 9 − 2 = 7), но count(5) = 4, и ошибочная формула даст 9 − 4 = 5.",
					OptionExplains: []string{
						"В [5, 1, 2] суммы пар равны 3, 6 и 7: пар с суммой ровно l = 4 нет, поэтому count(4) = 1 совпадает с count(3) = 1, и ошибка не проявляется.",
						"Если в Array есть пара с суммой ровно l, функция count(l) включает её и лишний раз вычитает из ответа; нужна формула count(r) − count(l − 1).",
						"В [2, 5, 5, 1, 1] суммы пар равны 2, 3, 6, 7 и 10: пар с суммой ровно l = 9 нет, поэтому count(9) = 9 совпадает с count(8) = 9.",
						"",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Краткая теория Two Pointers", URL: "https://informatics.msk.ru/mod/page/view.php?id=16344", Source: "informatics.msk.ru"},
				{Title: "14 шаблонов задач: когда нужны Two Pointers", URL: "https://tproger.ru/translations/14-templates-to-answer-interview-questions", Source: "Tproger"},
				{Title: "Задачи с тегом Two Pointers, рейтинг от 800 до 1200", URL: "https://codeforces.com/problemset?tags=two+pointers,800-1200", Source: "Codeforces"},
				{Title: "ITMO Academy: Two Pointers", URL: "https://codeforces.com/edu/course/2/lesson/9", Source: "Codeforces EDU (нужен вход)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "tp4-compress",
					Title: "String Compression: чтения и записи",
					Frames: []sets.FigureFrame{
						{Caption: "Первая группа начинается в ячейке 0. Счётчик чтений показывает число продвижений read, без повторных проверок границ группы.", Rows: []sets.FigureRow{
							{Cells: []any{"a", "a", "a", "b", "b"}, Pointers: &sets.Pointers{{Name: "write", Cell: 0}, {Name: "read", Cell: 0}}},
							{Label: "Прочитано", Cells: []any{0}},
							{Label: "Записи", Cells: []any{0}},
						}},
						{Caption: "Группа a a a прочитана: read увеличился три раза и стоит в ячейке 3. Проверка следующей b завершила группу.", Rows: []sets.FigureRow{
							{Cells: []any{"a", "a", "a", "b", "b"}, Pointers: &sets.Pointers{{Name: "write", Cell: 0}, {Name: "read", Cell: 3}}, Window: &[2]int{0, 2}},
							{Label: "Прочитано", Cells: []any{3}},
							{Label: "Записи", Cells: []any{0}},
						}},
						{Caption: "Записали a и 3: две записи в ячейки 0 и 1. write = 2, read = 3: запись не обогнала чтение. Ячейка 2 не входит в готовую часть.", Rows: []sets.FigureRow{
							{Cells: []any{"a", "3", "a", "b", "b"}, Marked: []int{0, 1}, Dimmed: []int{2}, Pointers: &sets.Pointers{{Name: "write", Cell: 2}, {Name: "read", Cell: 3}}},
							{Label: "Прочитано", Cells: []any{3}},
							{Label: "Записи", Cells: []any{2}},
						}},
						{Caption: "Вторая группа b b прочитана: ещё два продвижения read. read = 5 стоит за концом chars: обработаны все пять элементов.", Rows: []sets.FigureRow{
							{Cells: []any{"a", "3", "a", "b", "b"}, Dimmed: []int{2}, Pointers: &sets.Pointers{{Name: "write", Cell: 2}}, Window: &[2]int{3, 4}},
							{Label: "Прочитано", Cells: []any{5}},
							{Label: "Записи", Cells: []any{2}},
						}},
						{Caption: "Записали b и 2. Итог: 5 прочитанных элементов, 4 записи, две группы. write = 4, read = 5 за концом chars: запись не обогнала чтение. Ответ это первые четыре ячейки.", Rows: []sets.FigureRow{
							{Cells: []any{"a", "3", "b", "2", "b"}, Marked: []int{2, 3}, Dimmed: []int{4}, Pointers: &sets.Pointers{{Name: "write", Cell: 4}}},
							{Label: "Прочитано", Cells: []any{5}},
							{Label: "Записи", Cells: []any{4}},
						}},
					},
				},
				{
					ID:    "tp4-wrong-move",
					Title: "Two Pointers: одинаковая цена, разная правильность хода",
					Frames: []sets.FigureFrame{
						{Caption: "До хода l = 1, r = 4: 4 + 10 = 14, меньше 15. В обоих вариантах одно вычисление суммы и один сдвиг. Верный ход l += 1 исключает 4: с числами окна правее него оно даёт не больше 14. Ошибка r -= 1 теряет пару 5 + 10.", Rows: []sets.FigureRow{
							{Label: "верно", Cells: []any{1, 4, 5, 7, 10, 12, 16}, Marked: []int{2, 4}, Dimmed: []int{0, 1, 5, 6}, Pointers: &sets.Pointers{{Name: "l", Cell: 2}, {Name: "r", Cell: 4}}, Window: &[2]int{2, 4}},
							{Label: "ошибка", Cells: []any{1, 4, 5, 7, 10, 12, 16}, Marked: []int{4}, Dimmed: []int{0, 5, 6}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 3}}, Window: &[2]int{1, 3}},
							{Label: "Вычисления суммы", Cells: []any{1}},
							{Label: "Сдвиги за ход", Cells: []any{1}},
						}},
					},
				},
			},
		},
	},
}
