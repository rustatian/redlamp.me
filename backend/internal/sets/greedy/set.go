// Package greedy is the learning set "Greedy".
package greedy

import (
	_ "embed"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

//go:embed chapter1.html
var lesson1 string

//go:embed chapter2.html
var lesson2 string

// Set is the content of the learning set.
var Set = sets.LearningSet{
	Slug:    "greedy",
	Title:   "Greedy",
	Group:   "Жадные алгоритмы",
	Summary: "Когда локально лучший шаг даёт лучший итоговый ответ? Научимся проверять жадные правила контрпримерами, доказывать их заменой и выбирать отрезки и границы за один проход.",
	Topics:  []string{"Greedy", "Sorting", "Array", "Two Pointers"},
	Chapters: []sets.Chapter{
		{
			Title:         "Greedy выбор и доказательство заменой",
			Summary:       "Проверим на монетах, когда жадный шаг ошибается. Затем докажем жадный выбор заменой для пар, коробок с ценностью и распределения по двум городам.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "two-pointers", Chapter: 3}},
			Lesson:        lesson1,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/assign-cookies/",
					Number:     new(int64(455)),
					Title:      "Assign Cookies",
					Difficulty: "easy",
					Topics:     []string{"Array", "Two Pointers", "Greedy", "Sorting"},
					Note:       "Упорядочите g и s по возрастанию и отдавайте самому скромному ребёнку самое маленькое подходящее печенье. Замена крупного печенья на меньшее подходящее не уменьшает число довольных детей. Время: O(n log n + m log m) для n детей и m печений. Память: O(n + m) на копии для sorted и работу Timsort (при Sorting на месте убираются свои копии, остаётся до O(n + m) внутри Timsort).",
					Statement: `<p>Вы раздаёте печенье детям. У каждого ребёнка есть запрос <code>g[i]</code> - наименьший размер печенья, которому он обрадуется. У каждого печенья есть размер <code>s[j]</code>. Если <code>s[j] ≥ g[i]</code>, печенье <code>j</code> можно отдать ребёнку <code>i</code>, и он станет довольным. Каждому ребёнку можно дать не больше одного печенья.</p><p>Верните наибольшее число детей, которых удастся порадовать.</p><p>Метод класса <code>Solution</code>: <code>def findContentChildren(self, g: list[int], s: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> g = [1,2,3], s = [1,1]
<strong>Выход:</strong> 1</pre><p>У трёх детей запросы 1, 2 и 3, а оба печенья размера 1. Подойдёт только ребёнку с запросом 1.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> g = [1,2], s = [1,2,3]
<strong>Выход:</strong> 2</pre><p>Обоим детям хватит печенья.</p><h3>Ограничения</h3><ul><li><code>1 ≤ g.length ≤ 3 · 10<sup>4</sup></code>.</li><li><code>0 ≤ s.length ≤ 3 · 10<sup>4</sup></code>.</li><li><code>1 ≤ g[i], s[j] ≤ 2<sup>31</sup> − 1</code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "findContentChildren", Cases: []sets.TestCase{
						{Input: "[[1,2,3],[1,1]]", Expected: new("1")},
						{Input: "[[1,2],[1,2,3]]", Expected: new("2")},
						{Input: "[[2,3,5],[1,2,4]]", Expected: new("2")},
						{Input: "[[1,3],[]]", Expected: new("0")},
						{Input: "[[5,2,3],[1,2,2]]", Expected: new("1")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/maximum-units-on-a-truck/",
					Number:     new(int64(1710)),
					Title:      "Maximum Units on a Truck",
					Difficulty: "easy",
					Topics:     []string{"Array", "Greedy", "Sorting"},
					Note:       "Все коробки занимают по одному месту, поэтому выгодно брать типы с наибольшим числом предметов в коробке. Упорядочите boxTypes по убыванию второго числа и берите min(count, truckSize). Время: O(n log n) для n типов коробок. Память: O(n) для sorted и работы Timsort.",
					Statement: `<p>Нужно погрузить коробки в грузовик. Дан список типов <code>boxTypes</code>, где <code>boxTypes[i] = [numberOfBoxes, numberOfUnitsPerBox]</code>: сначала число доступных коробок этого типа, затем число предметов в каждой такой коробке.</p><p>Также дано число <code>truckSize</code> - наибольшее количество коробок, которое помещается в грузовик. Все коробки занимают по одному месту. Верните наибольшее суммарное число предметов, которое можно увезти.</p><p>Метод класса <code>Solution</code>: <code>def maximumUnits(self, boxTypes: list[list[int]], truckSize: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> boxTypes = [[1,3],[2,2],[3,1]], truckSize = 4
<strong>Выход:</strong> 8</pre><p>Берём 1 коробку по 3 предмета, 2 коробки по 2 предмета и 1 коробку по 1 предмету: 1 · 3 + 2 · 2 + 1 · 1 = 8.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> boxTypes = [[5,10],[2,5],[4,7],[3,9]], truckSize = 10
<strong>Выход:</strong> 91</pre><p>Берём 5 коробок по 10, 3 по 9 и 2 по 7: 50 + 27 + 14 = 91.</p><h3>Ограничения</h3><ul><li><code>1 ≤ boxTypes.length ≤ 1000</code>.</li><li><code>1 ≤ numberOfBoxes, numberOfUnitsPerBox ≤ 1000</code>.</li><li><code>1 ≤ truckSize ≤ 10<sup>6</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "maximumUnits", Cases: []sets.TestCase{
						{Input: "[[[1,3],[2,2],[3,1]],4]", Expected: new("8")},
						{Input: "[[[5,10],[2,5],[4,7],[3,9]],10]", Expected: new("91")},
						{Input: "[[[2,5]],10]", Expected: new("10")},
						{Input: "[[[3,4],[2,6]],2]", Expected: new("12")},
						{Input: "[[[1,1],[1,100]],1]", Expected: new("100")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/best-time-to-buy-and-sell-stock-ii/",
					Number:     new(int64(122)),
					Title:      "Best Time to Buy and Sell Stock II",
					Difficulty: "medium",
					Topics:     []string{"Array", "Dynamic Programming", "Greedy"},
					Note:       "Любой подъём от дня i до дня j равен сумме дневных разностей. Сложите все положительные шаги prices[i] − prices[i − 1]. Время: O(n) за один проход. Память: O(1), только переменная прибыли.",
					Statement: `<p>Дан Array целых чисел <code>prices</code>, где <code>prices[i]</code> - цена акции в день <code>i</code>.</p><p>В каждый день можно купить или продать акцию, но одновременно у вас может быть не больше одной акции. Разрешается купить акцию и сразу продать её в тот же день. Верните наибольшую прибыль, которую можно получить.</p><p>Метод класса <code>Solution</code>: <code>def maxProfit(self, prices: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> prices = [7,1,5,3,6,4]
<strong>Выход:</strong> 7</pre><p>Покупаем за 1 и продаём за 5 (прибыль 4), затем покупаем за 3 и продаём за 6 (прибыль 3). Итого 4 + 3 = 7.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> prices = [1,2,3,4,5]
<strong>Выход:</strong> 4</pre><p>Покупаем в день 0 за 1 и продаём в день 4 за 5. Прибыль равна 4.</p><h3>Пример 3</h3><pre><strong>Вход:</strong> prices = [7,6,4,3,1]
<strong>Выход:</strong> 0</pre><p>Цена только падает, поэтому лучше не покупать.</p><h3>Ограничения</h3><ul><li><code>1 ≤ prices.length ≤ 3 · 10<sup>4</sup></code>.</li><li><code>0 ≤ prices[i] ≤ 10<sup>4</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "maxProfit", Cases: []sets.TestCase{
						{Input: "[[7,1,5,3,6,4]]", Expected: new("7")},
						{Input: "[[1,2,3,4,5]]", Expected: new("4")},
						{Input: "[[7,6,4,3,1]]", Expected: new("0")},
						{Input: "[[5]]", Expected: new("0")},
						{Input: "[[1,4,7]]", Expected: new("6")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/two-city-scheduling/",
					Number:     new(int64(1029)),
					Title:      "Two City Scheduling",
					Difficulty: "medium",
					Topics:     []string{"Array", "Greedy", "Sorting"},
					Note:       "Для пары людей выгоднее отправить i в A, а j в B, когда a_i − b_i ≤ a_j − b_j. Упорядочите по a − b: первая половина едет в A, вторая в B. Время: O(n log n) для 2n человек. Память: O(n) для sorted и работы Timsort.",
					Statement: `<p>Компания приглашает <code>2n</code> кандидатов на собеседование. Для каждого кандидата <code>i</code> даны две цены <code>costs[i] = [aCost, bCost]</code>: стоимость перелёта в город A и в город B.</p><p>Нужно отправить ровно <code>n</code> человек в город A и ровно <code>n</code> человек в город B. Верните наименьшую общую стоимость всех перелётов.</p><p>Метод класса <code>Solution</code>: <code>def twoCitySchedCost(self, costs: list[list[int]]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> costs = [[10,20],[30,200],[400,50],[30,20]]
<strong>Выход:</strong> 110</pre><p>Первого и второго отправляем в город A (10 + 30), третьего и четвёртого - в город B (50 + 20). Итого 110.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> costs = [[259,770],[448,54],[926,667],[184,139],[840,118],[577,469]]
<strong>Выход:</strong> 1859</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> costs = [[515,563],[451,713],[537,709],[343,819],[855,779],[457,60],[650,359],[631,42]]
<strong>Выход:</strong> 3086</pre><h3>Ограничения</h3><ul><li><code>2n == costs.length</code>, длина чётная.</li><li><code>2 ≤ costs.length ≤ 100</code>.</li><li><code>1 ≤ aCost, bCost ≤ 1000</code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "twoCitySchedCost", Cases: []sets.TestCase{
						{Input: "[[[10,20],[30,200],[400,50],[30,20]]]", Expected: new("110")},
						{Input: "[[[259,770],[448,54],[926,667],[184,139],[840,118],[577,469]]]", Expected: new("1859")},
						{Input: "[[[515,563],[451,713],[537,709],[343,819],[855,779],[457,60],[650,359],[631,42]]]", Expected: new("3086")},
						{Input: "[[[10,20],[30,200]]]", Expected: new("50")},
						{Input: "[[[100,100],[100,100]]]", Expected: new("200")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "gr1-coins", Type: "short", Prompt: "В кассе есть монеты [1, 3, 4]. Сколько монет выдаст Greedy (брать самую крупную не больше остатка) для суммы 6?", Answer: "3",
					Explain: "Greedy берёт 4, остаётся 2, затем добирает 1 и 1. Получается 3 монеты (4 + 1 + 1), хотя оптимум равен 2 монетам (3 + 3).",
					CommonMistakes: map[string]string{
						"2": "Это наименьшее возможное число монет (3 + 3). Вопрос спрашивает, сколько монет выдаст именно Greedy.",
						"6": "Столько монет вышло бы из одних единиц. Greedy сначала берёт 4.",
					},
					WrongHint: "Сделайте жадный шаг буквально: сначала возьмите самую крупную монету ≤ 6, потом посмотрите на остаток.",
				},
				{
					ID: "gr1-cookies", Type: "short", Prompt: "Запросы детей g = [2, 3, 5], размеры печений s = [1, 2, 4]. Сколько максимум детей удастся порадовать?", Answer: "2",
					Explain: "Печенье 1 никому не подходит. Ребёнку 2 отдаём печенье 2, ребёнку 3 отдаём печенье 4. Ребёнку 5 печенья не осталось, итого 2.",
					CommonMistakes: map[string]string{
						"1": "Если отдать печенье 4 ребёнку 2, то ребёнку 3 останется 2 и он не обрадуется. Отдавайте самое маленькое подходящее печенье.",
						"3": "Печенье 1 меньше запроса 2, а для запроса 5 нет печенья размера ≥ 5.",
					},
					WrongHint: "Упорядочите оба списка по возрастанию и отбросьте печенье меньше самого скромного запроса.",
				},
				{
					ID: "gr1-swap-rule", Type: "choice", Prompt: "Два человека имеют цены билетов [a_i, b_i]. По какому ключу упорядочить по возрастанию, чтобы первая половина ехала в город A за минимальную сумму?",
					Options: []string{"a_i", "a_i − b_i", "b_i − a_i"}, Answer: 1,
					Explain: "Сравнение a_i + b_j ≤ a_j + b_i переносится в a_i − b_i ≤ a_j − b_j. Чем меньше a_i − b_i, тем выгоднее отправить человека в город A.",
					OptionExplains: []string{
						"Цена только в A не учитывает потерю в B: для [[10, 20], [30, 200]] выбор по a_i даст 10 + 200 = 210 вместо 30 + 20 = 50.",
						"",
						"С ключом b_i − a_i по возрастанию в начале окажутся те, кому дешевле город B, а не город A.",
					},
				},
				{
					ID: "gr1-two-city-calc", Type: "short", Prompt: "Даны цены [[10, 20], [30, 200], [400, 50], [30, 20]]. Какова минимальная общая стоимость отправки двоих в A и двоих в B?", Answer: "110",
					Explain: "Разности a − b равны −10, −170, 350 и 10. Два наименьших значения (−170 и −10) едут в A (30 + 10 = 40), остальные двое в B (20 + 50 = 70). Итого 110.",
					CommonMistakes: map[string]string{
						"290": "Так получается, если отправить в A пары [10, 20] и [30, 20], забыв про 200 в городе B (10 + 30 + 200 + 50 = 290).",
						"130": "Вы отправили в A [30, 200] и [30, 20] (30 + 30 + 20 + 50 = 130). Замените [30, 20] на [10, 20]: её разность −10 меньше 10.",
					},
					WrongHint: "Посчитайте a − b для каждой из четырёх пар и отправьте в город A две пары с наименьшей разностью.",
				},
				{
					ID: "gr1-truck-sort", Type: "code", Prompt: "В Maximum Units on a Truck элемент box = [число коробок, предметов в коробке]. Какой ключ нужен для Sorting по убыванию?", Language: "python", Code: "boxTypes.sort(key=___, reverse=True)",
					Options: []string{"lambda box: box[0]", "lambda box: box[1]", "lambda box: box[0] * box[1]"}, Answer: 1,
					Explain: "Каждая коробка занимает ровно 1 место в грузовике, поэтому нужно максимизировать число предметов в одной коробке, то есть box[1].",
					OptionExplains: []string{
						"box[0] - это количество коробок на складе. Много коробок по 1 предмету хуже одной коробки по 100 предметов.",
						"",
						"Произведение box[0] * box[1] - суммарный запас типа. Тип [100, 2] даст 200, но одна его коробка приносит всего 2 предмета против 10 у [1, 10].",
					},
				},
				{
					ID: "gr1-knapsack-trap", Type: "choice", Prompt: "Почему выбор по ценности одной коробки верен в Maximum Units on a Truck, но выбор по цене за килограмм может ошибиться для целых вещей разного веса?",
					Options: []string{
						"В грузовике каждая коробка занимает ровно 1 место, поэтому замена одной коробки на другую не оставляет пустого места",
						"В грузовике числа коробок всегда меньше 1000",
						"При разных весах нельзя использовать Sorting",
					}, Answer: 0,
					Explain: "При равном весе 1 любую коробку можно заменить на более ценную без нарушения вместимости. При разных весах предмет с высокой ценой за килограмм может оставить неудобный остаток, как вес 3 ценности 5 при вместимости 4 против двух вещей веса 2 ценности 3.",
					OptionExplains: []string{
						"",
						"Граница 1000 влияет на скорость, а не на правильность жадного правила: контрпример с весами 3, 2, 2 работает и на трёх вещах.",
						"Упорядочить по цене за килограмм можно, но получившийся ответ не гарантированно оптимален.",
					},
				},
				{
					ID: "gr1-stock", Type: "short", Prompt: "Цены акции по дням: [7, 1, 5, 3, 6, 4]. Какую наибольшую прибыль можно получить при любом числе сделок (держа не больше одной акции)?", Answer: "7",
					Explain: "Собираем все положительные дневные шаги: (5 − 1) + (6 − 3) = 4 + 3 = 7.",
					CommonMistakes: map[string]string{
						"5": "5 - прибыль одной сделки (купить за 1, продать за 6). Здесь разрешено делать несколько сделок подряд.",
						"4": "Вы учли только сделку 1 → 5 и пропустили, что после продажи за 5 можно снова купить за 3 и продать за 6.",
					},
					WrongHint: "Сложите все соседние разности prices[i] − prices[i − 1], которые больше нуля.",
				},
				{
					ID: "gr1-proof-way", Type: "choice", Prompt: "Как убедительно опровергнуть придуманное жадное правило?",
					Options: []string{
						"Привести один маленький контрпример, где другой допустимый выбор даёт лучший ответ",
						"Проверить правило на трёх случайных входах длины 5",
						"Доказать, что правило работает за время O(n)",
					}, Answer: 0,
					Explain: "Greedy обязан быть верен на всех допустимых входах. Одного верного контрпримера достаточно, чтобы отбросить правило.",
					OptionExplains: []string{
						"",
						"Даже если правило угадало три случайных входа, оно может ошибиться на четвёртом.",
						"Скорость O(n) ничего не говорит о правильности ответа.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Введение в Greedy", URL: "https://usaco.guide/bronze/intro-greedy", Source: "USACO Guide (англ.)"},
				{Title: "Упорядочивание списков по ключу: sort и sorted", URL: "https://docs.python.org/3.14/howto/sorting.html", Source: "Python docs (англ.)"},
				{Title: "Greedy: примеры и границы применимости", URL: "https://ru.wikipedia.org/wiki/%D0%96%D0%B0%D0%B4%D0%BD%D1%8B%D0%B9_%D0%B0%D0%BB%D0%B3%D0%BE%D1%80%D0%B8%D1%82%D0%BC", Source: "Википедия"},
			},
			Figures: []sets.Figure{
				{ID: "gr1-exchange", Title: "Подбор самого маленького подходящего печенья", Frames: []sets.FigureFrame{
					{Caption: "После Sorting: g = [2, 3, 5], s = [1, 2, 4]. Ставим i = 0 и j = 0.", Rows: []sets.FigureRow{
						{Label: "g", Cells: []any{2, 3, 5}, Pointers: &sets.Pointers{{Name: "i", Cell: 0}}},
						{Label: "s", Cells: []any{1, 2, 4}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
					}},
					{Caption: "s[0] = 1 < g[0] = 2: печенье мало даже для самого скромного из оставшихся, сдвигаем j.", Rows: []sets.FigureRow{
						{Label: "g", Cells: []any{2, 3, 5}, Pointers: &sets.Pointers{{Name: "i", Cell: 0}}},
						{Label: "s", Cells: []any{1, 2, 4}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
					}},
					{Caption: "s[1] = 2 ≥ g[0] = 2: отдаём печенье ребёнку i = 0. Всего довольных: 1.", Rows: []sets.FigureRow{
						{Label: "g", Cells: []any{2, 3, 5}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 0}}},
						{Label: "s", Cells: []any{1, 2, 4}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}},
					}},
					{Caption: "s[2] = 4 ≥ g[1] = 3: отдаём печенье ребёнку i = 1. Всего довольных: 2.", Rows: []sets.FigureRow{
						{Label: "g", Cells: []any{2, 3, 5}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}},
						{Label: "s", Cells: []any{1, 2, 4}, Marked: []int{2}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
					}},
					{Caption: "Печенье закончилось. Итого довольных детей: 2.", Rows: []sets.FigureRow{
						{Label: "g", Cells: []any{2, 3, 5}, Marked: []int{0, 1}, Dimmed: []int{2}},
						{Label: "s", Cells: []any{1, 2, 4}, Dimmed: []int{0, 1, 2}},
					}},
				}},
			},
		},
		{
			Title:         "Отрезки, границы и доказательство «не хуже»",
			Summary:       "Выберем максимум непересекающихся отрезков и разберём, почему другие порядки ошибаются. Освоим приём «жадный не отстаёт» для прыжков, разбиения строки и кругового маршрута.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "prefix-sums", Chapter: 1}},
			Lesson:        lesson2,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/non-overlapping-intervals/",
					Number:     new(int64(435)),
					Title:      "Non-overlapping Intervals",
					Difficulty: "medium",
					Topics:     []string{"Array", "Dynamic Programming", "Greedy", "Sorting"},
					Note:       "Удалить минимум отрезков значит оставить максимум непересекающихся. Упорядочите отрезки по правому концу и берите каждый отрезок с start ≥ last_end. Время: O(n log n) из-за Sorting. Память: O(n) для sorted и работы Timsort.",
					Statement: `<p>Дан список отрезков <code>intervals</code>, где <code>intervals[i] = [start, end]</code>. Верните наименьшее число отрезков, которое нужно удалить, чтобы оставшиеся отрезки не пересекались.</p><p>Отрезки, касающиеся только одной граничной точкой (например, <code>[1, 2]</code> и <code>[2, 3]</code>), считаются <strong>непересекающимися</strong>.</p><p>Метод класса <code>Solution</code>: <code>def eraseOverlapIntervals(self, intervals: list[list[int]]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> intervals = [[1,2],[2,3],[3,4],[1,3]]
<strong>Выход:</strong> 1</pre><p>Если удалить <code>[1, 3]</code>, остальные три отрезка не пересекаются.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> intervals = [[1,2],[1,2],[1,2]]
<strong>Выход:</strong> 2</pre><p>Придётся удалить два отрезка <code>[1, 2]</code>, оставив один.</p><h3>Пример 3</h3><pre><strong>Вход:</strong> intervals = [[1,2],[2,3]]
<strong>Выход:</strong> 0</pre><p>Отрезки касаются в точке 2 и не пересекаются.</p><h3>Ограничения</h3><ul><li><code>1 ≤ intervals.length ≤ 10<sup>5</sup></code>.</li><li><code>intervals[i].length == 2</code>.</li><li><code>−5 · 10<sup>4</sup> ≤ start &lt; end ≤ 5 · 10<sup>4</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "eraseOverlapIntervals", Cases: []sets.TestCase{
						{Input: "[[[1,2],[2,3],[3,4],[1,3]]]", Expected: new("1")},
						{Input: "[[[1,2],[1,2],[1,2]]]", Expected: new("2")},
						{Input: "[[[1,2],[2,3]]]", Expected: new("0")},
						{Input: "[[[0,10],[1,2],[3,4]]]", Expected: new("1")},
						{Input: "[[[0,5],[4,6],[5,10]]]", Expected: new("1")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/jump-game/",
					Number:     new(int64(55)),
					Title:      "Jump Game",
					Difficulty: "medium",
					Topics:     []string{"Array", "Dynamic Programming", "Greedy"},
					Note:       "Храните самую правую достижимую позицию reach. Если i > reach, ячейка i и конец недостижимы; иначе обновите reach = max(reach, i + nums[i]). Время: O(n) за один проход. Память: O(1) для одной границы reach.",
					Statement: `<p>Дан Array неотрицательных целых чисел <code>nums</code>. Вы начинаете в индексе <code>0</code>. Каждый элемент <code>nums[i]</code> задаёт максимальную длину прыжка из позиции <code>i</code> вправо.</p><p>Верните <code>True</code>, если можно дойти до последнего индекса, и <code>False</code> иначе.</p><p>Метод класса <code>Solution</code>: <code>def canJump(self, nums: list[int]) -&gt; bool</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [2,3,1,1,4]
<strong>Выход:</strong> True</pre><p>Прыгаем на 1 шаг из индекса 0 в индекс 1, затем на 3 шага в последний индекс.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [3,2,1,0,4]
<strong>Выход:</strong> False</pre><p>Из любой достижимой позиции дальше индекса 3 не прыгнуть, потому что <code>nums[3] = 0</code>.</p><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>4</sup></code>.</li><li><code>0 ≤ nums[i] ≤ 10<sup>5</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "canJump", Cases: []sets.TestCase{
						{Input: "[[2,3,1,1,4]]", Expected: new("True")},
						{Input: "[[3,2,1,0,4]]", Expected: new("False")},
						{Input: "[[0]]", Expected: new("True")},
						{Input: "[[0,1]]", Expected: new("False")},
						{Input: "[[2,0,0]]", Expected: new("True")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/partition-labels/",
					Number:     new(int64(763)),
					Title:      "Partition Labels",
					Difficulty: "medium",
					Topics:     []string{"Hash Table", "Two Pointers", "String", "Greedy"},
					Note:       "Запишите последний индекс last[ch] для каждой буквы. Во втором проходе расширяйте границу end = max(end, last[s[i]]) и режьте кусок, как только i == end. Время: O(n) за два прохода. Память: O(1) сверх выходного списка, так как в словаре не больше 26 букв.",
					Statement: `<p>Дана строка <code>s</code> из строчных английских букв. Разбейте её на как можно больше непустых частей так, чтобы каждая буква встречалась не более чем в одной части. Соединение всех частей по порядку должно давать исходную строку <code>s</code>.</p><p>Верните список длин получившихся частей.</p><p>Метод класса <code>Solution</code>: <code>def partitionLabels(self, s: str) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> s = "ababcbacadefegdehijhklij"
<strong>Выход:</strong> [9,7,8]</pre><p>Разбиение: <code>"ababcbaca"</code>, <code>"defegde"</code>, <code>"hijhklij"</code>. Каждая буква лежит только в одной части.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> s = "eccbbbbdec"
<strong>Выход:</strong> [10]</pre><p>Буква <code>e</code> встречается в начале и почти в конце, а буква <code>c</code> тянет границу до последнего символа.</p><h3>Ограничения</h3><ul><li><code>1 ≤ s.length ≤ 500</code>.</li><li><code>s</code> состоит только из строчных английских букв.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "partitionLabels", Cases: []sets.TestCase{
						{Input: `["ababcbacadefegdehijhklij"]`, Expected: new("[9,7,8]")},
						{Input: `["eccbbbbdec"]`, Expected: new("[10]")},
						{Input: `["abacdd"]`, Expected: new("[3,1,2]")},
						{Input: `["a"]`, Expected: new("[1]")},
						{Input: `["abc"]`, Expected: new("[1,1,1]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/gas-station/",
					Number:     new(int64(134)),
					Title:      "Gas Station",
					Difficulty: "medium",
					Topics:     []string{"Array", "Greedy"},
					Note:       "Если сумма gas меньше суммы cost, ответа нет. Иначе при уходе бака в минус на станции i ни одна станция от start до i не подходит - ставьте start = i + 1 и tank = 0. Время: O(n) за один проход. Память: O(1), три счётчика.",
					Statement: `<p>Вдоль кругового маршрута расположены <code>n</code> заправок. На заправке <code>i</code> можно залить <code>gas[i]</code> литров топлива. Чтобы доехать от заправки <code>i</code> до следующей заправки <code>(i + 1) % n</code>, нужно <code>cost[i]</code> литров. Бак неограничен, вы стартуете с пустым баком.</p><p>Верните индекс заправки, с которой можно объехать весь круг по часовой стрелке один раз, или <code>-1</code>, если это невозможно. Если решение существует, оно гарантированно единственно.</p><p>Метод класса <code>Solution</code>: <code>def canCompleteCircuit(self, gas: list[int], cost: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> gas = [1,2,3,4,5], cost = [3,4,5,1,2]
<strong>Выход:</strong> 3</pre><p>Старт на заправке 3: 4 − 1 = 3, +5 − 2 = 6, +1 − 3 = 4, +2 − 4 = 2, +3 − 5 = 0. Круг пройден.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> gas = [2,3,4], cost = [3,4,3]
<strong>Выход:</strong> -1</pre><p>Всего топлива 9, а на круг нужно 10.</p><h3>Ограничения</h3><ul><li><code>n == gas.length == cost.length</code>.</li><li><code>1 ≤ n ≤ 10<sup>5</sup></code>.</li><li><code>0 ≤ gas[i], cost[i] ≤ 10<sup>4</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "canCompleteCircuit", Cases: []sets.TestCase{
						{Input: "[[1,2,3,4,5],[3,4,5,1,2]]", Expected: new("3")},
						{Input: "[[2,3,4],[3,4,3]]", Expected: new("-1")},
						{Input: "[[5,1,2,3,4],[4,4,1,5,1]]", Expected: new("4")},
						{Input: "[[0],[0]]", Expected: new("0")},
						{Input: "[[3,1,1],[1,2,2]]", Expected: new("0")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "gr2-interval-order", Type: "choice", Prompt: "В каком порядке нужно упорядочить отрезки [start, end], чтобы жадный выбор всегда оставлял максимум непересекающихся отрезков?",
					Options: []string{"По возрастанию начала start", "По возрастанию длины end - start", "По возрастанию правого конца end"}, Answer: 2,
					Explain: "Выбор отрезка с самым ранним концом освобождает время раньше всех остальных, поэтому после каждого шага жадный ответ не отстаёт от любого другого.",
					OptionExplains: []string{
						"Длинный отрезок [0, 10] начинается раньше всех, но перекрывает [1, 2] и [3, 4].",
						"Короткий отрезок [4, 6] пересекает оба отрезка [0, 5] и [5, 10] и снижает ответ с 2 до 1.",
						"",
					},
				},
				{
					ID: "gr2-shortest-trap", Type: "short", Prompt: "Даны отрезки [[0, 5], [4, 6], [5, 10]]. Сколько максимум непересекающихся отрезков можно оставить?", Answer: "2",
					Explain: "Отрезки [0, 5] и [5, 10] касаются в точке 5 и не пересекаются. Самый короткий отрезок [4, 6] мешает им обоим, его нужно пропустить.",
					CommonMistakes: map[string]string{
						"1": "Столько выходит, если взять самый короткий отрезок [4, 6] или считать [0, 5] и [5, 10] пересекающимися.",
						"3": "Отрезок [4, 6] пересекается и с [0, 5], и с [5, 10], поэтому все три взять нельзя.",
					},
					WrongHint: "Упорядочите по правому концу: сначала [0, 5], затем [4, 6], затем [5, 10]. Помните, что общая граница 5 допустима.",
				},
				{
					ID: "gr2-erase-count", Type: "short", Prompt: "Для intervals = [[1, 2], [2, 3], [3, 4], [1, 3]] какое наименьшее число отрезков нужно удалить?", Answer: "1",
					Explain: "По правому концу оставляем [1, 2], [2, 3] и [3, 4] - всего 3 отрезка. Удалить нужно 4 - 3 = 1 отрезок ([1, 3]).",
					CommonMistakes: map[string]string{
						"3": "3 - это число оставленных отрезков. Задача спрашивает, сколько отрезков удалить.",
						"2": "Достаточно удалить один отрезок [1, 3], остальные три касаются лишь в границах 2 и 3.",
					},
					WrongHint: "Сначала найдите максимум непересекающихся отрезков, затем вычтите его из общего числа 4.",
				},
				{
					ID: "gr2-jump-check", Type: "code", Prompt: "Какое условие в Jump Game точно означает, что до ячейки i и до конца добраться нельзя?", Language: "python", Code: "reach = 0\nfor i, step in enumerate(nums):\n    if ___:\n        return False\n    reach = max(reach, i + step)",
					Options: []string{"i > reach", "i == reach", "step == 0"}, Answer: 0,
					Explain: "Перед шагом reach - самый правый индекс, до которого можно допрыгнуть из 0..i - 1. Если i > reach, ячейка i недостижима.",
					OptionExplains: []string{
						"",
						"На самом первом шаге i = 0 и reach = 0, но из 0 мы ещё не прыгали. Равенство i == reach означает, что до i дойти можно.",
						"Через ноль можно перепрыгнуть (например, [2, 0, 0]), а ноль в последней ячейке вообще не мешает.",
					},
				},
				{
					ID: "gr2-partition-cut", Type: "short", Prompt: "На сколько частей алгоритм Partition Labels разобьёт строку \"abacdd\"?", Answer: "3",
					Explain: "Последние места: a → 2, b → 1, c → 3, d → 5. Получаем части \"aba\" (0..2), \"c\" (3..3) и \"dd\" (4..5) - всего 3 части.",
					CommonMistakes: map[string]string{
						"2": "Буква c не встречается ни раньше, ни позже, поэтому она образует отдельную часть длины 1.",
						"4": "Две буквы d обязаны лежать в одной части \"dd\", как и обе буквы a в \"aba\".",
					},
					WrongHint: "Выпишите последнее вхождение каждой буквы и делайте разрез, как только текущий индекс догонит end.",
				},
				{
					ID: "gr2-partition-when", Type: "choice", Prompt: "В Partition Labels когда можно закрыть текущий кусок на индексе i?",
					Options: []string{
						"Когда i == end, где end - максимум последних вхождений всех букв текущего куска",
						"Когда i == last[s[i]], то есть текущая буква больше не встретится",
						"Когда s[i] != s[i + 1]",
					}, Answer: 0,
					Explain: "Равенство i == end гарантирует, что ни одна из уже встреченных в куске букв не появится правее индекса i.",
					OptionExplains: []string{
						"",
						"В строке \"abac\" на индексе 1 буква b больше не встретится, но буква a из этого же куска стоит на индексе 2.",
						"В строке \"aba\" на индексе 0 соседняя буква b отличается от a, но резать нельзя: a повторится в индексе 2.",
					},
				},
				{
					ID: "gr2-gas-skip", Type: "choice", Prompt: "В Gas Station при старте на заправке 0 бак оставался ≥ 0 на станциях 0, 1, 2, а на станции 3 стал отрицательным. С какой заправки пробовать дальше?",
					Options: []string{"Со станции 1", "Со станции 3", "Со станции 4"}, Answer: 2,
					Explain: "В станции 1, 2 и 3 мы въезжали от старта 0 с неотрицательным запасом и всё равно заглохли на 3. При старте с пустым баком на любой из них остаток после 3 будет ещё меньше нуля, поэтому пробуем 4.",
					OptionExplains: []string{
						"К станции 1 мы пришли с запасом ≥ 0 и не прошли станцию 3. Без этого запаса станцию 3 тем более не пройти.",
						"Даже с запасом от 0..2 на станции 3 топлива не хватило, поэтому старт с пустым баком на 3 тоже уйдёт в минус.",
						"",
					},
				},
				{
					ID: "gr2-gas-total", Type: "short", Prompt: "Даны gas = [2, 3, 4] и cost = [3, 4, 3]. Что вернёт canCompleteCircuit?", Answer: "-1",
					Explain: "Сумма gas равна 9, а сумма cost равна 10. Топлива меньше, чем нужно на полный круг, поэтому ответ −1.",
					CommonMistakes: map[string]string{
						"2": "На заправке 2 баланс +1, но затем −1 и −1 уводят бак в минус: 1 → 0 → −1.",
						"0": "Уже на первом переезде со станции 0 баланс равен 2 − 3 = −1 < 0.",
					},
					WrongHint: "Сначала сравните общую сумму gas с общей суммой cost.",
				},
			},
			Links: []sets.Link{
				{Title: "Greedy с упорядочиванием", URL: "https://usaco.guide/silver/greedy-sorting", Source: "USACO Guide (англ.)"},
				{Title: "Задача о выборе заявок (Activity Selection)", URL: "https://en.wikipedia.org/wiki/Activity_selection_problem", Source: "Википедия (англ.)"},
				{Title: "Выбор непересекающихся отрезков", URL: "https://en.wikipedia.org/wiki/Interval_scheduling", Source: "Википедия (англ.)"},
			},
			Figures: []sets.Figure{
				{ID: "gr2-intervals", Title: "Выбор отрезков по возрастанию правого конца", Frames: []sets.FigureFrame{
					{Caption: "После Sorting по правому концу: [1,2], [2,3], [1,3], [3,4]. Берём первый [1,2], last_end = 2.", Rows: []sets.FigureRow{
						{Label: "отрезки", Cells: []any{"[1,2]", "[2,3]", "[1,3]", "[3,4]"}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 0}}},
						{Label: "end", Cells: []any{2, 3, 3, 4}, Marked: []int{0}},
					}},
					{Caption: "[2,3]: start = 2 ≥ last_end (2), оставляем. Новый last_end = 3.", Rows: []sets.FigureRow{
						{Label: "отрезки", Cells: []any{"[1,2]", "[2,3]", "[1,3]", "[3,4]"}, Marked: []int{0, 1}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}},
						{Label: "end", Cells: []any{2, 3, 3, 4}, Marked: []int{0, 1}},
					}},
					{Caption: "[1,3]: start = 1 < last_end (3), пересечение - удаляем отрезок.", Rows: []sets.FigureRow{
						{Label: "отрезки", Cells: []any{"[1,2]", "[2,3]", "[1,3]", "[3,4]"}, Marked: []int{0, 1}, Dimmed: []int{2}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}},
						{Label: "end", Cells: []any{2, 3, 3, 4}, Marked: []int{0, 1}, Dimmed: []int{2}},
					}},
					{Caption: "[3,4]: start = 3 ≥ last_end (3), оставляем. Новый last_end = 4.", Rows: []sets.FigureRow{
						{Label: "отрезки", Cells: []any{"[1,2]", "[2,3]", "[1,3]", "[3,4]"}, Marked: []int{0, 1, 3}, Dimmed: []int{2}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}},
						{Label: "end", Cells: []any{2, 3, 3, 4}, Marked: []int{0, 1, 3}, Dimmed: []int{2}},
					}},
					{Caption: "Оставили 3 из 4 отрезков. Минимум удалений: 4 − 3 = 1.", Rows: []sets.FigureRow{
						{Label: "отрезки", Cells: []any{"[1,2]", "[2,3]", "[1,3]", "[3,4]"}, Marked: []int{0, 1, 3}, Dimmed: []int{2}},
					}},
				}},
				{ID: "gr2-reach", Title: "Расширение достижимой границы reach", Frames: []sets.FigureFrame{
					{Caption: "Старт: nums = [2, 3, 1, 1, 4], reach = 0. Доступен отрезок [0..0].", Rows: []sets.FigureRow{
						{Label: "nums", Cells: []any{2, 3, 1, 1, 4}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 0}, {Name: "reach", Cell: 0}}, Window: &[2]int{0, 0}},
					}},
					{Caption: "i = 0: i + nums[0] = 2, reach = max(0, 2) = 2.", Rows: []sets.FigureRow{
						{Label: "nums", Cells: []any{2, 3, 1, 1, 4}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 0}, {Name: "reach", Cell: 2}}, Window: &[2]int{0, 2}},
					}},
					{Caption: "i = 1: i + nums[1] = 4, reach = max(2, 4) = 4. Достигли конца 4!", Rows: []sets.FigureRow{
						{Label: "nums", Cells: []any{2, 3, 1, 1, 4}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}, {Name: "reach", Cell: 4}}, Window: &[2]int{0, 4}},
					}},
				}},
			},
		},
	},
}
