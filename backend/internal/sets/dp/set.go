// Package dp is the learning set "Dynamic Programming".
package dp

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
	Slug:    "dynamic-programming",
	Title:   "Dynamic Programming",
	Group:   "Dynamic Programming",
	Summary: "Как не считать одну и ту же подзадачу миллион раз? Освоим состояния, базу и переходы в одномерном Dynamic Programming, ускорим переходы через Prefix Sum и решим 0/1 Knapsack.",
	Topics:  []string{"Dynamic Programming", "Array", "Prefix Sum", "Two Pointers"},
	Chapters: []sets.Chapter{
		{
			Title:         "Одномерное Dynamic Programming: состояния и переходы",
			Summary:       "Заменим медленную Recursion таблицей dp, разберём выбор «взять или пропустить» и решим задачу о размене монет, где Greedy ошибается.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 1}, {Set: "greedy", Chapter: 1}},
			Lesson:        lesson1,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/climbing-stairs/",
					Number:     new(int64(70)),
					Title:      "Climbing Stairs",
					Difficulty: "easy",
					Topics:     []string{"Math", "Dynamic Programming"},
					Note:       "На ступеньку i можно попасть с i − 1 или с i − 2, поэтому dp[i] = dp[i − 1] + dp[i − 2] с базой dp[0] = 1, dp[1] = 1. Время: O(n). Память: O(1) при хранении двух последних значений (или O(n) для таблицы).",
					Statement: `<p>Вы поднимаетесь по лестнице из <code>n</code> ступенек. За один шаг можно подняться на <code>1</code> или на <code>2</code> ступеньки.</p><p>Сколькими различными способами можно добраться до вершины лестницы?</p><p>Метод класса <code>Solution</code>: <code>def climbStairs(self, n: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 2
<strong>Выход:</strong> 2</pre><p>Два способа: <code>1 + 1</code> и <code>2</code>.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 3
<strong>Выход:</strong> 3</pre><p>Три способа: <code>1 + 1 + 1</code>, <code>1 + 2</code> и <code>2 + 1</code>.</p><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 45</code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "climbStairs", Cases: []sets.TestCase{
						{Input: "[2]", Expected: new("2")},
						{Input: "[3]", Expected: new("3")},
						{Input: "[1]", Expected: new("1")},
						{Input: "[5]", Expected: new("8")},
						{Input: "[10]", Expected: new("89")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/min-cost-climbing-stairs/",
					Number:     new(int64(746)),
					Title:      "Min Cost Climbing Stairs",
					Difficulty: "easy",
					Topics:     []string{"Array", "Dynamic Programming"},
					Note:       "Старт с 0 или 1 бесплатный: dp[0] = dp[1] = 0. Для i ≥ 2 берите dp[i] = min(dp[i − 1] + cost[i − 1], dp[i − 2] + cost[i − 2]). Время: O(n). Память: O(1) при двух последних значениях.",
					Statement: `<p>Дан Array целых чисел <code>cost</code>, где <code>cost[i]</code> - плата за выход со ступеньки <code>i</code>. Заплатив <code>cost[i]</code>, вы можете подняться на <code>1</code> или на <code>2</code> ступеньки вверх.</p><p>Можно начать со ступеньки <code>0</code> или со ступеньки <code>1</code>. Верните наименьшую стоимость, чтобы добраться до вершины лестницы (за последнюю ступеньку <code>n − 1</code>).</p><p>Метод класса <code>Solution</code>: <code>def minCostClimbingStairs(self, cost: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> cost = [10,15,20]
<strong>Выход:</strong> 15</pre><p>Начинаем со ступеньки 1, платим 15 и прыгаем на 2 ступеньки сразу к вершине.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> cost = [1,100,1,1,1,100,1,1,100,1]
<strong>Выход:</strong> 6</pre><p>Идём по единицам: 0 → 2 → 4 → 6 → 7 → 9 → вершина, сумма 6.</p><h3>Ограничения</h3><ul><li><code>2 ≤ cost.length ≤ 1000</code>.</li><li><code>0 ≤ cost[i] ≤ 999</code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "minCostClimbingStairs", Cases: []sets.TestCase{
						{Input: "[[10,15,20]]", Expected: new("15")},
						{Input: "[[1,100,1,1,1,100,1,1,100,1]]", Expected: new("6")},
						{Input: "[[0,0]]", Expected: new("0")},
						{Input: "[[5,2]]", Expected: new("2")},
						{Input: "[[10,15,20,5]]", Expected: new("20")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/house-robber/",
					Number:     new(int64(198)),
					Title:      "House Robber",
					Difficulty: "medium",
					Topics:     []string{"Array", "Dynamic Programming"},
					Note:       "Дом i либо пропускаем (dp[i − 1]), либо берём вместе с лучшим на 0..i − 2 (dp[i − 2] + nums[i]). Время: O(n). Память: O(1) при двух переменных prev2 и prev1.",
					Statement: `<p>Вдоль улицы стоят дома, в доме <code>i</code> лежит сумма <code>nums[i]</code>. Нельзя выбрать два соседних дома подряд.</p><p>Верните наибольшую сумму, которую можно собрать.</p><p>Метод класса <code>Solution</code>: <code>def rob(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,2,3,1]
<strong>Выход:</strong> 4</pre><p>Выбираем дома 0 и 2: 1 + 3 = 4.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [2,7,9,3,1]
<strong>Выход:</strong> 12</pre><p>Выбираем дома 0, 2 и 4: 2 + 9 + 1 = 12.</p><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 100</code>.</li><li><code>0 ≤ nums[i] ≤ 400</code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "rob", Cases: []sets.TestCase{
						{Input: "[[1,2,3,1]]", Expected: new("4")},
						{Input: "[[2,7,9,3,1]]", Expected: new("12")},
						{Input: "[[2,1,1,2]]", Expected: new("4")},
						{Input: "[[3,5,4]]", Expected: new("7")},
						{Input: "[[7]]", Expected: new("7")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/coin-change/",
					Number:     new(int64(322)),
					Title:      "Coin Change",
					Difficulty: "medium",
					Topics:     []string{"Array", "Dynamic Programming", "Breadth-First Search"},
					Note:       "Greedy ошибается на [1, 3, 4] для суммы 6. Задайте dp[0] = 0, остальные amount + 1, и перебирайте все монеты c ≤ s: dp[s] = min(dp[s], dp[s − c] + 1). Время: O(amount · k) для k монет. Память: O(amount).",
					Statement: `<p>Дан Array номиналов монет <code>coins</code> и целое число <code>amount</code> - нужная сумма. Монет каждого номинала бесконечно много.</p><p>Верните наименьшее число монет, которым можно набрать ровно <code>amount</code>. Если набрать эту сумму нельзя, верните <code>-1</code>.</p><p>Метод класса <code>Solution</code>: <code>def coinChange(self, coins: list[int], amount: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> coins = [1,2,5], amount = 11
<strong>Выход:</strong> 3</pre><p>11 = 5 + 5 + 1.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> coins = [2], amount = 3
<strong>Выход:</strong> -1</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> coins = [1], amount = 0
<strong>Выход:</strong> 0</pre><h3>Ограничения</h3><ul><li><code>1 ≤ coins.length ≤ 12</code>.</li><li><code>1 ≤ coins[i] ≤ 2<sup>31</sup> − 1</code>.</li><li><code>0 ≤ amount ≤ 10<sup>4</sup></code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "coinChange", Cases: []sets.TestCase{
						{Input: "[[1,2,5],11]", Expected: new("3")},
						{Input: "[[2],3]", Expected: new("-1")},
						{Input: "[[1],0]", Expected: new("0")},
						{Input: "[[1,3,4],6]", Expected: new("2")},
						{Input: "[[2,5,10,1],27]", Expected: new("4")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "dp1-stairs-base", Type: "choice", Prompt: "Зачем в Climbing Stairs удобно задать базу dp[0] = 1 и dp[1] = 1?",
					Options: []string{
						"Ступеньки 0 не существует, поэтому подойдёт любое число",
						"Есть 1 способ остаться на старте (0 шагов), и тогда общая формула dp[2] = dp[1] + dp[0] сразу даёт 2",
						"Иначе цикл начнётся с отрицательного индекса",
					}, Answer: 1,
					Explain: "Пустая последовательность шагов - один допустимый способ оказаться в 0. Тогда dp[2] = dp[1] + dp[0] = 2 работает без отдельного ветвления.",
					OptionExplains: []string{
						"Если поставить dp[0] = 0, формула даст dp[2] = 1 вместо 2.",
						"",
						"Цикл начинается с i = 2, поэтому i − 2 = 0 всегда неотрицательно.",
					},
				},
				{
					ID: "dp1-stairs-val", Type: "short", Prompt: "Сколькими способами можно подняться на лестницу из n = 5 ступенек шагами по 1 или 2?", Answer: "8",
					Explain: "По формуле dp[i] = dp[i − 1] + dp[i − 2] получаем: dp[0]=1, dp[1]=1, dp[2]=2, dp[3]=3, dp[4]=5, dp[5]=8.",
					CommonMistakes: map[string]string{
						"5":  "5 - это ответ для n = 4 (или 5-е число ряда с 0). Для n = 5 сложите ответы для 4 и 3: 5 + 3 = 8.",
						"13": "13 - это ответ для n = 6, на один шаг дальше.",
					},
					WrongHint: "Выпишите подряд значения dp[1] = 1, dp[2] = 2 и складывайте два предыдущих до индекса 5.",
				},
				{
					ID: "dp1-min-cost", Type: "short", Prompt: "Для cost = [10, 15, 20] какова минимальная стоимость добраться до вершины в Min Cost Climbing Stairs?", Answer: "15",
					Explain: "Можно бесплатно стартовать со ступеньки 1, заплатить 15 и прыгнуть на 2 ступеньки сразу за конец списка.",
					CommonMistakes: map[string]string{
						"10": "10 - стоимость шага с 0, но с 0 прыжок на 2 приводит только на ступеньку 2, откуда ещё нужно заплатить 20.",
						"30": "Вы стартовали с 0 и прошли 0 → 2 → вершина (10 + 20 = 30), забыв, что можно стартовать с 1.",
					},
					WrongHint: "Проверьте оба бесплатных старта (индекс 0 и индекс 1) и помните, что вершина находится на индексе 3.",
				},
				{
					ID: "dp1-rob-step", Type: "code", Prompt: "Какой переход задаёт наибольшую сумму на первых домах 0..i в House Robber?", Language: "python", Code: "dp[i] = max(___)",
					Options: []string{"dp[i - 1] + nums[i], dp[i - 2]", "dp[i - 2], dp[i - 3] + nums[i]", "dp[i - 1], dp[i - 2] + nums[i]"}, Answer: 2,
					Explain: "Если дом i пропущен, остаётся dp[i − 1]; если взят, то дом i − 1 брать нельзя и прибавляем nums[i] к dp[i − 2].",
					OptionExplains: []string{
						"dp[i − 1] мог уже включить соседний дом i − 1, поэтому прибавлять к нему nums[i] запрещено.",
						"Выражение пропускает случай, когда дом i − 1 был взят, а дом i пропущен.",
						"",
					},
				},
				{
					ID: "dp1-rob-calc", Type: "short", Prompt: "В House Robber дан список nums = [2, 1, 1, 2]. Какую наибольшую сумму можно собрать?", Answer: "4",
					Explain: "Выбираем дома 0 и 3 (между ними два дома, они не соседи): 2 + 2 = 4. Проход dp: [2, 2, 3, 4].",
					CommonMistakes: map[string]string{
						"3": "3 дают только чётные (2 + 1) или только нечётные (1 + 2) индексы. Можно пропустить сразу два дома подряд.",
						"2": "Дома 0 и 3 не соседние, поэтому их можно взять вместе.",
					},
					WrongHint: "Не ограничивайтесь шагом ровно через один дом - посчитайте dp[0..3] по формуле.",
				},
				{
					ID: "dp1-coin-greedy-fail", Type: "short", Prompt: "Монеты [1, 3, 4], сумма amount = 6. Какой ответ найдёт Dynamic Programming в Coin Change?", Answer: "2",
					Explain: "dp[6] = min(dp[5]+1, dp[3]+1, dp[2]+1) = min(3, 2, 3) = 2 (две монеты 3 + 3).",
					CommonMistakes: map[string]string{
						"3": "3 (4 + 1 + 1) даёт Greedy. Dynamic Programming проверяет все последние монеты и находит 3 + 3.",
						"6": "Столько монет выходит, если брать только единицы.",
					},
					WrongHint: "Сравните три варианта последней монеты для суммы 6: 6 − 1, 6 − 3 и 6 − 4.",
				},
				{
					ID: "dp1-coin-inf", Type: "choice", Prompt: "Почему в Coin Change таблицу dp[1..amount] заполняют числом amount + 1, а не нулём?",
					Options: []string{
						"Чтобы операция min не оставляла 0 вместо реального числа монет, а amount + 1 больше любого возможного ответа",
						"Потому что список из нулей нельзя изменять",
						"Чтобы цикл начинался с amount + 1",
					}, Answer: 0,
					Explain: "Поскольку минимальный номинал монеты ≥ 1, любой размен требует не больше amount монет. Значение amount + 1 безопасно играет роль бесконечности для min.",
					OptionExplains: []string{
						"",
						"Список list в Python изменяемый независимо от начальных значений.",
						"Цикл по суммам идёт от 1 до amount, а amount + 1 - лишь метка недостижимости.",
					},
				},
				{
					ID: "dp1-space-o1", Type: "choice", Prompt: "В какой из этих задач дополнительную память Dynamic Programming можно свести с O(n) к O(1) двумя переменными?",
					Options: []string{"Coin Change", "House Robber", "Word Break"}, Answer: 1,
					Explain: "В House Robber переход dp[i] обращается только к двум предыдущим значениям dp[i − 1] и dp[i − 2], поэтому вся таблица не нужна.",
					OptionExplains: []string{
						"В Coin Change переход заглядывает назад на величину монеты c, которая может быть до amount.",
						"",
						"В Word Break переход проверяет сразу несколько предыдущих позиций на длине слов словаря.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Введение в Dynamic Programming", URL: "https://usaco.guide/gold/intro-dp", Source: "USACO Guide (англ.)"},
				{Title: "Основы Dynamic Programming и переходов", URL: "https://cp-algorithms.com/dynamic_programming/intro-to-dp.html", Source: "cp-algorithms (англ.)"},
				{Title: "Общие приёмы Dynamic Programming", URL: "https://ru.algorithmica.org/cs/general-dynamic/", Source: "Алгоритмика"},
			},
			Figures: []sets.Figure{
				{ID: "dp1-rob", Title: "Выбор «пропустить или взять» на [2, 7, 9, 3, 1]", Frames: []sets.FigureFrame{
					{Caption: "База: dp[0] = 2 (один дом), dp[1] = max(2, 7) = 7.", Rows: []sets.FigureRow{
						{Label: "nums", Cells: []any{2, 7, 9, 3, 1}, Marked: []int{0, 1}},
						{Label: "dp", Cells: []any{2, 7, "?", "?", "?"}, Marked: []int{0, 1}},
					}},
					{Caption: "Дом 2 (9): пропустить = 7, взять = dp[0] + 9 = 11. dp[2] = 11.", Rows: []sets.FigureRow{
						{Label: "nums", Cells: []any{2, 7, 9, 3, 1}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}},
						{Label: "dp", Cells: []any{2, 7, 11, "?", "?"}, Marked: []int{0, 1, 2}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}},
					}},
					{Caption: "Дом 3 (3): пропустить = 11, взять = dp[1] + 3 = 10. dp[3] = 11.", Rows: []sets.FigureRow{
						{Label: "nums", Cells: []any{2, 7, 9, 3, 1}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}},
						{Label: "dp", Cells: []any{2, 7, 11, 11, "?"}, Marked: []int{1, 2, 3}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}},
					}},
					{Caption: "Дом 4 (1): пропустить = 11, взять = dp[2] + 1 = 12. dp[4] = 12.", Rows: []sets.FigureRow{
						{Label: "nums", Cells: []any{2, 7, 9, 3, 1}, Marked: []int{4}, Pointers: &sets.Pointers{{Name: "i", Cell: 4}}},
						{Label: "dp", Cells: []any{2, 7, 11, 11, 12}, Marked: []int{2, 3, 4}, Pointers: &sets.Pointers{{Name: "i", Cell: 4}}},
					}},
				}},
				{ID: "dp1-coins", Title: "Минимум монет [1, 3, 4] для сумм 0..6", Frames: []sets.FigureFrame{
					{Caption: "Монеты [1, 3, 4], сумма 6. База: dp[0] = 0, остальные пока ∞.", Rows: []sets.FigureRow{
						{Label: "dp", Cells: []any{0, "∞", "∞", "∞", "∞", "∞", "∞"}, Marked: []int{0}},
					}},
					{Caption: "Сумма 1: min(dp[0]+1=1) = 1.", Rows: []sets.FigureRow{
						{Label: "dp", Cells: []any{0, 1, "∞", "∞", "∞", "∞", "∞"}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "s", Cell: 1}}},
					}},
					{Caption: "Сумма 2: min(dp[1]+1=2) = 2.", Rows: []sets.FigureRow{
						{Label: "dp", Cells: []any{0, 1, 2, "∞", "∞", "∞", "∞"}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "s", Cell: 2}}},
					}},
					{Caption: "Сумма 3: min(dp[2]+1=3, dp[0]+1=1) = 1.", Rows: []sets.FigureRow{
						{Label: "dp", Cells: []any{0, 1, 2, 1, "∞", "∞", "∞"}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "s", Cell: 3}}},
					}},
					{Caption: "Сумма 4: min(dp[3]+1=2, dp[1]+1=2, dp[0]+1=1) = 1.", Rows: []sets.FigureRow{
						{Label: "dp", Cells: []any{0, 1, 2, 1, 1, "∞", "∞"}, Marked: []int{4}, Pointers: &sets.Pointers{{Name: "s", Cell: 4}}},
					}},
					{Caption: "Сумма 5: min(dp[4]+1=2, dp[2]+1=3, dp[1]+1=2) = 2.", Rows: []sets.FigureRow{
						{Label: "dp", Cells: []any{0, 1, 2, 1, 1, 2, "∞"}, Marked: []int{5}, Pointers: &sets.Pointers{{Name: "s", Cell: 5}}},
					}},
					{Caption: "Сумма 6: min(dp[5]+1=3, dp[3]+1=2, dp[2]+1=3) = 2.", Rows: []sets.FigureRow{
						{Label: "dp", Cells: []any{0, 1, 2, 1, 1, 2, 2}, Marked: []int{6}, Pointers: &sets.Pointers{{Name: "s", Cell: 6}}},
					}},
				}},
			},
		},
		{
			Title:         "Dynamic Programming с Prefix Sum и Two Pointers",
			Summary:       "Научимся считать разбиения строки и ускорять переходы по отрезку состояний DP с O(n²) до O(n) с помощью счётчика окна и Prefix Sum.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "two-pointers", Chapter: 1}, {Set: "prefix-sums", Chapter: 1}, {Set: "sliding-window", Chapter: 1}, {Set: "modular-arithmetic", Chapter: 1}},
			Lesson:        lesson2,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/decode-ways/",
					Number:     new(int64(91)),
					Title:      "Decode Ways",
					Difficulty: "medium",
					Topics:     []string{"String", "Dynamic Programming"},
					Note:       "dp[i] - число способов расшифровать префикс длины i. Прибавляйте dp[i − 1], если s[i − 1] != '0', и dp[i − 2], если пара цифр лежит в 10..26. Время: O(n). Память: O(1) при двух последних значениях (или O(n) для таблицы).",
					Statement: `<p>Сообщение из заглавных английских букв закодировано числами: <code>'A' → "1"</code>, <code>'B' → "2"</code>, ..., <code>'Z' → "26"</code>.</p><p>Дана строка <code>s</code> только из цифр. Верните количество способов расшифровать её в буквы. Коды с ведущим нулём (например <code>"06"</code>) недопустимы. Гарантируется, что ответ помещается в 32-битное знаковое целое.</p><p>Метод класса <code>Solution</code>: <code>def numDecodings(self, s: str) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> s = "12"
<strong>Выход:</strong> 2</pre><p><code>"AB"</code> (1 2) или <code>"L"</code> (12).</p><h3>Пример 2</h3><pre><strong>Вход:</strong> s = "226"
<strong>Выход:</strong> 3</pre><p><code>"BZ"</code> (2 26), <code>"VF"</code> (22 6) или <code>"BBF"</code> (2 2 6).</p><h3>Пример 3</h3><pre><strong>Вход:</strong> s = "06"
<strong>Выход:</strong> 0</pre><p>Цифра <code>'0'</code> не может начинать код.</p><h3>Ограничения</h3><ul><li><code>1 ≤ s.length ≤ 100</code>.</li><li><code>s</code> состоит только из цифр и может начинаться с нуля.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "numDecodings", Cases: []sets.TestCase{
						{Input: `["12"]`, Expected: new("2")},
						{Input: `["226"]`, Expected: new("3")},
						{Input: `["06"]`, Expected: new("0")},
						{Input: `["10"]`, Expected: new("1")},
						{Input: `["2101"]`, Expected: new("1")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/word-break/",
					Number:     new(int64(139)),
					Title:      "Word Break",
					Difficulty: "medium",
					Topics:     []string{"Array", "Hash Table", "String", "Dynamic Programming"},
					Note:       "dp[i] истинно, если префикс s[:i] собирается из слов словаря. Проверяйте длины l от 1 до maxLen ≤ 20 через Hash Table set. Время: O(n · L² + W), где L - наибольшая длина слова, W - суммарная длина слов словаря. Память: O(n + W) для dp и словаря.",
					Statement: `<p>Дана строка <code>s</code> и список разных слов <code>wordDict</code>. Верните <code>True</code>, если строку <code>s</code> можно разбить на последовательность слов из <code>wordDict</code> (слова можно использовать многократно), и <code>False</code> иначе.</p><p>Метод класса <code>Solution</code>: <code>def wordBreak(self, s: str, wordDict: list[str]) -&gt; bool</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> s = "leetcode", wordDict = ["leet","code"]
<strong>Выход:</strong> True</pre><p>Разбиение: <code>"leet" + "code"</code>.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> s = "applepenapple", wordDict = ["apple","pen"]
<strong>Выход:</strong> True</pre><p>Слово <code>"apple"</code> можно использовать дважды.</p><h3>Пример 3</h3><pre><strong>Вход:</strong> s = "catsandog", wordDict = ["cats","dog","sand","and","cat"]
<strong>Выход:</strong> False</pre><h3>Ограничения</h3><ul><li><code>1 ≤ s.length ≤ 300</code>.</li><li><code>1 ≤ wordDict.length ≤ 1000</code>.</li><li><code>1 ≤ wordDict[i].length ≤ 20</code>.</li><li>Строки содержат только строчные английские буквы, все слова в <code>wordDict</code> различны.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "wordBreak", Cases: []sets.TestCase{
						{Input: `["leetcode",["leet","code"]]`, Expected: new("True")},
						{Input: `["applepenapple",["apple","pen"]]`, Expected: new("True")},
						{Input: `["catsandog",["cats","dog","sand","and","cat"]]`, Expected: new("False")},
						{Input: `["cars",["car","ca","rs"]]`, Expected: new("True")},
						{Input: `["a",["b"]]`, Expected: new("False")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/jump-game-vii/",
					Number:     new(int64(1871)),
					Title:      "Jump Game VII",
					Difficulty: "medium",
					Topics:     []string{"String", "Dynamic Programming", "Sliding Window", "Prefix Sum"},
					Note:       "В позицию i можно прыгнуть из окна [i − maxJump .. i − minJump]. Храните счётчик window достижимых позиций в этом окне, обновляя его за O(1). Время: O(n). Память: O(n) для dp.",
					Statement: `<p>Дана строка <code>s</code> из символов <code>'0'</code> и <code>'1'</code> (<code>s[0] == '0'</code>) и два целых числа <code>minJump</code> и <code>maxJump</code>. Вы начинаете в индексе <code>0</code>.</p><p>Из индекса <code>j</code> можно прыгнуть в индекс <code>i</code>, если <code>j + minJump ≤ i ≤ min(j + maxJump, len(s) − 1)</code> и <code>s[i] == '0'</code>. Верните <code>True</code>, если можно добраться до последнего индекса <code>len(s) − 1</code>, и <code>False</code> иначе.</p><p>Метод класса <code>Solution</code>: <code>def canReach(self, s: str, minJump: int, maxJump: int) -&gt; bool</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> s = "011010", minJump = 2, maxJump = 3
<strong>Выход:</strong> True</pre><p>Путь: 0 → 3 → 5.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> s = "01101110", minJump = 2, maxJump = 3
<strong>Выход:</strong> False</pre><h3>Ограничения</h3><ul><li><code>2 ≤ s.length ≤ 10<sup>5</sup></code>.</li><li><code>s[i]</code> равно <code>'0'</code> или <code>'1'</code>, <code>s[0] == '0'</code>.</li><li><code>1 ≤ minJump ≤ maxJump &lt; s.length</code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "canReach", Cases: []sets.TestCase{
						{Input: `["011010",2,3]`, Expected: new("True")},
						{Input: `["01101110",2,3]`, Expected: new("False")},
						{Input: `["00",1,1]`, Expected: new("True")},
						{Input: `["01",1,1]`, Expected: new("False")},
						{Input: `["000000",2,3]`, Expected: new("True")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/number-of-people-aware-of-a-secret/",
					Number:     new(int64(2327)),
					Title:      "Number of People Aware of a Secret",
					Difficulty: "medium",
					Topics:     []string{"Dynamic Programming", "Queue", "Simulation"},
					Note:       "dp[d] - число людей, впервые узнавших секрет в день d. Сумма активных рассказчиков share на отрезке [d − forget + 1 .. d − delay] обновляется за O(1): +dp[d − delay] − dp[d − forget] по модулю 10⁹ + 7. Время: O(n). Память: O(n).",
					Statement: `<p>В день <code>1</code> секрет узнаёт один человек. Каждый человек, узнавший секрет в день <code>j</code>, начинает рассказывать его по одному новому человеку каждый день, начиная с дня <code>j + delay</code>, и забывает секрет в день <code>j + forget</code> (в этот день он уже никому не рассказывает).</p><p>Верните количество людей, которые помнят секрет в конце дня <code>n</code>, по модулю <code>10<sup>9</sup> + 7</code>.</p><p>Метод класса <code>Solution</code>: <code>def peopleAwareOfSecret(self, n: int, delay: int, forget: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 6, delay = 2, forget = 4
<strong>Выход:</strong> 5</pre><p>Новые узнавшие по дням 1..6: 1, 0, 1, 1, 1, 2. В конце дня 6 помнят дни 3..6: 1 + 1 + 1 + 2 = 5.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 4, delay = 1, forget = 3
<strong>Выход:</strong> 6</pre><p>Новые узнавшие по дням 1..4: 1, 1, 2, 3. В конце дня 4 помнят дни 2..4: 1 + 2 + 3 = 6.</p><h3>Ограничения</h3><ul><li><code>2 ≤ n ≤ 1000</code>.</li><li><code>1 ≤ delay &lt; forget ≤ n</code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "peopleAwareOfSecret", Cases: []sets.TestCase{
						{Input: "[6,2,4]", Expected: new("5")},
						{Input: "[4,1,3]", Expected: new("6")},
						{Input: "[2,1,2]", Expected: new("2")},
						{Input: "[10,2,5]", Expected: new("30")},
						{Input: "[6,1,2]", Expected: new("2")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "dp2-decode-zero", Type: "short", Prompt: "Сколькими способами можно расшифровать строку \"10\" в Decode Ways?", Answer: "1",
					Explain: "Цифру '0' отдельно расшифровать нельзя, зато пара \"10\" даёт ровно одну букву 'J'. Ответ 1.",
					CommonMistakes: map[string]string{
						"2": "Разбиение \"1|0\" недопустимо, потому что кода \"0\" нет.",
						"0": "Ноль нельзя брать отдельно, но вместе с единицей слева пара \"10\" допустима.",
					},
					WrongHint: "Проверьте два варианта: одна последняя цифра ('0' нельзя) и две последние цифры (\"10\" в 10..26).",
				},
				{
					ID: "dp2-decode-val", Type: "short", Prompt: "Сколькими способами можно расшифровать строку \"226\" в Decode Ways?", Answer: "3",
					Explain: "Три допустимых разбиения: 2|2|6, 22|6 и 2|26. Таблица dp = [1, 1, 2, 3].",
					CommonMistakes: map[string]string{
						"2": "Вы пропустили одно из двух разбиений с двузначным числом (22 или 26).",
						"4": "Для строки длины 3 есть 4 способа расставить границы, но '226' не является кодом.",
					},
					WrongHint: "Посчитайте последовательно dp[1], dp[2] и dp[3], проверяя последнюю цифру и последнюю пару.",
				},
				{
					ID: "dp2-word-break", Type: "choice", Prompt: "Что означает dp[i] == True в решении Word Break?",
					Options: []string{
						"Префикс s[:i] из первых i символов можно целиком составить из слов wordDict",
						"Символ s[i] встречается в каком-нибудь слове wordDict",
						"В wordDict есть ровно i слов",
					}, Answer: 0,
					Explain: "dp[i] отвечает за весь префикс длины i. Тогда для нового префикса s[:k] достаточно найти такой j < k, что dp[j] истинно и кусок s[j:k] есть в словаре.",
					OptionExplains: []string{
						"",
						"Отдельный символ ничего не говорит о том, склеиваются ли предыдущие символы в слова.",
						"Индекс i отвечает за длину префикса строки s, а не за число слов.",
					},
				},
				{
					ID: "dp2-jump-window", Type: "code", Prompt: "В Jump Game VII какой индекс покидает окно [i − maxJump .. i − minJump] при переходе на шаг i?", Language: "python", Code: "if i > maxJump and dp[___]:\n    window -= 1",
					Options: []string{"i - maxJump", "i - maxJump - 1", "i - minJump - 1"}, Answer: 1,
					Explain: "На предыдущем шаге i − 1 левый край окна стоял в (i − 1) − maxJump = i − maxJump − 1. На шаге i этот индекс вышел из окна.",
					OptionExplains: []string{
						"Индекс i − maxJump ещё находится на левой границе текущего окна (прыжок длины ровно maxJump допустим).",
						"",
						"i − minJump − 1 лежит внутри окна, если minJump < maxJump.",
					},
				},
				{
					ID: "dp2-jump-blocked", Type: "choice", Prompt: "В Jump Game VII на позиции i стоит символ '1', но счётчик окна window > 0. Какое значение должно попасть в dp[i]?",
					Options: []string{"True", "window нужно сразу обнулить", "False"}, Answer: 2,
					Explain: "На ячейку с '1' приземляться запрещено условием, даже если до неё дотягиваются прыжки из окна. При этом окно продолжает двигаться дальше для следующих позиций.",
					OptionExplains: []string{
						"На '1' нельзя встать, поэтому dp[i] обязано быть False.",
						"Обнулять window нельзя: позиции из этого окна всё ещё могут перепрыгнуть через '1' на следующие нули.",
						"",
					},
				},
				{
					ID: "dp2-secret-range", Type: "choice", Prompt: "В Number of People Aware of a Secret какие люди рассказывают секрет в день day?",
					Options: []string{
						"Узнавшие секрет в дни [day − forget .. day − delay]",
						"Все, кто узнал секрет в дни [1 .. day − 1]",
						"Узнавшие секрет в дни [day − forget + 1 .. day − delay]",
					}, Answer: 2,
					Explain: "Узнавший в день j начинает делиться в день j + delay (j ≤ day − delay) и забывает до рассказа в день j + forget (j > day − forget, то есть j ≥ day − forget + 1).",
					OptionExplains: []string{
						"Узнавшие в день day − forget именно в день day забывают секрет и уже не рассказывают его.",
						"Это игнорирует и задержку delay, и забывание через forget дней.",
						"",
					},
				},
				{
					ID: "dp2-secret-calc", Type: "short", Prompt: "В Number of People Aware of a Secret при n = 4, delay = 1, forget = 3 сколько человек помнят секрет в конце дня 4?", Answer: "6",
					Explain: "Новые узнавшие по дням 1..4: dp = [0, 1, 1, 2, 3]. В день 4 человек дня 1 забыл, поэтому помнят дни 2..4: 1 + 2 + 3 = 6.",
					CommonMistakes: map[string]string{
						"7": "Вы сложили все дни 1..4, забыв, что узнавший в день 1 забывает секрет в день 1 + 3 = 4.",
						"3": "3 - число новых людей именно в день 4. Нужно сложить всех, кто помнит секрет в конце дня 4.",
					},
					WrongHint: "Посчитайте dp[1..4] по дням, затем сложите только последние forget = 3 дня (дни 2, 3 и 4).",
				},
				{
					ID: "dp2-prefix-speedup", Type: "choice", Prompt: "Как ускорить переход dp[i] = sum(dp[L..R]) с O(n²) до O(n), если границы L и R не двигаются назад?",
					Options: []string{
						"Поддерживать текущую сумму окна или брать разность Prefix Sum pref[R + 1] − pref[L] за O(1)",
						"Выполнять Sorting таблицы dp после каждого шага",
						"Переписать цикл через Recursion",
					}, Answer: 0,
					Explain: "Сдвиг границ L и R вперёд добавляет и убирает каждый элемент не больше одного раза (или Prefix Sum даёт сумму отрезка за одно вычитание), поэтому общее время становится O(n).",
					OptionExplains: []string{
						"",
						"Sorting изменит индексы состояний и замедлит решение до O(n² log n).",
						"Recursion сама по себе не убирает внутренний цикл суммирования по отрезку.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Prefix Sum в Python: itertools.accumulate", URL: "https://docs.python.org/3.14/library/itertools.html#itertools.accumulate", Source: "Python docs (англ.)"},
				{Title: "Dynamic Programming сверху вниз и таблицы состояний", URL: "https://ru.algorithmica.org/cs/general-dynamic/memoization/", Source: "Алгоритмика"},
				{Title: "Dynamic Programming: обзор принципов", URL: "https://en.wikipedia.org/wiki/Dynamic_programming", Source: "Википедия (англ.)"},
			},
			Figures: []sets.Figure{
				{ID: "dp2-jump-window", Title: "Счётчик достижимых позиций в окне [i − maxJump .. i − minJump]", Frames: []sets.FigureFrame{
					{Caption: "s = '011010', minJump = 2, maxJump = 3. База: dp[0] = T, счётчик окна window = 0.", Rows: []sets.FigureRow{
						{Label: "s", Cells: []any{"0", "1", "1", "0", "1", "0"}},
						{Label: "dp", Cells: []any{"T", "?", "?", "?", "?", "?"}, Marked: []int{0}},
					}},
					{Caption: "i = 1: до него меньше minJump = 2, окно пустое (window = 0) → dp[1] = F.", Rows: []sets.FigureRow{
						{Label: "s", Cells: []any{"0", "1", "1", "0", "1", "0"}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}},
						{Label: "dp", Cells: []any{"T", "F", "?", "?", "?", "?"}, Marked: []int{1}},
					}},
					{Caption: "i = 2 (s[2]='1'): окно [0..0], достижимых: 1 → dp[2] = F.", Rows: []sets.FigureRow{
						{Label: "s", Cells: []any{"0", "1", "1", "0", "1", "0"}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}},
						{Label: "dp", Cells: []any{"T", "F", "F", "?", "?", "?"}, Marked: []int{2}, Window: &[2]int{0, 0}},
					}},
					{Caption: "i = 3 (s[3]='0'): окно [0..1], достижимых: 1 → dp[3] = T.", Rows: []sets.FigureRow{
						{Label: "s", Cells: []any{"0", "1", "1", "0", "1", "0"}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}},
						{Label: "dp", Cells: []any{"T", "F", "F", "T", "?", "?"}, Marked: []int{3}, Window: &[2]int{0, 1}},
					}},
					{Caption: "i = 4 (s[4]='1'): окно [1..2], достижимых: 0 → dp[4] = F.", Rows: []sets.FigureRow{
						{Label: "s", Cells: []any{"0", "1", "1", "0", "1", "0"}, Marked: []int{4}, Pointers: &sets.Pointers{{Name: "i", Cell: 4}}},
						{Label: "dp", Cells: []any{"T", "F", "F", "T", "F", "?"}, Marked: []int{4}, Window: &[2]int{1, 2}},
					}},
					{Caption: "i = 5 (s[5]='0'): окно [2..3], достижимых: 1 → dp[5] = T.", Rows: []sets.FigureRow{
						{Label: "s", Cells: []any{"0", "1", "1", "0", "1", "0"}, Marked: []int{5}, Pointers: &sets.Pointers{{Name: "i", Cell: 5}}},
						{Label: "dp", Cells: []any{"T", "F", "F", "T", "F", "T"}, Marked: []int{5}, Window: &[2]int{2, 3}},
					}},
				}},
				{ID: "dp2-secret-share", Title: "Окно активных рассказчиков для n = 6, delay = 2, forget = 4", Frames: []sets.FigureFrame{
					{Caption: "n = 6, delay = 2, forget = 4. День 1: dp[1] = 1, активных рассказчиков share = 0.", Rows: []sets.FigureRow{
						{Label: "день", Cells: []any{1, 2, 3, 4, 5, 6}},
						{Label: "dp", Cells: []any{1, "?", "?", "?", "?", "?"}, Marked: []int{0}},
					}},
					{Caption: "День 2: никто ещё не прошёл delay = 2, share = 0 → dp[2] = 0.", Rows: []sets.FigureRow{
						{Label: "день", Cells: []any{1, 2, 3, 4, 5, 6}, Marked: []int{1}},
						{Label: "dp", Cells: []any{1, 0, "?", "?", "?", "?"}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "day", Cell: 1}}},
					}},
					{Caption: "День 3: окно рассказчиков [1..1], share = 1 → dp[3] = 1.", Rows: []sets.FigureRow{
						{Label: "день", Cells: []any{1, 2, 3, 4, 5, 6}, Marked: []int{2}},
						{Label: "dp", Cells: []any{1, 0, 1, "?", "?", "?"}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "day", Cell: 2}}, Window: &[2]int{0, 0}},
					}},
					{Caption: "День 4: окно рассказчиков [1..2], share = 1 → dp[4] = 1.", Rows: []sets.FigureRow{
						{Label: "день", Cells: []any{1, 2, 3, 4, 5, 6}, Marked: []int{3}},
						{Label: "dp", Cells: []any{1, 0, 1, 1, "?", "?"}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "day", Cell: 3}}, Window: &[2]int{0, 1}},
					}},
					{Caption: "День 5: окно рассказчиков [2..3], share = 1 → dp[5] = 1.", Rows: []sets.FigureRow{
						{Label: "день", Cells: []any{1, 2, 3, 4, 5, 6}, Marked: []int{4}},
						{Label: "dp", Cells: []any{1, 0, 1, 1, 1, "?"}, Marked: []int{4}, Pointers: &sets.Pointers{{Name: "day", Cell: 4}}, Window: &[2]int{1, 2}},
					}},
					{Caption: "День 6: окно рассказчиков [3..4], share = 2 → dp[6] = 2.", Rows: []sets.FigureRow{
						{Label: "день", Cells: []any{1, 2, 3, 4, 5, 6}, Marked: []int{5}},
						{Label: "dp", Cells: []any{1, 0, 1, 1, 1, 2}, Marked: []int{5}, Pointers: &sets.Pointers{{Name: "day", Cell: 5}}, Window: &[2]int{2, 3}},
					}},
					{Caption: "В конце дня 6 секрет помнят узнавшие в дни [3..6]: 1 + 1 + 1 + 2 = 5.", Rows: []sets.FigureRow{
						{Label: "день", Cells: []any{1, 2, 3, 4, 5, 6}},
						{Label: "dp", Cells: []any{1, 0, 1, 1, 1, 2}, Marked: []int{2, 3, 4, 5}, Window: &[2]int{2, 5}},
					}},
				}},
			},
		},
		{
			Title:         "0/1 Knapsack и суммы поднаборов",
			Summary:       "Решим задачу о рюкзаке 0/1, разберём обратный цикл в одномерной таблице dp и отличим Combinations монет от упорядоченных сумм.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "permutations-and-combinations", Chapter: 1}, {Set: "greedy", Chapter: 1}, {Set: "dynamic-programming", Chapter: 1}},
			Lesson:        lesson3,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/partition-equal-subset-sum/",
					Number:     new(int64(416)),
					Title:      "Partition Equal Subset Sum",
					Difficulty: "medium",
					Topics:     []string{"Array", "Dynamic Programming"},
					Note:       "Если сумма всех чисел нечётна, ответ False. Иначе проверьте достижимость target = sum // 2 булевым 0/1 Knapsack с обратным циклом по s. Время: O(n · S), где S = sum // 2. Память: O(S).",
					Statement: `<p>Дан Array положительных целых чисел <code>nums</code>. Верните <code>True</code>, если его можно разбить на два непересекающихся набора с равной суммой элементов, и <code>False</code> иначе.</p><p>Метод класса <code>Solution</code>: <code>def canPartition(self, nums: list[int]) -&gt; bool</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,5,11,5]
<strong>Выход:</strong> True</pre><p>Наборы <code>[1, 5, 5]</code> и <code>[11]</code> имеют сумму 11.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,2,3,5]
<strong>Выход:</strong> False</pre><p>Сумма равна 11 (нечётная), поровну разбить нельзя.</p><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 200</code>.</li><li><code>1 ≤ nums[i] ≤ 100</code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "canPartition", Cases: []sets.TestCase{
						{Input: "[[1,5,11,5]]", Expected: new("True")},
						{Input: "[[1,2,3,5]]", Expected: new("False")},
						{Input: "[[1,2,5]]", Expected: new("False")},
						{Input: "[[3,3,3,4,5]]", Expected: new("True")},
						{Input: "[[2,2]]", Expected: new("True")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/target-sum/",
					Number:     new(int64(494)),
					Title:      "Target Sum",
					Difficulty: "medium",
					Topics:     []string{"Array", "Dynamic Programming", "Backtracking"},
					Note:       "Из P + N = total и P − N = target получаем P = (total + target) / 2. Посчитайте число способов набрать сумму P обратным циклом 0/1 Knapsack (обратный цикл автоматически удваивает ответы на нулях). Время: O(n · P). Память: O(P).",
					Statement: `<p>Дан Array неотрицательных целых чисел <code>nums</code> и целое число <code>target</code>. Перед каждым числом нужно поставить знак <code>'+'</code> или <code>'-'</code> и сложить получившиеся числа.</p><p>Верните количество различных расстановок знаков, дающих в сумме ровно <code>target</code>.</p><p>Метод класса <code>Solution</code>: <code>def findTargetSumWays(self, nums: list[int], target: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,1,1,1,1], target = 3
<strong>Выход:</strong> 5</pre><p>Пять способов поставить один минус и четыре плюса.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1], target = 1
<strong>Выход:</strong> 1</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 20</code>.</li><li><code>0 ≤ nums[i] ≤ 1000</code>.</li><li><code>0 ≤ sum(nums) ≤ 1000</code>.</li><li><code>−1000 ≤ target ≤ 1000</code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "findTargetSumWays", Cases: []sets.TestCase{
						{Input: "[[1,1,1,1,1],3]", Expected: new("5")},
						{Input: "[[1],1]", Expected: new("1")},
						{Input: "[[0],0]", Expected: new("2")},
						{Input: "[[1,0],1]", Expected: new("2")},
						{Input: "[[1,1,1],1]", Expected: new("3")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/coin-change-ii/",
					Number:     new(int64(518)),
					Title:      "Coin Change II",
					Difficulty: "medium",
					Topics:     []string{"Array", "Dynamic Programming"},
					Note:       "Нужны неупорядоченные Combinations с повторами: внешний цикл по монетам c, внутренний по сумме s вперёд от c до amount, dp[s] += dp[s − c]. Время: O(k · amount) для k монет. Память: O(amount).",
					Statement: `<p>Дан Array различных номиналов монет <code>coins</code> и целое число <code>amount</code>. Монет каждого номинала бесконечно много.</p><p>Верните количество различных <strong>неупорядоченных</strong> Combinations монет, сумма которых равна <code>amount</code>. Гарантируется, что ответ помещается в 32-битное знаковое целое.</p><p>Метод класса <code>Solution</code>: <code>def change(self, amount: int, coins: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> amount = 5, coins = [1,2,5]
<strong>Выход:</strong> 4</pre><p>Четыре набора: <code>5</code>, <code>2+2+1</code>, <code>2+1+1+1</code> и <code>1+1+1+1+1</code>.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> amount = 3, coins = [2]
<strong>Выход:</strong> 0</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> amount = 10, coins = [10]
<strong>Выход:</strong> 1</pre><h3>Ограничения</h3><ul><li><code>1 ≤ coins.length ≤ 300</code>.</li><li><code>1 ≤ coins[i] ≤ 5000</code>, все номиналы различны.</li><li><code>0 ≤ amount ≤ 5000</code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "change", Cases: []sets.TestCase{
						{Input: "[5,[1,2,5]]", Expected: new("4")},
						{Input: "[3,[2]]", Expected: new("0")},
						{Input: "[10,[10]]", Expected: new("1")},
						{Input: "[0,[7]]", Expected: new("1")},
						{Input: "[3,[1,2]]", Expected: new("2")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/last-stone-weight-ii/",
					Number:     new(int64(1049)),
					Title:      "Last Stone Weight II",
					Difficulty: "medium",
					Topics:     []string{"Array", "Dynamic Programming"},
					Note:       "Столкновения камней сводятся к разбиению на две группы A и total − A. Найдите 0/1 Knapsack наибольшую достижимую сумму A ≤ total // 2 и верните total − 2 · A. Время: O(n · S), где S = total // 2. Память: O(S).",
					Statement: `<p>Дан Array положительных весов камней <code>stones</code>. На каждом шаге можно выбрать два камня весов <code>x</code> и <code>y</code> (<code>x ≤ y</code>) и столкнуть их: если <code>x == y</code>, оба исчезают; иначе остаётся один камень веса <code>y − x</code>.</p><p>В конце остаётся не больше одного камня. Верните наименьший возможный вес оставшегося камня (или <code>0</code>, если камней не осталось).</p><p>Метод класса <code>Solution</code>: <code>def lastStoneWeightII(self, stones: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> stones = [2,7,4,1,8,1]
<strong>Выход:</strong> 1</pre><p>Группы (7 + 4 = 11) и (8 + 2 + 1 + 1 = 12) дают остаток 12 − 11 = 1.</p><h3>Пример 2</h3><pre><strong>Вход:</strong> stones = [31,26,33,21,40]
<strong>Выход:</strong> 5</pre><p>Сумма 151: группы 40 + 33 = 73 и 31 + 26 + 21 = 78 дают остаток 78 − 73 = 5.</p><h3>Ограничения</h3><ul><li><code>1 ≤ stones.length ≤ 30</code>.</li><li><code>1 ≤ stones[i] ≤ 100</code>.</li></ul>`,
					Tests: &sets.TaskTests{Mode: "call", Method: "lastStoneWeightII", Cases: []sets.TestCase{
						{Input: "[[2,7,4,1,8,1]]", Expected: new("1")},
						{Input: "[[31,26,33,21,40]]", Expected: new("5")},
						{Input: "[[5]]", Expected: new("5")},
						{Input: "[[5,5]]", Expected: new("0")},
						{Input: "[[1,2]]", Expected: new("1")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID: "dp3-knapsack-cap4", Type: "short", Prompt: "Вместимость рюкзака 4. Есть три предмета (вес, ценность): (3, 5), (2, 3), (2, 3), каждый можно взять не больше раза. Какова наибольшая ценность?", Answer: "6",
					Explain: "Два предмета веса 2 дают вес 4 и ценность 3 + 3 = 6, что лучше одного предмета (3, 5).",
					CommonMistakes: map[string]string{
						"5": "5 даёт Greedy по цене за единицу веса (5/3 > 3/2). В 0/1 Knapsack нужно проверить все веса до 4.",
						"8": "Веса 3 + 2 = 5 превышают вместимость 4.",
					},
					WrongHint: "Сравните набор из одного предмета веса 3 и набор из двух предметов веса 2.",
				},
				{
					ID: "dp3-backward-why", Type: "choice", Prompt: "Зачем в одномерном 0/1 Knapsack внутренний цикл по сумме s идёт назад (от cap до w)?",
					Options: []string{
						"Потому что цикл range назад работает быстрее в Python",
						"Чтобы dp[s − w] ещё хранило значение с предыдущего слоя и текущий предмет не учли дважды",
						"Чтобы можно было брать один предмет бесконечное число раз",
					}, Answer: 1,
					Explain: "При обратном проходе меньшие индексы s − w ещё не обновлены на текущем предмете, поэтому каждый предмет добавляется не больше одного раза.",
					OptionExplains: []string{
						"Скорость прохода одинакова - направление определяет логику повторов.",
						"",
						"Неограниченное число копий даёт как раз прямой цикл вперёд от w до cap.",
					},
				},
				{
					ID: "dp3-forward-trap", Type: "short", Prompt: "Вместимость 6, dp = [True, False, False, False, False, False, False]. Для одного предмета веса 3 по ошибке запустили прямой цикл for s in range(3, 7): dp[s] |= dp[s - 3]. Сколько значений True станет в dp?", Answer: "3",
					Explain: "Пометятся индексы 0 (база), 3 (от 0) и 6 (ошибочно от нового dp[3]) - всего 3 значения True вместо 2.",
					CommonMistakes: map[string]string{
						"2": "2 значения True (0 и 3) даёт верный обратный цикл. Прямой цикл использует предмет второй раз для суммы 6.",
						"4": "Вес равен 3, поэтому обновляются только кратные трём индексы: 0, 3 и 6.",
					},
					WrongHint: "Пройдите s = 3, 4, 5, 6 по порядку и посмотрите, какое значение лежит в dp[3], когда дойдёте до s = 6.",
				},
				{
					ID: "dp3-partition-odd", Type: "choice", Prompt: "Почему для nums = [1, 2, 4] в Partition Equal Subset Sum можно сразу вернуть False без таблицы dp?",
					Options: []string{
						"В списке нечётное число элементов (3)",
						"В списке нет одинаковых чисел",
						"Общая сумма 7 нечётна, поэтому двух равных целых половин не существует",
					}, Answer: 2,
					Explain: "Две части с равной целой суммой T дают общую сумму 2T - она всегда чётна.",
					OptionExplains: []string{
						"Список [1, 2, 3] тоже имеет нечётную длину 3, но разбивается на [1, 2] и [3].",
						"Одинаковые числа не нужны: [1, 2, 3] состоит из разных чисел и разбивается поровну.",
						"",
					},
				},
				{
					ID: "dp3-target-formula", Type: "short", Prompt: "В Target Sum даны nums = [1, 1, 1, 1, 1] (сумма 5) и target = 3. Какую сумму P элементов со знаком '+' нужно набрать?", Answer: "4",
					Explain: "Из P + N = 5 и P − N = 3 получаем 2P = 8, значит P = 4 (четыре плюса и один минус).",
					CommonMistakes: map[string]string{
						"3": "3 - это разность P − N, а не сама сумма плюсов P.",
						"2": "При P = 2 сумма минусов равна 3, разность равна −1 вместо 3.",
					},
					WrongHint: "Подставьте total = 5 и target = 3 в формулу P = (total + target) // 2.",
				},
				{
					ID: "dp3-coin2-order", Type: "code", Prompt: "Как вложить циклы в Coin Change II, чтобы считать неупорядоченные Combinations с повторами?", Language: "python", Code: "___:\n        dp[s] += dp[s - c]",
					Options: []string{
						"for c in coins:\n    for s in range(c, amount + 1)",
						"for s in range(1, amount + 1):\n    for c in coins",
						"for c in coins:\n    for s in range(amount, c - 1, -1)",
					}, Answer: 0,
					Explain: "Внешний цикл по монетам фиксирует порядок монет в наборе (не считает 1+2 и 2+1 дважды), а внутренний цикл вперёд разрешает брать монету много раз.",
					OptionExplains: []string{
						"",
						"При внешнем цикле по сумме варианты 1+2 и 2+1 считаются разными (упорядоченные суммы).",
						"Обратный цикл по сумме разрешает взять каждую монету не больше одного раза (0/1 Knapsack).",
					},
				},
				{
					ID: "dp3-coin2-calc", Type: "short", Prompt: "Сколько неупорядоченных наборов монет [1, 2, 5] дают сумму 5 в Coin Change II?", Answer: "4",
					Explain: "Четыре набора: 5, 2+2+1, 2+1+1+1 и 1+1+1+1+1.",
					CommonMistakes: map[string]string{
						"9": "9 - число упорядоченных сумм (когда 1+2+2 и 2+1+2 считают разными).",
						"3": "Проверьте, не забыли ли вы одну монету 5 или пять единиц 1+1+1+1+1.",
					},
					WrongHint: "Переберите, сколько монет номинала 5 (0 или 1) и номинала 2 (0, 1 или 2) вы берёте.",
				},
				{
					ID: "dp3-stones-half", Type: "short", Prompt: "В Last Stone Weight II сумма всех камней равна 23, а наибольшая достижимая сумма группы ≤ 11 равна 11. Какой минимальный вес останется?", Answer: "1",
					Explain: "Вторая группа имеет вес 23 − 11 = 12. После столкновений останется 23 − 2 · 11 = 1.",
					CommonMistakes: map[string]string{
						"11": "11 - вес меньшей группы, а ответом служит разность весов двух групп: 12 − 11 = 1.",
						"12": "12 - вес большей группы. Нужно вычесть меньшую группу из большей.",
					},
					WrongHint: "Подставьте total = 23 и A = 11 в формулу total − 2 · A.",
				},
			},
			Links: []sets.Link{
				{Title: "0/1 Knapsack и неограниченный рюкзак", URL: "https://usaco.guide/gold/knapsack", Source: "USACO Guide (англ.)"},
				{Title: "0/1 Knapsack: постановки и сложность", URL: "https://ru.wikipedia.org/wiki/%D0%97%D0%B0%D0%B4%D0%B0%D1%87%D0%B0_%D0%BE_%D1%80%D1%8E%D0%BA%D0%B7%D0%B0%D0%BA%D0%B5", Source: "Википедия"},
				{Title: "0/1 Knapsack: разбор переходов", URL: "https://neerc.ifmo.ru/wiki/index.php?title=%D0%97%D0%B0%D0%B4%D0%B0%D1%87%D0%B0_%D0%BE_%D1%80%D1%8E%D0%BA%D0%B7%D0%B0%D0%BA%D0%B5", Source: "Викиконспекты ИТМО"},
			},
			Figures: []sets.Figure{
				{ID: "dp3-backward", Title: "Почему в 0/1 Knapsack цикл по сумме идёт назад", Frames: []sets.FigureFrame{
					{Caption: "Один предмет веса 3, вместимость 0..6. До обработки: dp = [T, F, F, F, F, F, F].", Rows: []sets.FigureRow{
						{Label: "dp", Cells: []any{"T", "F", "F", "F", "F", "F", "F"}, Marked: []int{0}},
					}},
					{Caption: "Идём назад, s = 6: смотрим dp[3] = F (из прошлого слоя) → dp[6] = F.", Rows: []sets.FigureRow{
						{Label: "dp", Cells: []any{"T", "F", "F", "F", "F", "F", "F"}, Marked: []int{3, 6}, Pointers: &sets.Pointers{{Name: "s-w", Cell: 3}, {Name: "s", Cell: 6}}},
					}},
					{Caption: "Идём назад, s = 5: смотрим dp[2] = F (из прошлого слоя) → dp[5] = F.", Rows: []sets.FigureRow{
						{Label: "dp", Cells: []any{"T", "F", "F", "F", "F", "F", "F"}, Marked: []int{2, 5}, Pointers: &sets.Pointers{{Name: "s-w", Cell: 2}, {Name: "s", Cell: 5}}},
					}},
					{Caption: "Идём назад, s = 4: смотрим dp[1] = F (из прошлого слоя) → dp[4] = F.", Rows: []sets.FigureRow{
						{Label: "dp", Cells: []any{"T", "F", "F", "F", "F", "F", "F"}, Marked: []int{1, 4}, Pointers: &sets.Pointers{{Name: "s-w", Cell: 1}, {Name: "s", Cell: 4}}},
					}},
					{Caption: "Идём назад, s = 3: смотрим dp[0] = T (из прошлого слоя) → dp[3] = T.", Rows: []sets.FigureRow{
						{Label: "dp", Cells: []any{"T", "F", "F", "T", "F", "F", "F"}, Marked: []int{0, 3}, Pointers: &sets.Pointers{{Name: "s-w", Cell: 0}, {Name: "s", Cell: 3}}},
					}},
				}},
			},
		},
	},
}
