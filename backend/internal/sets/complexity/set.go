// Package complexity is the learning set "Как понять O(n): время и память".
package complexity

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
	Slug:    "complexity",
	Title:   "Как понять O(n): время и память",
	Group:   "Основа",
	Summary: "Считаем действия и дополнительную память программ и записываем их рост через O. Глава 2 выводит формулы, которые нужны следующим лекциям: суммы, log₂ n и стоимость Sorting.",
	Topics:  []string{"Array", "Two Pointers", "Hash Table", "Sorting"},
	Chapters: []sets.Chapter{
		{
			Title:   "Как понять O(n): время и память",
			Summary: "Максимум, копия списка, два прохода, все пары и Two Pointers. Определение O через постоянное c, худший случай, ожидаемое O(1) у dict и set и правило 10⁷ простых шагов Python в секунду.",
			Lesson:  lesson1,
			Tasks:   []sets.Task{},
			Cards: []sets.Card{
				{ID: "complexity-scan", Type: "short", Prompt: "Поиск максимума начинает с best = a[0], затем сравнивает каждый оставшийся элемент с best. Во входе 6 чисел. Сколько сравнений выполнится?", Answer: "5", Explain: "Первое число задаёт best и ни с чем не сравнивается, поэтому ответ 5, а не 6: остаются 6 − 1 = 5 сравнений. Для n чисел n − 1 сравнений, время O(n)."},
				{ID: "complexity-bound", Type: "choice", Prompt: "Поиск максимума делает n − 1 сравнений. Какое утверждение верно?", Options: []string{"Верна только оценка O(n)", "Верны O(n) и O(n²), наиболее точная O(n)", "Верна только оценка O(n²)"}, Answer: 1, Explain: "n − 1 ≤ 1 · n и n − 1 ≤ 1 · n², поэтому обе оценки верны с c = 1. O(n²) говорит меньше: это грубая верхняя граница. Наиболее точная оценка: самый маленький верный класс из списка, O(n)."},
				{ID: "complexity-memory", Type: "choice", Prompt: "Поиск максимума читает n чисел по индексам и хранит только i и best. Какова дополнительная память при росте n?", Options: []string{"O(1)", "O(n)", "O(n²)"}, Answer: 0, Explain: "Два рабочих значения перезаписываются. Их количество не растёт. Вход уже существует, результат содержит одно число."},
				{ID: "complexity-copy", Type: "choice", Prompt: "Дан список a из n чисел. Код выполняет b = a[:]. Как растут время и дополнительная память этой строки?", Options: []string{"Время O(1), память O(1)", "Время O(n), память O(n)", "Время O(n), память O(1)"}, Answer: 1, Explain: "Нужно скопировать n ссылок в новый список. Одна строка кода делает O(n) работы и занимает O(n) дополнительной памяти."},
				{ID: "complexity-passes", Type: "choice", Prompt: "Программа проходит n чисел, затем проходит их ещё раз. На каждом шаге постоянное число действий. Какова наиболее точная оценка времени из списка?", Options: []string{"O(1)", "O(n²)", "O(n)"}, Answer: 2, Explain: "Каждый проход делает n шагов, на шаге не больше k действий. Всего не больше 2k · n: подходит c = 2k, это O(n). O(1) неверна: одних посещений 2n, и при большом n это больше любого постоянного числа. O(n²) тоже верна, но грубее."},
				{ID: "complexity-pairs", Type: "short", Prompt: "В списке 5 чисел. Проверяем каждую пару индексов i < j без раннего выхода. Сколько пар проверим?", Answer: "10", Explain: "4 + 3 + 2 + 1 = 10. Проверка таблицей: 5 · 5 = 25 клеток (i, j), без 5 клеток с i = j остаётся 20, и половина из них, 10, имеет i < j. Ответ 20 считает каждую пару дважды. Для n чисел n(n − 1)/2 проверок: O(n²) времени."},
				{ID: "complexity-pointers", Type: "choice", Prompt: "Two Pointers ищет пару в уже упорядоченном списке. Каждая неудачная проверка сдвигает указатель l или r на одну позицию внутрь. Каковы время в худшем случае и дополнительная память?", Options: []string{"O(n²) и O(1)", "O(n) и O(n)", "O(n) и O(1)"}, Answer: 2, Explain: "Расстояние r − l начинается с n − 1 и после каждой неудачной проверки уменьшается на 1, а проверка идёт только при r − l ≥ 1. Поэтому проверок не больше n − 1: O(n), а не O(n²), как у проверки всех пар. Храним только l, r и сумму: O(1); ответ содержит два индекса."},
				{ID: "complexity-speed", Type: "short", Prompt: "Решение делает около 5 · 10⁹ простых шагов. Python делает около 10⁷ простых шагов в секунду. Сколько примерно секунд займёт решение?", Answer: "500", Explain: "5 · 10⁹ : 10⁷ = 5 · 10² = 500 с. При делении степеней с одним основанием показатели вычитают: 9 − 7 = 2. Если сложить показатели, получится 5 · 10¹⁶: так делают при умножении. Сайт даёт 3 с на скрытый тест, и такое решение не успеет."},
			},
			Links: []sets.Link{
				{Title: "Асимптотический анализ: O-нотация", URL: "https://ru.algorithmica.org/cs/complexity/asymptotic/", Source: "Алгоритмика"},
				{Title: "Стоимость операций list, dict и set", URL: "https://wiki.python.org/python/language/TimeComplexity.html", Source: "Python Wiki (англ.)"},
				{Title: "time.perf_counter: замер времени", URL: "https://docs.python.org/3/library/time.html#time.perf_counter", Source: "Python docs (англ.)"},
			},
		},
		{
			Title:   "Формулы, которые нужны дальше",
			Summary: "Суммы 1 + 2 + ... + n и 1 + 2 + 4 + ... + 2ᵏ, число целых чисел от a до b, log₂ n как число делений пополам, ⌊x⌋, знак Σ и цена O(n log n) у Sorting по уровням Merge Sort.",
			Lesson:  lesson2,
			Tasks:   []sets.Task{},
			Cards: []sets.Card{
				{ID: "complexity-gauss", Type: "short", Prompt: "В списке 10 чисел. Сколько в нём пар индексов i < j?", Answer: "45", Explain: "У индекса i есть 9 − i партнёров справа: 9 + 8 + ... + 1 + 0 = 9 · 10 / 2 = 45. Ответ 10 · 11 / 2 = 55 неверен: это сумма до n, а у первого индекса только n − 1 = 9 партнёров."},
				{ID: "complexity-range", Type: "choice", Prompt: "Пусть a ≤ b. Сколько чисел даёт range(a, b) и сколько целых чисел от a до b включительно?", Options: []string{"b − a и b − a", "b − a + 1 и b − a", "b − a и b − a + 1"}, Answer: 2, Explain: "range останавливается перед b: это числа от a до b − 1, их (b − 1) − a + 1 = b − a. От a до b включительно входит ещё b: b − a + 1. Пример: range(3, 7) даёт 4 числа, а от 3 до 7 их 5."},
				{ID: "complexity-doubling", Type: "short", Prompt: "Чему равна сумма 1 + 2 + 4 + ... + 512?", Answer: "1023", Explain: "512 = 2⁹, поэтому сумма равна 2¹⁰ − 1 = 1024 − 1 = 1023. В разности 2S − S сокращаются все слагаемые, кроме 1024 и 1."},
				{ID: "complexity-halving", Type: "short", Prompt: "n = 64. Сколько раз выполнится n //= 2 в цикле while n > 1?", Answer: "6", Explain: "64, 32, 16, 8, 4, 2, 1: 6 делений, потому что 2⁶ = 64. Ответ 7 считает числа цепочки, а не деления."},
				{ID: "complexity-floor", Type: "short", Prompt: "Чему равно ⌊log₂ 1000⌋ + 1?", Answer: "10", Explain: "2⁹ = 512 ≤ 1000 < 1024 = 2¹⁰, поэтому ⌊log₂ 1000⌋ = 9, и ответ 10: столько чисел в цепочке 1000, 500, ..., 1. log₂ 1000 ≈ 9,97, но ⌊x⌋ не округляет вверх, поэтому ответ 11 неверен."},
				{ID: "complexity-sigma", Type: "choice", Prompt: "Чему равна сумма Σ (n − 1 − i) для i от 0 до n − 1?", Options: []string{"n(n + 1)/2", "n(n − 1)/2", "n²"}, Answer: 1, Explain: "Слагаемые n − 1, n − 2, ..., 1, 0: это 1 + 2 + ... + (n − 1) в обратном порядке, сумма n(n − 1)/2. При n = 4: 3 + 2 + 1 + 0 = 6. n(n + 1)/2 = 10 это сумма до n, она на n больше."},
				{ID: "complexity-merge", Type: "short", Prompt: "Merge Sort сортирует 32 числа. Сколько ходов он сделает на всех уровнях вместе?", Answer: "160", Explain: "Списков на уровнях 32 → 16 → 8 → 4 → 2 → 1: log₂ 32 = 5 уровней. На каждом уровне каждое из 32 чисел переносится один раз: 5 · 32 = 160."},
			},
			Links: []sets.Link{
				{Title: "Арифметическая прогрессия", URL: "https://ru.wikipedia.org/wiki/Арифметическая_прогрессия", Source: "Википедия"},
				{Title: "Геометрическая прогрессия", URL: "https://ru.wikipedia.org/wiki/Геометрическая_прогрессия", Source: "Википедия"},
				{Title: "Двоичный логарифм", URL: "https://ru.wikipedia.org/wiki/Двоичный_логарифм", Source: "Википедия"},
				{Title: "Merge Sort: разбиение и слияние", URL: "https://neerc.ifmo.ru/wiki/index.php?title=Сортировка_слиянием", Source: "Викиконспекты ИТМО"},
				{Title: "Timsort: Sorting в Python", URL: "https://ru.wikipedia.org/wiki/Timsort", Source: "Википедия"},
			},
			Figures: []sets.Figure{
				{
					ID:    "complexity-halving-steps",
					Title: "16 чисел: 4 деления пополам до 1",
					Frames: []sets.FigureFrame{
						{Caption: "Начало: 16 чисел, делений 0.", Rows: []sets.FigureRow{
							{Label: "Числа", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16}, Window: &[2]int{0, 15}},
							{Label: "Осталось чисел", Cells: []any{16}},
							{Label: "Делений", Cells: []any{0}},
						}},
						{Caption: "После 1-го деления осталось 8 чисел. Вторая половина убрана.", Rows: []sets.FigureRow{
							{Label: "Числа", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16}, Dimmed: []int{8, 9, 10, 11, 12, 13, 14, 15}, Window: &[2]int{0, 7}},
							{Label: "Осталось чисел", Cells: []any{8}},
							{Label: "Делений", Cells: []any{1}},
						}},
						{Caption: "После 2-го деления осталось 4 числа. Вторая половина убрана.", Rows: []sets.FigureRow{
							{Label: "Числа", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16}, Dimmed: []int{4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15}, Window: &[2]int{0, 3}},
							{Label: "Осталось чисел", Cells: []any{4}},
							{Label: "Делений", Cells: []any{2}},
						}},
						{Caption: "После 3-го деления осталось 2 числа. Вторая половина убрана.", Rows: []sets.FigureRow{
							{Label: "Числа", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16}, Dimmed: []int{2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15}, Window: &[2]int{0, 1}},
							{Label: "Осталось чисел", Cells: []any{2}},
							{Label: "Делений", Cells: []any{3}},
						}},
						{Caption: "После 4-го деления осталось 1 число. Всего 4 деления: log₂ 16 = 4.", Rows: []sets.FigureRow{
							{Label: "Числа", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16}, Dimmed: []int{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15}, Window: &[2]int{0, 0}},
							{Label: "Осталось чисел", Cells: []any{1}},
							{Label: "Делений", Cells: []any{4}},
						}},
					},
				},
				{
					ID:    "complexity-merge-levels",
					Title: "Merge Sort на 8 числах: 3 уровня по 8 ходов",
					Frames: []sets.FigureFrame{
						{Caption: "Начало: каждое число стало списком длины 1. Такой список уже отсортирован. Ходов 0.", Rows: []sets.FigureRow{
							{Label: "8 списков длины 1", Cells: []any{6, 2, 7, 1, 8, 3, 5, 4}},
							{Label: "Ходов на уровне", Cells: []any{0}},
							{Label: "Ходов всего", Cells: []any{0}},
						}},
						{Caption: "Уровень 1: 4 Merge дают 4 списка длины 2. 8 ходов, всего 8.", Rows: []sets.FigureRow{
							{Label: "Merge [6] и [2]", Cells: []any{2, 6}},
							{Label: "Merge [7] и [1]", Cells: []any{1, 7}},
							{Label: "Merge [8] и [3]", Cells: []any{3, 8}},
							{Label: "Merge [5] и [4]", Cells: []any{4, 5}},
							{Label: "Ходов на уровне", Cells: []any{8}},
							{Label: "Ходов всего", Cells: []any{8}},
						}},
						{Caption: "Уровень 2: 2 Merge дают 2 списка длины 4. 8 ходов, всего 16.", Rows: []sets.FigureRow{
							{Label: "Merge [2, 6] и [1, 7]", Cells: []any{1, 2, 6, 7}},
							{Label: "Merge [3, 8] и [4, 5]", Cells: []any{3, 4, 5, 8}},
							{Label: "Ходов на уровне", Cells: []any{8}},
							{Label: "Ходов всего", Cells: []any{16}},
						}},
						{Caption: "Уровень 3: один Merge даёт весь список. 8 ходов, всего 24 = 8 · 3.", Rows: []sets.FigureRow{
							{Label: "Merge [1, 2, 6, 7] и [3, 4, 5, 8]", Cells: []any{1, 2, 3, 4, 5, 6, 7, 8}},
							{Label: "Ходов на уровне", Cells: []any{8}},
							{Label: "Ходов всего", Cells: []any{24}},
						}},
					},
				},
			},
		},
	},
}
