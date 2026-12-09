// Package heaps is the learning set "Heap (Priority Queue), Queue и Deque".
package heaps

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

func number(value int64) *int64 { return &value }

func text(value string) *string { return &value }

// Set is the content of the learning set.
var Set = sets.LearningSet{
	Slug:    "heaps-and-queues",
	Title:   "Heap (Priority Queue), Queue и Deque",
	Group:   "Окна и очереди",
	Summary: "Queue, Deque и Heap (Priority Queue) выбирают элементы по разным правилам. Вы используете Simulation, Monotonic Queue, K-Way Merge и Greedy. Для каждого решения считаете операции, пиковую дополнительную память и размер ответа.",
	Topics:  []string{"Queue", "Deque", "Heap (Priority Queue)", "Sliding Window", "Monotonic Queue", "Prefix Sum", "Dynamic Programming"},
	Chapters: []sets.Chapter{
		{
			Title:         "Queue и Deque",
			Summary:       "Queue сохраняет порядок прихода, Deque поддерживает оба конца. Вы считаете создание контейнера, сдвиги, повороты и шаги Simulation. Формула, счётчики и Josephus Recurrence помогают сократить время и память.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 1}, {Set: "permutations-and-combinations", Chapter: 4}, {Set: "two-pointers", Chapter: 1}},
			Lesson:        lesson1,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/time-needed-to-buy-tickets/",
					Number:     number(2073),
					Title:      "Time Needed to Buy Tickets",
					Difficulty: "easy",
					Topics:     []string{"Array", "Queue", "Simulation"},
					Note:       "Simulation хранит номера людей в Deque. n - число людей, b - число продаж до последнего билета человека k. Время: O(n + b), включая создание Deque и b шагов цикла. Память: O(n) дополнительно на Deque, ответ O(1). Для [3, 1, 2], k = 0 ответ 6. Linear Scan суммы min(t[i], T) при i ≤ k и min(t[i], T − 1) при i > k даёт O(n) времени и O(1) дополнительной памяти; T = t[k] до изменений.",
					Statement: `<p>В очереди за билетами стоят <code>n</code> человек. Человек <code>0</code> стоит в <strong>начале</strong> очереди, человек <code>n - 1</code> в <strong>конце</strong>.</p><p>Дан Array целых чисел <code>tickets</code> длины <code>n</code>, номера в нём <strong>начинаются с 0</strong>. Человек <code>i</code> хочет купить <code>tickets[i]</code> билетов.</p><p>Покупка одного билета занимает <strong>ровно 1 секунду</strong>. Человек покупает <strong>только 1 билет за раз</strong>. Чтобы купить ещё, он встаёт в <strong>конец</strong> очереди, и это происходит <strong>мгновенно</strong>. Если человеку больше не нужны билеты, он <strong>уходит</strong> из очереди.</p><p>Верните <strong>время</strong>, за которое человек, который <strong>в начале</strong> стоял на месте <strong>k</strong> (номера с 0), купит все свои билеты.</p><p>Метод класса <code>Solution</code>: <code>def timeRequiredToBuy(self, tickets: list[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> tickets = [2,3,2], k = 2
<strong>Выход:</strong> 6
<strong>Пояснение:</strong> человек k выделен жирным.
- Сначала очередь [2,3,<strong>2</strong>].
- Человек в начале купил билет, и через 1 секунду очередь [3,<strong>2</strong>,1].
- Дальше так же: через 2 секунды очередь [<strong>2</strong>,1,2].
- Через 3 секунды очередь [1,2,<strong>1</strong>].
- Через 4 секунды очередь [2,<strong>1</strong>]. Человек в начале ушёл из очереди.
- Через 5 секунд очередь [<strong>1</strong>,1].
- Через 6 секунд очередь [1]. Человек k купил все билеты, поэтому верните 6.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> tickets = [5,1,1,1], k = 0
<strong>Выход:</strong> 8
<strong>Пояснение:</strong>
- Сначала очередь [<strong>5</strong>,1,1,1].
- Человек в начале купил билет, и через 1 секунду очередь [1,1,1,<strong>4</strong>].
- Ещё через 3 секунды, через 4 секунды от начала, очередь [<strong>4</strong>].
- Ещё через 4 секунды, через 8 секунд от начала, очередь []. Человек k купил все билеты, поэтому верните 8.</pre><h3>Ограничения</h3><ul><li><code>n == tickets.length</code></li><li><code>1 ≤ n ≤ 100</code></li><li><code>1 ≤ tickets[i] ≤ 100</code></li><li><code>0 ≤ k &lt; n</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "timeRequiredToBuy"}, Cases: []sets.TestCase{
						{Input: "[[2,3,2],2]", Expected: text("6")},
						{Input: "[[5,1,1,1],0]", Expected: text("8")},
						{Input: "[[3,1,2],0]", Expected: text("6")},
						{Input: "[[1],0]", Expected: text("1")},
						{Input: "[[100,100],1]", Expected: text("200")},
						{Input: "[[2,6,3,4,5],2]", Expected: text("12")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/number-of-students-unable-to-eat-lunch/",
					Number:     number(1700),
					Title:      "Number of Students Unable to Eat Lunch",
					Difficulty: "easy",
					Topics:     []string{"Array", "Stack", "Queue", "Simulation"},
					Note:       "После полного круга отказов от верхнего бутерброда остановите Simulation; после выдачи обнулите счётчик отказов. n - число учеников. Время: O(n²) в худшем случае, перед каждой выдачей возможен полный проход. Память: O(n) для Deque, ответ O(1). Для students = [0, 0, 1], sandwiches = [1, 1, 0] ответ 2. Очередь только вращается по кругу, поэтому два счётчика желаний дают O(n) времени и O(1) дополнительной памяти.",
					Statement: `<p>В школьной столовой на обед дают круглые и квадратные бутерброды. Они обозначены числами <code>0</code> и <code>1</code> соответственно. Все ученики стоят в очереди. Каждый ученик хочет либо квадратный, либо круглый бутерброд.</p><p>Бутербродов в столовой столько же, сколько учеников. Бутерброды лежат <strong>стопкой</strong>. На каждом шаге:</p><ul><li>если ученик в начале очереди <strong>хочет</strong> верхний бутерброд стопки, он <strong>берёт его</strong> и уходит из очереди;</li><li>иначе он <strong>не берёт</strong> бутерброд и встаёт в конец очереди.</li></ul><p>Так продолжается, пока ни один ученик в очереди не хочет верхний бутерброд. Эти ученики остаются без обеда.</p><p>Даны два Array целых чисел <code>students</code> и <code>sandwiches</code>. <code>sandwiches[i]</code> это вид <code>i</code>-го бутерброда в стопке (<code>i = 0</code> это верх стопки). <code>students[j]</code> это бутерброд, который хочет <code>j</code>-й ученик в начальной очереди (<code>j = 0</code> это начало очереди). Верните <em>число учеников, которые останутся без обеда</em>.</p><p>Метод класса <code>Solution</code>: <code>def countStudents(self, students: list[int], sandwiches: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> students = [1,1,0,0], sandwiches = [0,1,0,1]
<strong>Выход:</strong> 0
<strong>Пояснение:</strong>
- Ученик в начале не берёт верхний бутерброд и встаёт в конец: students = [1,0,0,1].
- Ученик в начале не берёт верхний бутерброд и встаёт в конец: students = [0,0,1,1].
- Ученик в начале берёт верхний бутерброд и уходит: students = [0,1,1], sandwiches = [1,0,1].
- Ученик в начале не берёт верхний бутерброд и встаёт в конец: students = [1,1,0].
- Ученик в начале берёт верхний бутерброд и уходит: students = [1,0], sandwiches = [0,1].
- Ученик в начале не берёт верхний бутерброд и встаёт в конец: students = [0,1].
- Ученик в начале берёт верхний бутерброд и уходит: students = [1], sandwiches = [1].
- Ученик в начале берёт верхний бутерброд и уходит: students = [], sandwiches = [].
Значит, все ученики пообедали.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> students = [1,1,1,0,0,1], sandwiches = [1,0,0,0,1,1]
<strong>Выход:</strong> 3</pre><h3>Ограничения</h3><ul><li><code>1 ≤ students.length, sandwiches.length ≤ 100</code></li><li><code>students.length == sandwiches.length</code></li><li><code>sandwiches[i]</code> равно <code>0</code> или <code>1</code></li><li><code>students[i]</code> равно <code>0</code> или <code>1</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "countStudents"}, Cases: []sets.TestCase{
						{Input: "[[1,1,0,0],[0,1,0,1]]", Expected: text("0")},
						{Input: "[[1,1,1,0,0,1],[1,0,0,0,1,1]]", Expected: text("3")},
						{Input: "[[1,0,0,0],[0,0,1,1]]", Expected: text("1")},
						{Input: "[[1],[0]]", Expected: text("1")},
						{Input: "[[0],[0]]", Expected: text("0")},
						{Input: "[[1,1,0,0],[0,0,0,1]]", Expected: text("2")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1579/E1",
					Title:      "Permutation Minimization by Deque",
					Difficulty: "easy",
					Topics:     []string{"Array", "Deque", "Greedy"},
					Note:       "Codeforces, рейтинг 1000. Greedy сравнивает новое число с d[0] и кладёт меньшее в начало, остальные в конец. n - число элементов одного набора. Время: O(n), n − 1 сравнений и n добавлений. Память: O(1) рабочего состояния сверх Deque ответа из n чисел; копия в list добавит O(n). Для [3, 1, 2, 4] ответ [1, 3, 2, 4]. list.insert(0, x) даёт до n(n − 1)/2 сдвигов, O(n²). Для нескольких наборов сложите время, память считайте по наибольшему набору при обработке по одному.",
					Statement: `<p>Дана Permutation <code>p</code> размера <code>n</code>. Permutation размера <code>n</code> - это Array из <code>n</code> чисел, в котором каждое целое число от <code>1</code> до <code>n</code> встречается ровно один раз. Например, <code>[1, 4, 3, 2]</code> и <code>[4, 2, 1, 3]</code> подходят, а <code>[1, 2, 4]</code> и <code>[1, 2, 2]</code> нет.</p><p>Возьмём пустой Deque. В Deque можно добавлять элементы и в начало, и в конец. Например, в Deque лежит <code>[1, 5, 2]</code>. Если добавить 4 в начало, получится <code>[4, 1, 5, 2]</code>, а если в конец, то <code>[1, 5, 2, 4]</code>.</p><p>Элементы Permutation по очереди кладут в пустой Deque, от <code>p<sub>1</sub></code> до <code>p<sub>n</sub></code>. Перед добавлением каждого элемента можно выбрать, положить его в начало или в конец.</p><p>Например, для <code>p = [3, 1, 2, 4]</code> возможны такие действия:</p><ol><li>положить 3 в конец Deque: <code>[3]</code>;</li><li>положить 1 в начало Deque: <code>[1, 3]</code>;</li><li>положить 2 в конец Deque: <code>[1, 3, 2]</code>;</li><li>положить 4 в конец Deque: <code>[1, 3, 2, 4]</code>.</li></ol><p>Найдите наименьшую последовательность в Lexicographic Order, которая может лежать в Deque после обработки всего входа.</p><p>В Lexicographic Order последовательность <code>[x<sub>1</sub>, x<sub>2</sub>, ..., x<sub>n</sub>]</code> меньше <code>[y<sub>1</sub>, y<sub>2</sub>, ..., y<sub>n</sub>]</code>, если есть такое <code>i ≤ n</code>, что <code>x<sub>1</sub> = y<sub>1</sub></code>, <code>x<sub>2</sub> = y<sub>2</sub></code>, ..., <code>x<sub>i−1</sub> = y<sub>i−1</sub></code> и <code>x<sub>i</sub> &lt; y<sub>i</sub></code>. Другими словами, начало у последовательностей одинаковое (может быть, пустое), а следующий элемент <code>x</code> строго меньше элемента <code>y</code>. Например, <code>[1, 3, 2, 4]</code> меньше <code>[1, 3, 4, 2]</code>: после общего начала <code>[1, 3]</code> в первой идёт 2, а во второй 4.</p><h3>Входные данные</h3><p>В первой строке записано целое число <code>t</code> (<code>1 ≤ t ≤ 1000</code>): количество наборов входных данных.</p><p>Дальше идут <code>t</code> наборов. В первой строке набора записано целое число <code>n</code> (<code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>): размер Permutation. Во второй строке через пробел записаны <code>n</code> целых чисел <code>p<sub>i</sub></code> (<code>1 ≤ p<sub>i</sub> ≤ n</code>, все <code>p<sub>i</sub></code> разные): элементы Permutation.</p><p>Гарантируется, что сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Выведите <code>t</code> строк, по одной для каждого набора. В строке через пробел выведите <code>n</code> чисел: наименьшую последовательность в Lexicographic Order, которая может получиться в Deque.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>5
4
3 1 2 4
3
3 2 1
3
3 1 2
2
1 2
2
2 1</pre><p><strong>Выходные данные:</strong></p><pre>1 3 2 4
1 2 3
1 3 2
1 2
1 2</pre><p><strong>Пояснение:</strong> ответ <code>[1, 3, 2, 4]</code> первого набора получают действия из примера выше.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 1000</code></li><li><code>1 ≤ n ≤ 2 · 10<sup>5</sup></code></li><li><code>p</code> это Permutation чисел от 1 до <code>n</code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `5
4
3 1 2 4
3
3 2 1
3
3 1 2
2
1 2
2
2 1
`, Expected: text(`1 3 2 4
1 2 3
1 3 2
1 2
1 2
`)},
						{Input: `1
1
1
`, Expected: text(`1
`)},
						{Input: `1
5
1 2 3 4 5
`, Expected: text(`1 2 3 4 5
`)},
						{Input: `1
5
5 4 3 2 1
`, Expected: text(`1 2 3 4 5
`)},
						{Input: `1
6
4 6 2 5 1 3
`, Expected: text(`1 2 4 6 5 3
`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/find-the-winner-of-the-circular-game/",
					Number:     number(1823),
					Title:      "Find the Winner of the Circular Game",
					Difficulty: "medium",
					Topics:     []string{"Array", "Math", "Recursion", "Queue", "Simulation"},
					Note:       "Для n друзей Simulation делает rotate(−(k − 1)) и popleft. Пусть t_s = min((k − 1) mod s, s − ((k − 1) mod s)) при длине s. Время: O(n + t_2 + ... + t_n), верхняя оценка O(n²), при постоянном k время O(n). Память: O(n) для Deque, ответ O(1). При n = 6, k = 3 сумма расстояний 7, победитель 1. Josephus Recurrence J(1) = 0, J(s) = (J(s − 1) + k) mod s даёт O(n) времени и O(1) памяти при итеративном расчёте; ответ J(n) + 1.",
					Statement: `<p>В игре участвуют <code>n</code> друзей. Они сидят по кругу, их номера от <code>1</code> до <code>n</code> <strong>по часовой стрелке</strong>. Точнее: если идти по часовой стрелке от друга <code>i</code>, следующим будет друг <code>i + 1</code> для <code>1 ≤ i &lt; n</code>, а после друга <code>n</code> идёт друг <code>1</code>.</p><p>Правила игры:</p><ol><li><strong>Начните</strong> с друга <code>1</code>.</li><li>Отсчитайте <code>k</code> друзей по часовой стрелке, <strong>включая</strong> друга, с которого начали. Счёт идёт по кругу, и одного друга можно посчитать несколько раз.</li><li>Последний посчитанный друг выходит из круга и проигрывает.</li><li>Если в круге больше одного друга, вернитесь к шагу <code>2</code>. Новый счёт <strong>начинается</strong> с друга, который сидит <strong>сразу по часовой стрелке</strong> после того, кто вышел.</li><li>Иначе последний друг в круге побеждает.</li></ol><p>Даны число друзей <code>n</code> и целое число <code>k</code>. Верните <em>номер победителя</em>.</p><p>Метод класса <code>Solution</code>: <code>def findTheWinner(self, n: int, k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> n = 5, k = 2
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> шаги игры:
1) Начинаем с друга 1.
2) Считаем 2 друзей по часовой стрелке: это друзья 1 и 2.
3) Друг 2 выходит из круга. Следующий счёт начинается с друга 3.
4) Считаем 2 друзей по часовой стрелке: это друзья 3 и 4.
5) Друг 4 выходит из круга. Следующий счёт начинается с друга 5.
6) Считаем 2 друзей по часовой стрелке: это друзья 5 и 1.
7) Друг 1 выходит из круга. Следующий счёт начинается с друга 3.
8) Считаем 2 друзей по часовой стрелке: это друзья 3 и 5.
9) Друг 5 выходит из круга. Остался только друг 3, он победил.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> n = 6, k = 5
<strong>Выход:</strong> 1
<strong>Пояснение:</strong> друзья выходят в таком порядке: 5, 4, 6, 2, 3. Победил друг 1.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ k ≤ n ≤ 500</code></li></ul><p><strong>Дополнительный вопрос:</strong> можете ли вы решить задачу за O(n) времени и с O(1) дополнительной памятью?</p>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "findTheWinner"}, Cases: []sets.TestCase{
						{Input: "[5,2]", Expected: text("3")},
						{Input: "[6,5]", Expected: text("1")},
						{Input: "[1,1]", Expected: text("1")},
						{Input: "[7,3]", Expected: text("4")},
						{Input: "[7,7]", Expected: text("5")},
						{Input: "[500,1]", Expected: text("500")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/reveal-cards-in-increasing-order/",
					Number:     number(950),
					Title:      "Reveal Cards In Increasing Order",
					Difficulty: "medium",
					Topics:     []string{"Array", "Queue", "Sorting", "Simulation"},
					Note:       "Sorting карт и Simulation на Deque номеров мест 0..n − 1. n - число карт. Время: O(n log n) на Sorting и O(n) на 2n − 1 вызовов popleft и n − 1 вызовов append. Память: O(n) дополнительно для Deque и Sorting; ответ отдельно O(n). Для [1, 2, 3, 4] ответ [1, 3, 2, 4]. list.pop(0) может сделать Simulation квадратичной.",
					Statement: `<p>Дан Array целых чисел <code>deck</code>. Есть колода карт, на каждой карте записано своё число, и все числа <strong>разные</strong>. На <code>i</code>-й карте записано число <code>deck[i]</code>.</p><p>Карты можно сложить в колоду в любом порядке. Сначала все карты лежат в колоде лицом вниз (закрыты).</p><p>Повторяйте эти шаги, пока все карты не будут открыты:</p><ol><li>Возьмите верхнюю карту колоды, откройте её и уберите из колоды.</li><li>Если в колоде ещё есть карты, положите следующую верхнюю карту вниз колоды.</li><li>Если ещё есть закрытые карты, вернитесь к шагу 1. Иначе остановитесь.</li></ol><p>Верните <em>порядок карт в колоде, при котором карты откроются по возрастанию</em>.</p><p><strong>Обратите внимание:</strong> первое число ответа это верх колоды.</p><p>Метод класса <code>Solution</code>: <code>def deckRevealedIncreasing(self, deck: list[int]) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> deck = [17,13,11,2,3,5,7]
<strong>Выход:</strong> [2,13,3,11,5,17,7]
<strong>Пояснение:</strong>
Колода пришла в порядке [17,13,11,2,3,5,7] (этот порядок не важен), и мы меняем порядок.
После этого колода [2,13,3,11,5,17,7], сверху лежит 2.
Открываем 2 и кладём 13 вниз. Колода [3,11,5,17,7,13].
Открываем 3 и кладём 11 вниз. Колода [5,17,7,13,11].
Открываем 5 и кладём 17 вниз. Колода [7,13,11,17].
Открываем 7 и кладём 13 вниз. Колода [11,17,13].
Открываем 11 и кладём 17 вниз. Колода [13,17].
Открываем 13 и кладём 17 вниз. Колода [17].
Открываем 17.
Все карты открылись по возрастанию, значит, ответ верный.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> deck = [1,1000]
<strong>Выход:</strong> [1,1000]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ deck.length ≤ 1000</code></li><li><code>1 ≤ deck[i] ≤ 10<sup>6</sup></code></li><li>все числа <code>deck</code> разные</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "deckRevealedIncreasing"}, Cases: []sets.TestCase{
						{Input: "[[17,13,11,2,3,5,7]]", Expected: text("[2,13,3,11,5,17,7]")},
						{Input: "[[1,1000]]", Expected: text("[1,1000]")},
						{Input: "[[1]]", Expected: text("[1]")},
						{Input: "[[1,2,3,4]]", Expected: text("[1,3,2,4]")},
						{Input: "[[4,3,2,1,5]]", Expected: text("[1,5,2,4,3]")},
						{Input: "[[60,10,50,20,40,30]]", Expected: text("[10,40,20,60,30,50]")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:      "hq1-pop-end",
					Type:    "choice",
					Prompt:  "Сервер печати хранит номера заданий в Queue по порядку прихода: q = deque([104, 109, 106]) (новые номера добавлены в конец через append). Разработчик хочет забрать самое старое задание из начала Queue и ошибочно вызывает q.pop(). Что вернёт этот вызов?",
					Options: []string{"104", "109", "106", "None"},
					Answer:  2,
					Explain: "1. В Python метод q.append(x) добавляет новые элементы в правый конец (хвост) Deque: здесь 104 пришло первым, а 106 пришло последним. 2. Метод q.pop() без аргументов удаляет и возвращает элемент с правого конца (как в Stack), то есть самое новое задание 106. 3. Чтобы забрать самое старое задание 104 из начала Queue, нужен вызов q.popleft().",
					OptionExplains: []string{
						"104 лежит в начале (голове) Queue. Чтобы достать именно его, нужно вызвать q.popleft(), а не q.pop().",
						"109 лежит в середине и не выходит ни с одного из концов. Метод q.pop() берёт крайний правый элемент 106.",
						"",
						"Метод q.pop() не только удаляет последний элемент из Deque, но и возвращает его значение (в отличие от heapq.heapify).",
					},
				},
				{
					ID:      "hq1-pop-zero",
					Type:    "choice",
					Prompt:  "В начале запуска сервис накопил 200 000 входящих сообщений в обычном list events (добавляя в конец через append) и затем в цикле while events: обрабатывает их с начала через events.pop(0). Сколько примерно сдвигов ссылок сделает list.pop(0) до полного опустошения?",
					Options: []string{"200 000 сдвигов: по одному на каждое сообщение", "около 10 миллиардов сдвигов", "около 20 миллиардов сдвигов", "около 40 миллиардов сдвигов"},
					Answer:  2,
					Explain: "1. После удаления events[0] обычный list сдвигает все оставшиеся ссылки на одну ячейку влево: первый вызов делает 199 999 сдвигов, второй 199 998, и так до 0 на последнем элементе. 2. Сложим все сдвиги: 199 999 + 199 998 + ... + 1 = 200 000 · 199 999 / 2 = 19 999 900 000. 3. Это почти 20 миллиардов (2 · 10¹⁰) сдвигов за время O(n²): при 10⁷ шагов в секунду цикл займёт около 2000 с, поэтому для Queue с начала нужно брать collections.deque и вызывать popleft() за O(1).",
					OptionExplains: []string{
						"200 000 получится, только если считать один вызов popleft() у Deque за O(1). Обычный list не умеет сдвигать начало списка указателем и на каждом pop(0) переносит все оставшиеся ссылки влево.",
						"Около 10 миллиардов (n² / 4) получается, если разделить n² на 4 вместо 2. Сумма чисел от 1 до n − 1 равна n(n − 1) / 2, а не n² / 4.",
						"",
						"40 миллиардов это n² = 200 000 · 200 000: столько было бы, если бы каждый из 200 000 вызовов сдвигал все 200 000 ячеек, но на шаге i остаётся только n − 1 − i ссылок, и сумма равна половине от n(n − 1).",
					},
				},
				{
					ID:      "hq1-middle",
					Type:    "choice",
					Prompt:  "Плеер хранит плейлист из n треков в collections.deque playlist, чтобы быстро добавлять треки в конец и убирать проигранный трек из начала. Какая операция в худшем случае делает число шагов, пропорциональное n (время O(n))?",
					Options: []string{"playlist[0]", "playlist[-1]", "playlist[len(playlist) // 2]", "len(playlist)"},
					Answer:  2,
					Explain: "1. Внутри Deque хранит ссылки цепочкой блоков, поэтому доступ к обоим концам (playlist[0] и playlist[-1]) и чтение длины len(playlist) работают за O(1). 2. Чтобы прочитать элемент из середины playlist[len(playlist) // 2], Deque проходит по цепочке блоков от ближайшего конца. 3. Число блоков до середины растёт пропорционально n, поэтому такое обращение стоит O(n) времени; если нужен частый доступ по произвольному индексу, лучше использовать list.",
					OptionExplains: []string{
						"playlist[0] читает первый блок с головы Deque напрямую и работает за O(1) независимо от n.",
						"playlist[-1] читает последний блок с хвоста Deque напрямую и тоже работает за O(1).",
						"",
						"Длину Deque хранит в отдельном счётчике и не пересчитывает её обходом блоков, поэтому len(playlist) стоит O(1).",
					},
				},
				{
					ID:       "hq1-empty",
					Type:     "code",
					Prompt:   "Обработчик уведомлений берёт два сообщения из Queue за один запуск, но программист забыл проверить if q:. Что произойдёт при выполнении этого кода?",
					Language: "python",
					Code: `from collections import deque

q = deque(["payment_ok"])
first = q.popleft()
second = q.popleft()`,
					Options: []string{"second получит значение None", "возникнет ошибка IndexError", "возникнет ошибка StopIteration", `second снова получит "payment_ok"`},
					Answer:  1,
					Explain: `1. В начале в Queue лежит один элемент "payment_ok". 2. Первый вызов q.popleft() забирает "payment_ok" и оставляет Deque пустым. 3. Второй вызов q.popleft() пытается удалить элемент из пустого Deque и сразу вызывает IndexError, поэтому перед удалением нужно проверять if q:.`,
					OptionExplains: []string{
						"В Python popleft() у пустого Deque не возвращает None (в отличие от dict.get): при пустом контейнере сразу выбрасывается исключение.",
						"",
						"StopIteration возникает при переборе через next(), когда значения закончились, а методы удаления Deque (pop и popleft) при пустой структуре выбрасывают IndexError.",
						`Первый вызов q.popleft() уже удалил "payment_ok" из Deque, а не просто прочитал его (для чтения без удаления используют q[0]).`,
					},
				},
				{
					ID:       "hq1-tickets-code",
					Type:     "code",
					Prompt:   "Сервер раздаёт билеты в живой очереди: за 1 секунду первый человек в Queue покупает ровно 1 билет. Если человеку нужны ещё билеты (tickets[p] > 0), он мгновенно возвращается в конец Queue; иначе уходит. Какая строка нужна вместо ___, чтобы узнать секунду, когда человек k купит свой последний билет?",
					Language: "python",
					Code: `def time_required(tickets, k):
    q = deque(range(len(tickets)))
    time = 0
    while True:
        p = q.popleft()
        tickets[p] -= 1
        time += 1
        if p == k and tickets[p] == 0:
            return time
        if tickets[p] > 0:
            ___`,
					Options: []string{"q.append(p)", "q.appendleft(p)", "q.pop()", "q.append(tickets[p])"},
					Answer:  0,
					Explain: "1. После покупки одного билета человек p должен встать в конец (хвост) Queue, чтобы пропустить остальных. 2. В Deque добавление в правый конец выполняет q.append(p), а в начало забирает q.popleft(). 3. Проверим на tickets = [3, 1, 2], k = 0: человек 0 уходит в конец после первой секунды и покупает последний билет на 6-й секунде.",
					OptionExplains: []string{
						"",
						"q.appendleft(p) возвращает человека в начало Queue, а не в конец: при tickets = [3, 1, 2], k = 0 человек 0 купит все 3 билета подряд за 3 секунды вместо 6.",
						"q.pop() удаляет последнего человека из конца Queue, вместо того чтобы вернуть туда человека p.",
						"В Queue лежат номера людей (индексы 0..n − 1), а не остатки билетов: если положить tickets[p], код на следующем круге обратится к tickets по чужому номеру или получит IndexError.",
					},
				},
				{
					ID:      "hq1-lunch",
					Type:    "short",
					Prompt:  "В школьной столовой три ученика стоят в Queue с заказами students = [0, 0, 1] (0 в начале), а бутерброды лежат стопкой sandwiches = [1, 1, 0] (первый элемент сверху). Если первый ученик хочет верхний бутерброд, он берёт его и уходит; иначе встаёт в конец Queue. Сколько учеников останется без обеда?",
					Answer:  "2",
					Explain: "1. Начало: Queue [0, 0, 1], сверху стопки лежит 1. 2. Первые два ученика хотят 0, а сверху 1, поэтому они оба проходят в конец Queue: остаётся [1, 0, 0]. 3. Третий ученик хочет 1, берёт верхний бутерброд 1 и уходит: остаётся Queue [0, 0] и стопка [1, 0]. 4. Теперь верхний бутерброд снова 1, а оба оставшихся ученика хотят только 0. После полного круга из 2 отказов цикл останавливается, и 2 ученика остаются без обеда.",
					CommonMistakes: map[string]string{
						"1": "1 получится, если сравнить только количество нулей (два ученика и один бутерброд 0), забыв что верхний бутерброд 1 закрывает доступ к нижнему 0 и не уходит из стопки.",
						"0": "Никто не останется без обеда, только если бы заказы совпали по видам и не было блокировки сверху. Здесь в стопке два 1 и один 0, а среди учеников два 0 и один 1.",
						"3": "3 бывает, если остановиться сразу после первого отказа ученика 0, не давая очереди провернуться до ученика 1 в конце.",
					},
					WrongHint: "Выпишите Queue на каждом шаге и не забывайте: пока верхний бутерброд 1 никто не заберёт, нижний 0 из стопки достать нельзя.",
				},
				{
					ID:      "hq1-rotate-k",
					Type:    "choice",
					Prompt:  "В командной игре 7 участников сидят по кругу: d = deque([1, 2, 3, 4, 5, 6, 7]). Счёт начинается с участника 1 (в начале Deque), и выбывает каждый 4-й. Какой вызов поставит выбывающего участника в начало, чтобы сразу убрать его через d.popleft()?",
					Options: []string{"d.rotate(-3)", "d.rotate(3)", "d.rotate(-4)", "d.rotate(-2)"},
					Answer:  0,
					Explain: "1. Участник 1 уже находится на первом месте (d[0]), поэтому от 1-го до 4-го нужно сделать 4 − 1 = 3 шага вперёд по кругу. 2. В Python отрицательный аргумент rotate сдвигает Deque влево (голова круга уходит к хвосту), поэтому d.rotate(-3) даёт [4, 5, 6, 7, 1, 2, 3]. 3. Теперь d.popleft() удаляет четвёртого участника 4 и оставляет следующим началом игрока 5.",
					OptionExplains: []string{
						"",
						"Положительное число в rotate(3) сдвигает Deque вправо (от конца к началу), превращая d в [5, 6, 7, 1, 2, 3, 4]: popleft() уберёт 5 вместо 4.",
						"В d.rotate(-4) сдвинули на k = 4 шага вместо k − 1 = 3: так как первый участник уже стоит в d[0], четвёртый сдвиг перескочит через 4 и поставит в начало игрока 5.",
						"d.rotate(-2) сдвигает Deque только на 2 шага влево ([3, 4, 5, 6, 7, 1, 2]), поэтому popleft() удалит третьего игрока 3 вместо четвёртого.",
					},
				},
				{
					ID:      "hq1-reveal",
					Type:    "short",
					Prompt:  "Для фокуса с картами колоду разложили сверху вниз как [1, 2, 3, 4, 5]. Фокусник повторяет шаг: открывает верхнюю карту и убирает её на стол, а следующую карту перекладывает в низ колоды. Какая карта откроется третьей?",
					Answer:  "5",
					Explain: "1. Шаг 1: открываем верхнюю карту 1, перекладываем 2 вниз, остаётся [3, 4, 5, 2]. 2. Шаг 2: открываем 3, перекладываем 4 вниз, остаётся [5, 2, 4]. 3. Шаг 3: открываем верхнюю карту 5 (а 2 уходит вниз к 4). Значит, третьей откроется карта 5.",
					CommonMistakes: map[string]string{
						"3": "3 откроется второй, а не третьей; ответ 3 получится, только если забыть переносить каждую вторую карту в низ колоды.",
						"4": "4 попадёт в конец после второго открытия и выйдет только четвёртой: порядок открытия всех карт такой: 1, 3, 5, 4, 2.",
						"2": "2 переносится в низ колоды на первом шаге и обходит весь круг, открываясь самой последней (пятой).",
					},
					WrongHint: "Отслеживайте всю колоду целиком после каждого шага: одну карту убираете на стол, а следующую сразу отправляете в хвост.",
				},
			},
			Links: []sets.Link{
				{Title: "Deque и list в Python: стоимость операций", URL: "https://habr.com/ru/companies/vk/articles/700520/", Source: "Хабр"},
				{Title: "Queue: порядок операций", URL: "https://neerc.ifmo.ru/wiki/index.php?title=%D0%9E%D1%87%D0%B5%D1%80%D0%B5%D0%B4%D1%8C", Source: "Викиконспекты ИТМО"},
				{Title: "Deque: работа с двумя концами", URL: "https://neerc.ifmo.ru/wiki/index.php?title=%D0%94%D0%B5%D0%BA", Source: "Викиконспекты ИТМО"},
				{Title: "collections.deque", URL: "https://docs.python.org/3/library/collections.html#collections.deque", Source: "Python docs (англ.)"},
				{Title: "Queue на list: ограничения", URL: "https://docs.python.org/3/tutorial/datastructures.html#using-lists-as-queues", Source: "Python tutorial (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "hq1-queue",
					Title: "Queue: вызовы и длина",
					Frames: []sets.FigureFrame{
						{Caption: "q.append(5). Один вызов на конце, один живой элемент.", Rows: []sets.FigureRow{
							{Label: "q", Cells: []any{5}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "голова", Cell: 0}, {Name: "хвост", Cell: 0}}},
							{Label: "вызовы / живых", Cells: []any{1, 1}},
						}},
						{Caption: "q.append(8). Всего 2 вызова, живых элементов 2.", Rows: []sets.FigureRow{
							{Label: "q", Cells: []any{5, 8}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "голова", Cell: 0}, {Name: "хвост", Cell: 1}}},
							{Label: "вызовы / живых", Cells: []any{2, 2}},
						}},
						{Caption: "q.append(2). Всего 3 вызова, длина 3.", Rows: []sets.FigureRow{
							{Label: "q", Cells: []any{5, 8, 2}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "голова", Cell: 0}, {Name: "хвост", Cell: 2}}},
							{Label: "вызовы / живых", Cells: []any{3, 3}},
						}},
						{Caption: "q.popleft() вернул 5. Затемнённая ячейка показывает удалённое значение.", Rows: []sets.FigureRow{
							{Label: "q", Cells: []any{5, 8, 2}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "голова", Cell: 1}, {Name: "хвост", Cell: 2}}},
							{Label: "вызовы / живых", Cells: []any{4, 2}},
						}},
						{Caption: "q.append(7). Всего 5 вызовов, живых элементов 3.", Rows: []sets.FigureRow{
							{Label: "q", Cells: []any{8, 2, 7}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "голова", Cell: 0}, {Name: "хвост", Cell: 2}}},
							{Label: "вызовы / живых", Cells: []any{5, 3}},
						}},
						{Caption: "q.popleft() вернул 8. Для m вызовов на концах время O(m), дополнительная память O(h), где h - наибольшая длина.", Rows: []sets.FigureRow{
							{Label: "q", Cells: []any{8, 2, 7}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "голова", Cell: 1}, {Name: "хвост", Cell: 2}}},
							{Label: "вызовы / живых", Cells: []any{6, 2}},
						}},
					},
				},
				{
					ID:    "hq1-shift",
					Title: "list.pop(0): считаем сдвиги ссылок",
					Frames: []sets.FigureFrame{
						{Caption: "До удаления входной list содержит 5 ссылок. Сдвигов пока 0.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{5, 8, 2, 7, 4}, Marked: []int{0}},
							{Label: "сдвиги / длина", Cells: []any{0, 5}},
						}},
						{Caption: "pop(0) вернул 5 и сдвинул 4 ссылки на места 0..3. Удаление всех 5 значений даст 4 + 3 + 2 + 1 = 10 сдвигов, для n это n(n − 1)/2 и время O(n²).", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{8, 2, 7, 4}, Marked: []int{0, 1, 2, 3}},
							{Label: "сдвиги / длина", Cells: []any{4, 4}},
						}},
					},
				},
				{
					ID:    "hq1-deque",
					Title: "Deque: два конца",
					Frames: []sets.FigureFrame{
						{Caption: "Создание d из [2, 4, 5] копирует 3 ссылки за O(n), затем appendleft(1) кладёт 1 в начало за O(1); длина равна 4.", Rows: []sets.FigureRow{
							{Label: "d", Cells: []any{1, 2, 4, 5}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "голова", Cell: 0}, {Name: "хвост", Cell: 3}}},
							{Label: "вызовы / живых", Cells: []any{1, 4}},
						}},
						{Caption: "d.pop() забирает 5 с конца за O(1); живых элементов 3.", Rows: []sets.FigureRow{
							{Label: "d", Cells: []any{1, 2, 4, 5}, Dimmed: []int{3}, Pointers: &sets.Pointers{{Name: "голова", Cell: 0}, {Name: "хвост", Cell: 2}}},
							{Label: "вызовы / живых", Cells: []any{2, 3}},
						}},
					},
				},
				{
					ID:    "hq1-tickets",
					Title: "Simulation билетов: 6 продаж",
					Frames: []sets.FigureFrame{
						{Caption: "tickets = [3, 1, 2], k = 0. Созданы 3 номера. Продажа 1: человек 0 возвращается в конец. Счётчики: продажи, append в цикле, длина Queue.", Rows: []sets.FigureRow{
							{Label: "Queue", Cells: []any{1, 2, 0}, Marked: []int{2}},
							{Label: "осталось", Cells: []any{1, 2, 2}, Marked: []int{2}},
							{Label: "счётчики", Cells: []any{1, 1, 3}},
						}},
						{Caption: "Продажа 2: человек 1 уходит; в Queue 2 номера.", Rows: []sets.FigureRow{
							{Label: "Queue", Cells: []any{2, 0}, Marked: []int{1}},
							{Label: "осталось", Cells: []any{2, 2}, Marked: []int{1}},
							{Label: "счётчики", Cells: []any{2, 1, 2}},
						}},
						{Caption: "Продажа 3: человек 2 возвращается; в Queue 2 номера.", Rows: []sets.FigureRow{
							{Label: "Queue", Cells: []any{0, 2}, Marked: []int{0}},
							{Label: "осталось", Cells: []any{2, 1}, Marked: []int{0}},
							{Label: "счётчики", Cells: []any{3, 2, 2}},
						}},
						{Caption: "Продажа 4: человек 0 возвращается; в Queue 2 номера.", Rows: []sets.FigureRow{
							{Label: "Queue", Cells: []any{2, 0}, Marked: []int{1}},
							{Label: "осталось", Cells: []any{1, 1}, Marked: []int{1}},
							{Label: "счётчики", Cells: []any{4, 3, 2}},
						}},
						{Caption: "Продажа 5: человек 2 уходит; остался 1 номер.", Rows: []sets.FigureRow{
							{Label: "Queue", Cells: []any{0}, Marked: []int{0}},
							{Label: "осталось", Cells: []any{1}, Marked: []int{0}},
							{Label: "счётчики", Cells: []any{5, 3, 1}},
						}},
						{Caption: "Продажа 6: человек 0 закончил, ответ 6. Для n людей и b продаж время O(n + b), дополнительная память O(n).", Rows: []sets.FigureRow{
							{Label: "Queue", Cells: []any{0}, Dimmed: []int{0}},
							{Label: "осталось", Cells: []any{0}, Dimmed: []int{0}},
							{Label: "счётчики", Cells: []any{6, 3, 0}},
						}},
					},
				},
				{
					ID:    "hq1-rotate",
					Title: "Deque: расстояние поворота и длина",
					Frames: []sets.FigureFrame{
						{Caption: "Созданы 6 элементов за O(n), n = 6. Счёт начинается с 1, выбывает каждый третий.", Rows: []sets.FigureRow{
							{Label: "d", Cells: []any{1, 2, 3, 4, 5, 6}, Marked: []int{0, 1}},
							{Label: "расстояние / живых", Cells: []any{0, 6}},
						}},
						{Caption: "rotate(-2): −2 = 6 · (−1) + 4, поэтому a = 4 и кратчайшее расстояние t = min(4, 2) = 2. Время O(1 + t), дополнительная память O(1).", Rows: []sets.FigureRow{
							{Label: "d", Cells: []any{3, 4, 5, 6, 1, 2}, Marked: []int{4, 5}},
							{Label: "расстояние / живых", Cells: []any{2, 6}},
						}},
						{Caption: "popleft() за O(1) убрал 3; осталось 5 элементов. За всю игру n = 6, k = 3 сумма расстояний равна 7, и победит 1. Simulation занимает O(n) дополнительной памяти.", Rows: []sets.FigureRow{
							{Label: "d", Cells: []any{3, 4, 5, 6, 1, 2}, Dimmed: []int{0}},
							{Label: "удалений / живых", Cells: []any{1, 5}},
						}},
					},
				},
			},
		},
		{
			Title:         "Binary Heap: приоритет и стоимость",
			Summary:       "Min-Heap и Max-Heap выбирают элемент по приоритету. Вы выводите индексы Tree в list, высоту и стоимость Heapify, работаете с tuple и Min-Heap размера k и доказываете Greedy обменом.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 1}, {Set: "permutations-and-combinations", Chapter: 2}},
			Lesson:        lesson2,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/last-stone-weight/",
					Number:     number(1046),
					Title:      "Last Stone Weight",
					Difficulty: "easy",
					Topics:     []string{"Array", "Heap (Priority Queue)"},
					Note:       "n - число камней. Min-Heap отрицательных весов выбирает два максимума. Время: O(n log(n + 1)), включая O(n) на копию и Heapify; кругов не больше n - 1. Память: O(n) дополнительно для h, ответ O(1). Для [6, 4, 9, 2] ответ 1. Повторный Sorting имеет верхнюю оценку O(n² log(n + 1)) времени и O(n) рабочей памяти. Функции Max-Heap появились только в Python 3.14, поэтому для судей используйте −x.",
					Statement: `<p>Дан Array целых чисел <code>stones</code>: <code>stones[i]</code> это вес <code>i</code>-го камня.</p><p>Мы играем с камнями. На каждом ходу берём <strong>два самых тяжёлых камня</strong> и разбиваем их друг о друга. Пусть веса этих камней <code>x</code> и <code>y</code>, и <code>x ≤ y</code>. Результат удара:</p><ul><li>если <code>x == y</code>, оба камня разрушаются;</li><li>если <code>x != y</code>, камень веса <code>x</code> разрушается, а камень веса <code>y</code> получает новый вес <code>y - x</code>.</li></ul><p>В конце игры остаётся <strong>не больше одного</strong> камня.</p><p>Верните <em>вес последнего камня</em>. Если камней не осталось, верните <code>0</code>.</p><p>Метод класса <code>Solution</code>: <code>def lastStoneWeight(self, stones: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> stones = [2,7,4,1,8,1]
<strong>Выход:</strong> 1
<strong>Пояснение:</strong>
Разбиваем 7 и 8, получаем 1, и Array становится [2,4,1,1,1].
Разбиваем 2 и 4, получаем 2, и Array становится [2,1,1,1].
Разбиваем 2 и 1, получаем 1, и Array становится [1,1,1].
Разбиваем 1 и 1, получаем 0, и Array становится [1]. Это вес последнего камня.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> stones = [1]
<strong>Выход:</strong> 1</pre><h3>Ограничения</h3><ul><li><code>1 ≤ stones.length ≤ 30</code></li><li><code>1 ≤ stones[i] ≤ 1000</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "lastStoneWeight"}, Cases: []sets.TestCase{
						{Input: "[[2,7,4,1,8,1]]", Expected: text("1")},
						{Input: "[[1]]", Expected: text("1")},
						{Input: "[[2,2]]", Expected: text("0")},
						{Input: "[[10,4,2,10]]", Expected: text("2")},
						{Input: "[[1000,1]]", Expected: text("999")},
						{Input: "[[3,3,3]]", Expected: text("3")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/final-array-state-after-k-multiplication-operations-i/",
					Number:     number(3264),
					Title:      "Final Array State After K Multiplication Operations I",
					Difficulty: "easy",
					Topics:     []string{"Array", "Math", "Heap (Priority Queue)", "Simulation"},
					Note:       "tuple (число, индекс) сохраняет первое место при равенстве. n - длина nums, t = k - число умножений. Время: O(n + t log(n + 1)) на Heapify и t замен через heapreplace. Память: O(n) пар дополнительно; ответ из n чисел можно записывать во входной nums. При n = 5, t = 5 ответ [8, 4, 6, 5, 6]. Linear Scan на каждом шаге делает t(n - 1) сравнений: 20 в примере; O(n + tn) времени с выводом и O(1) рабочего состояния. При t ≤ 10 этот способ проще.",
					Statement: `<p>Даны Array целых чисел <code>nums</code>, целое число <code>k</code> и целое число <code>multiplier</code>.</p><p>Сделайте с <code>nums</code> ровно <code>k</code> операций. Каждая операция:</p><ul><li>Найдите <strong>наименьшее</strong> значение <code>x</code> в <code>nums</code>. Если наименьшее значение встречается несколько раз, выберите то, которое стоит <strong>первым</strong>.</li><li>Замените выбранное значение <code>x</code> на <code>x * multiplier</code>.</li></ul><p>Верните Array <code>nums</code> <em>после всех <code>k</code> операций</em>.</p><p>Метод класса <code>Solution</code>: <code>def getFinalState(self, nums: list[int], k: int, multiplier: int) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [2,1,3,5,6], k = 5, multiplier = 2
<strong>Выход:</strong> [8,4,6,5,6]
<strong>Пояснение:</strong>
После операции 1: [2, 2, 3, 5, 6]
После операции 2: [4, 2, 3, 5, 6]
После операции 3: [4, 4, 3, 5, 6]
После операции 4: [4, 4, 6, 5, 6]
После операции 5: [8, 4, 6, 5, 6]</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,2], k = 3, multiplier = 4
<strong>Выход:</strong> [16,8]
<strong>Пояснение:</strong>
После операции 1: [4, 2]
После операции 2: [4, 8]
После операции 3: [16, 8]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 100</code></li><li><code>1 ≤ nums[i] ≤ 100</code></li><li><code>1 ≤ k ≤ 10</code></li><li><code>1 ≤ multiplier ≤ 5</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "getFinalState"}, Cases: []sets.TestCase{
						{Input: "[[2,1,3,5,6],5,2]", Expected: text("[8,4,6,5,6]")},
						{Input: "[[1,2],3,4]", Expected: text("[16,8]")},
						{Input: "[[3,3,3],2,2]", Expected: text("[6,6,3]")},
						{Input: "[[5,5],10,1]", Expected: text("[5,5]")},
						{Input: "[[1],10,5]", Expected: text("[9765625]")},
						{Input: "[[2,3,5],3,2]", Expected: text("[8,6,5]")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1800/C2",
					Title:      "Powering the Hero (hard version)",
					Difficulty: "easy",
					Topics:     []string{"Array", "Greedy", "Heap (Priority Queue)"},
					Note:       "Codeforces, рейтинг 1100. Max-Heap временно назначает герою наибольший доступный бонус. Обмен назначений сохраняет сумму и даёт допустимый порядок стопки; герой берёт только вершину. n - число карт одного набора. Время: O(n log(n + 1)), каждый бонус входит один раз и выходит не больше одного раза. Память: O(n) дополнительно, ответ O(1). Для [4, 1, 0, 7, 0, 0] сумма 12. Linear Scan для каждого героя может дать O(n²). Sorting всей колоды нарушает доступность бонусов. Для нескольких наборов сложите время; при обработке по одному память зависит от наибольшего n.",
					Statement: `<p>Это сложная версия задачи. Она отличается от простой только ограничениями на <code>n</code> и <code>t</code>.</p><p>Есть колода из <code>n</code> карт. У каждой карты есть сила. Карты бывают двух видов:</p><ul><li>карта героя: её сила всегда равна 0;</li><li>карта бонуса: её сила всегда положительна.</li></ul><p>С колодой можно делать так:</p><ul><li>взять карту сверху колоды;</li><li>если это карта бонуса, её можно положить на верх своей стопки бонусов или в сброс;</li><li>если это карта героя, к его силе прибавляется сила верхней карты из стопки бонусов (если стопка не пуста). После этого герой входит в вашу армию, а использованный бонус уходит в сброс.</li></ul><p>Соберите такими действиями армию с наибольшей суммарной силой.</p><h3>Входные данные</h3><p>В первой строке записано целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>): количество наборов входных данных.</p><p>В первой строке каждого набора записано целое число <code>n</code> (<code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>): количество карт в колоде.</p><p>Во второй строке набора записаны <code>n</code> целых чисел <code>s<sub>1</sub>, s<sub>2</sub>, ..., s<sub>n</sub></code> (<code>0 ≤ s<sub>i</sub> ≤ 10<sup>9</sup></code>): силы карт сверху вниз.</p><p>Гарантируется, что сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Выведите <code>t</code> чисел, по одному для каждого набора: наибольшую суммарную силу армии.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>5
5
3 3 3 0 0
6
0 3 3 0 0 3
7
1 2 3 0 4 5 0
7
1 2 5 0 4 3 0
5
3 1 0 0 4</pre><p><strong>Выходные данные:</strong></p><pre>6
6
8
9
4</pre><p><strong>Пояснение:</strong> в первом наборе можно взять бонусы 1 и 2. Оба героя получат по 3 к силе. Если взять все бонусы, один из них останется без дела.</p><p>Во втором наборе героя сверху колоды усилить нельзя, а двух других героев можно усилить бонусами 2 и 3 и получить суммарную силу 6.</p><p>В четвёртом наборе можно взять бонусы 1, 2, 3, 5 и пропустить бонус 6. Тогда герой 4 получит от бонуса 3 силу 5, а герой 7 от бонуса 5 силу 4: 4 + 5 = 9.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>1 ≤ n ≤ 2 · 10<sup>5</sup></code></li><li><code>0 ≤ s<sub>i</sub> ≤ 10<sup>9</sup></code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `5
5
3 3 3 0 0
6
0 3 3 0 0 3
7
1 2 3 0 4 5 0
7
1 2 5 0 4 3 0
5
3 1 0 0 4
`, Expected: text(`6
6
8
9
4
`)},
						{Input: `3
1
0
1
5
4
0 5 0 0
`, Expected: text(`0
0
5
`)},
						{Input: `1
4
1000000000 1000000000 0 0
`, Expected: text(`2000000000
`)},
						{Input: `2
6
4 1 0 7 0 0
3
0 0 0
`, Expected: text(`12
0
`)},
						{Input: `1
7
2 9 0 3 0 0 0
`, Expected: text(`14
`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/kth-largest-element-in-an-array/",
					Number:     number(215),
					Title:      "Kth Largest Element in an Array",
					Difficulty: "medium",
					Topics:     []string{"Array", "Divide and Conquer", "Sorting", "Heap (Priority Queue)", "Quickselect"},
					Note:       "n - длина nums. Min-Heap размера k хранит k наибольших чисел с повторами. Время: O(n log(k + 1)), по одному посещению каждого числа и до одного обновления. Память: O(k) дополнительно, ответ O(1). Для [7, 2, 9, 4, 6, 1, 8], k = 3 ответ 7. Sorting требует O(n log n) времени и до O(n) памяти на копию.",
					Statement: `<p>Даны Array целых чисел <code>nums</code> и целое число <code>k</code>. Верните <em><code>k</code>-й по величине элемент Array</em>.</p><p>Обратите внимание: нужен <code>k</code>-й по величине элемент в отсортированном порядке, а не <code>k</code>-й среди разных значений.</p><p>Можете ли вы решить задачу без Sorting?</p><p>Метод класса <code>Solution</code>: <code>def findKthLargest(self, nums: list[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [3,2,1,5,6,4], k = 2
<strong>Выход:</strong> 5</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [3,2,3,1,2,4,5,5,6], k = 4
<strong>Выход:</strong> 4</pre><h3>Ограничения</h3><ul><li><code>1 ≤ k ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>-10<sup>4</sup> ≤ nums[i] ≤ 10<sup>4</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "findKthLargest"}, Cases: []sets.TestCase{
						{Input: "[[3,2,1,5,6,4],2]", Expected: text("5")},
						{Input: "[[3,2,3,1,2,4,5,5,6],4]", Expected: text("4")},
						{Input: "[[1],1]", Expected: text("1")},
						{Input: "[[-1,-3,-2],3]", Expected: text("-3")},
						{Input: "[[2,9,9,4],2]", Expected: text("9")},
						{Input: "[[-10000,10000,0],2]", Expected: text("0")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/top-k-frequent-words/",
					Number:     number(692),
					Title:      "Top K Frequent Words",
					Difficulty: "medium",
					Topics:     []string{"Array", "Hash Table", "String", "Trie", "Sorting", "Heap (Priority Queue)", "Bucket Sort", "Counting"},
					Note:       "Counter (dict частот), затем Heapify пар (−частота, слово) и k удалений. n - число слов, u ≤ n - разных слов; длина слова ≤ 10 букв, поэтому сравнение и обращение к dict стоят O(1). Время: ожидаемое O(n + k log(u + 1)), для k ≤ u это не больше O(n + k log(n + 1)). Память: O(u) дополнительно для Counter и h, ответ отдельно O(k) ссылок. Для [b, a, b, c, a], k = 2 ответ [a, b]. Sorting u разных слов после подсчёта частот даёт ожидаемое O(n + u log(u + 1)) времени и O(u) рабочей памяти.",
					Statement: `<p>Даны Array значений String <code>words</code> и целое число <code>k</code>. Верните <em><code>k</code> самых частых слов</em>.</p><p>Расположите ответ по <strong>частоте</strong> от большей к меньшей. Слова с одинаковой частотой расположите в <strong>Lexicographic Order</strong> (по алфавиту).</p><p>Метод класса <code>Solution</code>: <code>def topKFrequent(self, words: list[str], k: int) -&gt; list[str]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> words = ["i","love","leetcode","i","love","coding"], k = 2
<strong>Выход:</strong> ["i","love"]
<strong>Пояснение:</strong> "i" и "love" это два самых частых слова.
"i" стоит раньше "love", потому что идёт раньше по алфавиту.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> words = ["the","day","is","sunny","the","the","the","sunny","is","is"], k = 4
<strong>Выход:</strong> ["the","is","sunny","day"]
<strong>Пояснение:</strong> "the", "is", "sunny" и "day" это четыре самых частых слова.
Они встречаются 4, 3, 2 и 1 раз.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ words.length ≤ 500</code></li><li><code>1 ≤ words[i].length ≤ 10</code></li><li><code>words[i]</code> состоит из маленьких английских букв</li><li><code>k</code> от 1 до числа <strong>разных</strong> слов в <code>words</code></li></ul><p><strong>Дополнительный вопрос:</strong> можете ли вы при этих ограничениях длины слова решить задачу за ожидаемое O(n log(k + 1)) времени и O(n) дополнительной памяти, где n - число слов?</p>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "topKFrequent"}, Cases: []sets.TestCase{
						{Input: `[["i","love","leetcode","i","love","coding"],2]`, Expected: text(`["i","love"]`)},
						{Input: `[["the","day","is","sunny","the","the","the","sunny","is","is"],4]`, Expected: text(`["the","is","sunny","day"]`)},
						{Input: `[["a"],1]`, Expected: text(`["a"]`)},
						{Input: `[["z","y","x"],3]`, Expected: text(`["x","y","z"]`)},
						{Input: `[["aa","a","aa","b","a","b"],3]`, Expected: text(`["a","aa","b"]`)},
						{Input: `[["b","c","a","c","b","c"],2]`, Expected: text(`["c","b"]`)},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:      "hq2-max-place",
					Type:    "choice",
					Prompt:  "Сервис мониторинга хранит 6 разных значений задержки (в мс) в Min-Heap h на местах с индексами от 0 до 5. На каких местах может находиться самое большое значение?",
					Options: []string{"только на последнем месте 5 (h[-1])", "на любом из мест 3, 4 или 5 (в листьях)", "только на месте 1 или 2 (у детей корня)", "на любом месте от 1 до 5, кроме корня 0"},
					Answer:  1,
					Explain: "1. В Min-Heap длины 6 места 0, 1 и 2 имеют детей: у 0 дети 1 и 2, у 1 дети 3 и 4, а у 2 есть ребёнок 5 (у мест 3, 4 и 5 детей нет: 2 · 3 + 1 = 7 ≥ 6). 2. По правилу Min-Heap каждый родитель при разных числах строго меньше своих детей, поэтому ни один родитель (места 0, 1, 2) не может быть максимумом. 3. Следовательно, наибольшее число обязано лежать в одном из листьев (3, 4 или 5): например, в [1, 3, 2, 5, 9, 8] максимум 9 стоит на месте 4, а не в конце.",
					OptionExplains: []string{
						"Min-Heap гарантирует порядок только между родителем и детьми, а не упорядоченность всего списка: например, в корректном Min-Heap [1, 3, 2, 5, 9, 8] максимум 9 стоит на индексе 4, а не 5.",
						"",
						"У мест 1 и 2 есть собственные дети (3, 4 и 5), поэтому при разных числах h[1] и h[2] строго меньше своих детей и не могут быть наибольшими.",
						"Места 1 и 2 не равны корню 0, но они всё равно являются родителями для индексов 3, 4 и 5, поэтому не могут хранить максимум.",
					},
				},
				{
					ID:      "hq2-push-swaps",
					Type:    "short",
					Prompt:  "В Min-Heap планировщика уже лежит 31 задача на местах 0..30. Поступила срочная задача с самым высоким приоритетом, и её добавили в конец на индекс 31. Сколько обменов с родителем максимум сделает учебный подъём этой задачи?",
					Answer:  "5",
					Explain: "1. Найдём путь вверх от места 31 по формуле родителя (i − 1) // 2. 2. Индексы на пути: 31 -> 15 -> 7 -> 3 -> 1 -> 0. 3. Между 6 вершинами этого пути ровно 5 рёбер, поэтому подъём сделает не больше 5 обменов (глубина равна ⌊log₂ 32⌋ = 5).",
					CommonMistakes: map[string]string{
						"6":  "На пути от 31 до 0 действительно 6 вершин (31, 15, 7, 3, 1, 0), но обменов столько, сколько рёбер между ними: на 1 меньше, то есть 5.",
						"4":  "4 это высота прежней структуры из 31 элемента (⌊log₂ 31⌋ = 4), но новая задача добавлена на 32-е место с индексом 31, что открыло следующий уровень Binary Heap.",
						"31": "31 обмен бывает при вставке в отсортированный list, где сдвигаются все элементы; в Binary Heap подъём идёт только по одному пути к корню длиной O(log(h + 1)).",
					},
					WrongHint: "Выпишите цепочку родителей по формуле (i − 1) // 2 от индекса 31 до корня 0 и посчитайте переходы между соседними индексами.",
				},
				{
					ID:      "hq2-sift-down",
					Type:    "short",
					Prompt:  "Очередь срочности хранится в Min-Heap h = [1, 6, 2, 7, 8, 5, 3]. Самую срочную задачу 1 забрали вызовом heapq.heappop(h), а последнее число 3 перенесли в корень для спуска вниз. На каком индексе (с 0) остановится число 3 после восстановления Min-Heap?",
					Answer:  "2",
					Explain: "1. После удаления корня 1 и переноса последнего элемента 3 в начало получаем h = [3, 6, 2, 7, 8, 5] (индексы 0..5). 2. У корня 0 два ребёнка: левый h[1] = 6 и правый h[2] = 2. 3. Меньший из них равен 2 (индекс 2), и так как 3 > 2, меняем 3 и 2 местами: h = [2, 6, 3, 7, 8, 5]. 4. Теперь у места 2 остался только левый ребёнок h[5] = 5 (правый 2 · 2 + 2 = 6 вышел за длину 6). Условие 3 ≤ 5 выполнено, спуск закончен, число 3 стоит на индексе 2.",
					CommonMistakes: map[string]string{
						"0": "На месте 0 число 3 стоит только до спуска: оба ребёнка ниже, и 3 > 2, поэтому Min-Heap нарушен, и 3 должно опуститься к меньшему ребёнку.",
						"1": "На индекс 1 число 3 могло бы попасть, только если бы левый ребёнок 6 был меньше правого 2, или при ошибочном выборе первого ребёнка. Всегда спускаются к меньшему ребёнку (2 < 6).",
						"3": "3 это значение самого числа (или номер с 1), а не индекс с 0 в списке h после спуска.",
						"5": "С индексом 5 (значение 5) число 3 меняться не будет, потому что правило 3 ≤ 5 уже выполняется.",
					},
					WrongHint: "На каждом шаге спуска сравнивайте 3 с меньшим из его текущих детей и остановитесь, как только 3 окажется не больше ребёнка.",
				},
				{
					ID:       "hq2-heapify-none",
					Type:     "code",
					Prompt:   "Программист хочет быстро найти самую низкую задержку из списка latencies = [5, 3, 8] с помощью heapq. Что произойдёт при запуске этого кода?",
					Language: "python",
					Code: `import heapq

latencies = [5, 3, 8]
h = heapq.heapify(latencies)
print(h[0])`,
					Options: []string{"программа выведет 3", "программа выведет 5", "возникнет ошибка TypeError при обращении h[0]", "программа выведет None"},
					Answer:  2,
					Explain: "1. Функция heapq.heapify(latencies) перестраивает переданный list на месте и ничего не возвращает, то есть возвращает None. 2. После присваивания h = heapq.heapify(latencies) переменная h хранит None, хотя сам список latencies стал [3, 5, 8]. 3. Попытка прочитать h[0] у значения None сразу вызывает ошибку TypeError.",
					OptionExplains: []string{
						"3 оказалось в latencies[0], потому что heapify меняет список на месте. Но сама функция возвращает None, поэтому h равно None, а не [3, 5, 8].",
						"5 было в latencies[0] до вызова heapify, а h даже не указывает на список: heapify возвращает None.",
						"",
						"print(h) действительно вывело бы None, но код пытается взять индекс h[0] у None, а объект None не поддерживает индексацию и выбрасывает TypeError.",
					},
				},
				{
					ID:       "hq2-pop-negate",
					Type:     "code",
					Prompt:   "Планировщик выбирает задачу с самым большим весом из [5, 1, 8], используя Min-Heap с отрицательными числами. Что нужно написать на месте ___, чтобы извлечь максимальный вес 8 и убрать его из h?",
					Language: "python",
					Code: `import heapq

h = [-x for x in [5, 1, 8]]
heapq.heapify(h)
top = ___`,
					Options: []string{"-heapq.heappop(h)", "heapq.heappop(h)", "-h.pop()", "-h[0]"},
					Answer:  0,
					Explain: "1. После смены знака и heapify список h равен [-8, -1, -5]: наименьшее отрицательное число −8 лежит в корне h[0]. 2. Вызов heapq.heappop(h) извлекает корень −8, удаляет его из Heap и восстанавливает порядок для оставшихся [−5, −1]. 3. Знак минус перед вызовом превращает −8 обратно в исходный вес 8.",
					OptionExplains: []string{
						"",
						"heapq.heappop(h) вернёт −8 (отрицательную копию), забыв вернуть исходный положительный знак.",
						"Обычный h.pop() забирает последний элемент списка h[-1] (здесь −5), а не корень Min-Heap h[0]: вернётся 5 вместо 8.",
						"-h[0] только прочитает максимум 8 без удаления из h: на следующем шаге та же задача останется в корне и выйдет снова.",
					},
				},
				{
					ID:      "hq2-tuple-order",
					Type:    "short",
					Prompt:  "Балансировщик распределяет запросы между серверами 0, 1, 2, 3, 4, текущая нагрузка которых [3, 1, 3, 0, 1]. В пустой Min-Heap последовательно кладут tuple (нагрузка, номер_сервера) в порядке серверов 4, 3, 2, 1, 0 (сначала все 5 добавляются в Heap), а затем достают по одному через heappop. Какой номер сервера выйдет третьим?",
					Answer:  "4",
					Explain: "1. В Heap окажутся пары: (1, 4), (0, 3), (3, 2), (1, 1), (3, 0). 2. Сравнение tuple идёт слева направо: сначала по нагрузке, а при равной нагрузке по меньшему номеру сервера. 3. Извлекаем по возрастанию: первым выходит (0, 3) (сервер 3), вторым (1, 1) (сервер 1), третьим (1, 4) (сервер 4). Ответ: 4.",
					CommonMistakes: map[string]string{
						"1": "При равной нагрузке 1 второе поле tuple сравнивает номера серверов: (1, 1) < (1, 4), поэтому сервер 1 выходит вторым, а не третьим (порядок добавления не сохраняется).",
						"0": "0 это сервер с нагрузкой 3, он выйдет четвёртым ((3, 0)), когда все серверы с нагрузкой 0 и 1 уже будут извлечены.",
						"2": "Сервер 2 имеет нагрузку 3 и уступает серверу 0 при равенстве ((3, 0) < (3, 2)), поэтому он выйдет пятым, последним.",
						"3": "Сервер 3 имеет нагрузку 0 и выходит самым первым, а не третьим.",
					},
					WrongHint: "Выпишите все 5 пар (нагрузка, номер_сервера) и отсортируйте их сначала по нагрузке, а при равенстве по номеру сервера.",
				},
				{
					ID:      "hq2-tuple-dict",
					Type:    "choice",
					Prompt:  `Планировщик хранит задания как (приоритет, словарь_параметров). В Min-Heap h уже лежит (1, {"task": "sync"}). Теперь код вызывает heapq.heappush(h, (1, {"task": "email"})). Что случится?`,
					Options: []string{"возникнет ошибка TypeError, так как dict нельзя сравнивать через <", "оба tuple встанут в порядке добавления (FIFO при ничьей)", "tuple сравнятся по алфавиту значений внутри словарей", "heappush не упадёт, ошибка возникнет только при heappop"},
					Answer:  0,
					Explain: `1. При добавлении нового элемента heappush сразу сравнивает его с родителем через операцию <. 2. У обоих tuple первые поля равны (1 == 1), поэтому Python переходит ко второму полю и пытается сравнить два словаря: {"task": "email"} < {"task": "sync"}. 3. Тип dict не поддерживает оператор <, поэтому сразу возникнет TypeError; чтобы избежать падения, добавляйте уникальный счётчик вторым полем: (приоритет, счётчик, словарь).`,
					OptionExplains: []string{
						"",
						"heapq не запоминает порядок вставки: при равенстве первых полей Python всегда пытается сравнить следующие поля tuple через <.",
						"Словари dict в Python вообще не имеют порядка < ни по ключам, ни по значениям, поэтому сравнение завершится ошибкой TypeError.",
						"Чтобы восстановить правило Min-Heap после вставки, heappush сравнивает новый элемент с родителем немедленно во время самого вызова heappush.",
					},
				},
				{
					ID:      "hq2-kth-replace",
					Type:    "choice",
					Prompt:  "Монитор следит за 3 самыми большими откликами сервиса с помощью Min-Heap размера k = 3: сейчас h = [5, 8, 6]. Пришёл новый отклик 7, и код выполняет heapq.heapreplace(h, 7). Что будет лежать в h после этого вызова?",
					Options: []string{"h = [5, 7, 6]: ушло число 8", "h = [6, 8, 7]: ушло число 5", "h = [7, 8, 6]: 7 просто встало в корень", "h = [5, 8, 6, 7]: в Heap стало 4 элемента"},
					Answer:  1,
					Explain: "1. Min-Heap размера k хранит k наибольших элементов, а самый маленький из них (кандидат на вылет) стоит в корне h[0] = 5. 2. Так как 7 > 5, старый минимум 5 больше не входит в тройку лучших: вызов heapq.heapreplace(h, 7) удаляет корень 5, ставит 7 на его место и спускает вниз. 3. При спуске 7 сравнивается с меньшим ребёнком 6 (6 < 8): 7 > 6, они меняются местами, и остаётся h = [6, 8, 7].",
					OptionExplains: []string{
						"Min-Heap убирает наименьший элемент из корня (5), а не наибольший (8). Для поиска k-го по величине нельзя удалять максимум.",
						"",
						"heapreplace не просто перезаписывает h[0], а спускает новый элемент вниз, пока не восстановит Min-Heap: поскольку 7 > 6, корень 7 должен опуститься ниже 6.",
						"heapreplace сначала удаляет корень и сразу ставит новый элемент на его место, поэтому размер Min-Heap остаётся равным k = 3.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Binary Heap: устройство и операции", URL: "https://ru.algorithmica.org/cs/basic-structures/heap/", Source: "Алгоритмика"},
				{Title: "Binary Heap: реализация", URL: "https://habr.com/ru/articles/112222/", Source: "Хабр"},
				{Title: "Binary Heap и Priority Queue: визуализация", URL: "https://visualgo.net/en/heap", Source: "VisuAlgo (англ.)"},
				{Title: "heapq: реализация Priority Queue", URL: "https://docs.python.org/3/library/heapq.html#priority-queue-implementation-notes", Source: "Python docs (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "hq2-tree",
					Title: "Min-Heap: 6 элементов, 5 связей",
					Frames: []sets.FigureFrame{
						{Caption: "Место 1 хранит 3; дети 5 и 9 не меньше него. Показаны 2 сравнения. Весь Min-Heap содержит 6 элементов и 5 связей. Tree и Array - два вида одного list, а не 12 рабочих мест.", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{1, 3, 2, 5, 9, 8}, Marked: []int{1, 3, 4}, Tree: true},
							{Label: "h", Cells: []any{1, 3, 2, 5, 9, 8}, Marked: []int{1, 3, 4}},
							{Label: "связей / элементов", Cells: []any{5, 6}},
						}},
						{Caption: "Родитель места 5: (5 - 1) // 2 = 2. Здесь одно сравнение: 2 ≤ 8. Проверка всех n - 1 связей стоит O(n) времени и O(1) дополнительного состояния. Ответ - True или False.", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{1, 3, 2, 5, 9, 8}, Marked: []int{2, 5}, Tree: true},
							{Label: "h", Cells: []any{1, 3, 2, 5, 9, 8}, Marked: []int{2, 5}},
							{Label: "связей / элементов", Cells: []any{5, 6}},
						}},
						{Caption: "h[-1] = 8, но максимум 9 стоит на месте 4. Чтение минимума h[0] = 1 требует одного доступа: O(1) времени и памяти. Поиск максимума через Linear Scan 3 листьев потребует 2 сравнений, в общем O(n) времени.", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{1, 3, 2, 5, 9, 8}, Marked: []int{4, 5}, Tree: true},
							{Label: "h", Cells: []any{1, 3, 2, 5, 9, 8}, Marked: []int{4, 5}},
							{Label: "чтений корня / мест", Cells: []any{1, 6}},
						}},
					},
				},
				{
					ID:    "hq2-push-pop",
					Title: "Подъём и спуск: обмены учебной модели",
					Frames: []sets.FigureFrame{
						{Caption: "Добавили 0 на место 6. Длина и пик 7, обменов пока 0. Сравниваем с родителем 2. Считаем обмены учебной модели, а не внутренние перемещения heapq; два вида изображают один list.", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{1, 3, 2, 5, 9, 8, 0}, Marked: []int{6}, Tree: true},
							{Label: "h", Cells: []any{1, 3, 2, 5, 9, 8, 0}, Marked: []int{6}},
							{Label: "обмены / длина", Cells: []any{0, 7}},
						}},
						{Caption: "Обмен 0 и 2: первый обмен. Длина 7. Теперь сравниваем 0 с родителем 1.", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{1, 3, 0, 5, 9, 8, 2}, Marked: []int{2}, Tree: true},
							{Label: "h", Cells: []any{1, 3, 0, 5, 9, 8, 2}, Marked: []int{2}},
							{Label: "обмены / длина", Cells: []any{1, 7}},
						}},
						{Caption: "Обмен 0 и 1 завершает подъём: 2 сравнения и 2 обмена, длина 7. Временное состояние O(1). Длина пути ограничивает сравнения величиной O(log(h + 1)).", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{0, 3, 1, 5, 9, 8, 2}, Marked: []int{0}, Tree: true},
							{Label: "h", Cells: []any{0, 3, 1, 5, 9, 8, 2}, Marked: []int{0}},
							{Label: "обмены / длина", Cells: []any{2, 7}},
						}},
						{Caption: "Начинаем pop: выбран результат 0, последний элемент 2 займёт корень. Счётчик обменов спуска начинаем с 0. До удаления длина 7, результат - одно число.", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{0, 3, 1, 5, 9, 8, 2}, Dimmed: []int{0}, Tree: true},
							{Label: "h", Cells: []any{0, 3, 1, 5, 9, 8, 2}, Dimmed: []int{0}},
							{Label: "обмены / длина", Cells: []any{0, 7}},
						}},
						{Caption: "Перенесли 2 в корень, длина стала 6. Два сравнения: выбираем меньшего ребёнка 1 из 3 и 1, затем сравниваем 2 с 1. Обмен ещё не выполнен; пустая ячейка не хранится.", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{2, 3, 1, 5, 9, 8, ""}, Marked: []int{0}, Tree: true},
							{Label: "h", Cells: []any{2, 3, 1, 5, 9, 8, ""}, Marked: []int{0}},
							{Label: "обмены / длина", Cells: []any{0, 6}},
						}},
						{Caption: "Обмен 2 и 1. Третье сравнение: 2 ≤ 8, спуск завершён. Итог модели: 1 обмен спуска, 3 сравнения. Пик list 7, рабочее состояние O(1); для h элементов обновление требует O(log(h + 1)) сравнений.", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{1, 3, 2, 5, 9, 8}, Marked: []int{2}, Tree: true},
							{Label: "h", Cells: []any{1, 3, 2, 5, 9, 8}, Marked: []int{2}},
							{Label: "обмены / длина", Cells: []any{1, 6}},
						}},
					},
				},
				{
					ID:    "hq2-stones",
					Title: "Камни: 6 pop, 3 push, пик 4 элемента",
					Frames: []sets.FigureFrame{
						{Caption: "Для [6, 4, 9, 2] созданы 4 отрицательных веса, выполнен Heapify. Построение O(n), дополнительная память O(n). Счётчики pop и push относятся к циклу; два изображения показывают один h.", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{-9, -4, -6, -2}, Marked: []int{0}, Tree: true},
							{Label: "h", Cells: []any{-9, -4, -6, -2}, Marked: []int{0}},
							{Label: "pop / push / длина", Cells: []any{0, 0, 4}},
						}},
						{Caption: "Два pop выбрали 9 и 6. Один push вернул вес 3 со знаком минус. Итого 2 pop, 1 push, длина 3; пик остаётся 4.", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{-4, -2, -3}, Marked: []int{2}, Tree: true},
							{Label: "h", Cells: []any{-4, -2, -3}, Marked: []int{2}},
							{Label: "pop / push / длина", Cells: []any{2, 1, 3}},
						}},
						{Caption: "Выбраны 4 и 3, вернулся вес 1. Итого 4 pop, 2 push, длина 2. Каждый круг уменьшает длину хотя бы на 1.", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{-2, -1}, Marked: []int{1}, Tree: true},
							{Label: "h", Cells: []any{-2, -1}, Marked: []int{1}},
							{Label: "pop / push / длина", Cells: []any{4, 2, 2}},
						}},
						{Caption: "Выбраны 2 и 1, вернулся вес 1. Всего 3 круга, 6 pop, 3 push, пик 4. Время O(n log(n + 1)), дополнительная память O(n), ответ - одно число 1.", Rows: []sets.FigureRow{
							{Label: "Min-Heap", Cells: []any{-1}, Marked: []int{0}, Tree: true},
							{Label: "h", Cells: []any{-1}, Marked: []int{0}},
							{Label: "pop / push / длина", Cells: []any{6, 3, 1}},
						}},
					},
				},
				{
					ID:    "hq2-top3",
					Title: "Min-Heap размера 3: сравнения и замены",
					Frames: []sets.FigureFrame{
						{Caption: "n = 7, k = 3. Добавили 7: один push, длина 1. Счётчики: push, замены, длина. Array a - вход; Min-Heap и h показывают одну рабочую структуру.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{7, 2, 9, 4, 6, 1, 8}, Pointers: &sets.Pointers{{Name: "i", Cell: 0}}},
							{Label: "Min-Heap", Cells: []any{7}, Marked: []int{0}, Tree: true},
							{Label: "h", Cells: []any{7}, Marked: []int{0}},
							{Label: "счётчики", Cells: []any{1, 0, 1}},
						}},
						{Caption: "Добавили 2: второй push, длина 2. Сравнения внутри push входят в O(log(k + 1)); отдельные сравнения с корнем начнутся после заполнения.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{7, 2, 9, 4, 6, 1, 8}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}},
							{Label: "Min-Heap", Cells: []any{2, 7}, Marked: []int{0}, Tree: true},
							{Label: "h", Cells: []any{2, 7}, Marked: []int{0}},
							{Label: "счётчики", Cells: []any{2, 0, 2}},
						}},
						{Caption: "Добавили 9: третий push. Min-Heap заполнен, пик 3 элемента; h[0] = 2 - наименьшее из трёх лучших.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{7, 2, 9, 4, 6, 1, 8}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}},
							{Label: "Min-Heap", Cells: []any{2, 7, 9}, Marked: []int{2}, Tree: true},
							{Label: "h", Cells: []any{2, 7, 9}, Marked: []int{2}},
							{Label: "счётчики", Cells: []any{3, 0, 3}},
						}},
						{Caption: "Первое внешнее сравнение: 4 > 2. Первая замена корня даёт [4, 7, 9]. Длина остаётся 3.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{7, 2, 9, 4, 6, 1, 8}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}},
							{Label: "Min-Heap", Cells: []any{4, 7, 9}, Marked: []int{0}, Tree: true},
							{Label: "h", Cells: []any{4, 7, 9}, Marked: []int{0}},
							{Label: "счётчики", Cells: []any{3, 1, 3}},
						}},
						{Caption: "Второе внешнее сравнение: 6 > 4. Вторая замена даёт [6, 7, 9]. Длина 3.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{7, 2, 9, 4, 6, 1, 8}, Pointers: &sets.Pointers{{Name: "i", Cell: 4}}},
							{Label: "Min-Heap", Cells: []any{6, 7, 9}, Marked: []int{0}, Tree: true},
							{Label: "h", Cells: []any{6, 7, 9}, Marked: []int{0}},
							{Label: "счётчики", Cells: []any{3, 2, 3}},
						}},
						{Caption: "Третье внешнее сравнение: 1 ≤ 6. Замены нет, длина 3. Посещение элемента не обязательно вызывает обновление.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{7, 2, 9, 4, 6, 1, 8}, Pointers: &sets.Pointers{{Name: "i", Cell: 5}}},
							{Label: "Min-Heap", Cells: []any{6, 7, 9}, Marked: []int{0}, Tree: true},
							{Label: "h", Cells: []any{6, 7, 9}, Marked: []int{0}},
							{Label: "счётчики", Cells: []any{3, 2, 3}},
						}},
						{Caption: "Четвёртое внешнее сравнение: 8 > 6. Третья замена даёт [7, 8, 9]. Всего 3 push, 4 внешних сравнения, 3 замены; пик 3, ответ 7. Время O(n log(k + 1)), дополнительная память O(k), ответ O(1).", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{7, 2, 9, 4, 6, 1, 8}, Pointers: &sets.Pointers{{Name: "i", Cell: 6}}},
							{Label: "Min-Heap", Cells: []any{7, 8, 9}, Marked: []int{1}, Tree: true},
							{Label: "h", Cells: []any{7, 8, 9}, Marked: []int{1}},
							{Label: "счётчики", Cells: []any{3, 3, 3}},
						}},
					},
				},
			},
		},
		{
			Title:         "Sliding Window и Monotonic Queue",
			Summary:       "Monotonic Queue через Deque хранит номера кандидатов на максимум. Сравниваем работу и память с Heap, ищем окна с max − min ≤ limit и обновляем сумму вместе с границами Sliding Window.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "two-pointers", Chapter: 4}, {Set: "sliding-window", Chapter: 2}, {Set: "sliding-window", Chapter: 3}, {Set: "heaps-and-queues", Chapter: 1}},
			Lesson:        lesson3,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/sliding-window-maximum/",
					Number:     number(239),
					Title:      "Sliding Window Maximum",
					Difficulty: "hard",
					Topics:     []string{"Array", "Queue", "Sliding Window", "Heap (Priority Queue)", "Monotonic Queue", "Range Minimum/Maximum Query"},
					Note:       "Monotonic Deque хранит номера: сзади удаляйте меньшие или равные значения, спереди истёкшие номера. n - длина nums, k - ширина окна. Время: O(n) в худшем случае, n добавлений и не больше n удалений. Память: O(k) дополнительно; ответ отдельно O(n − k + 1). Brute Force посещает (n − k + 1)k элементов; Heap с отложенным удалением требует O(n log(n + 1)) времени и O(n) рабочих записей.",
					Statement: `<p>Дан Array целых чисел <code>nums</code>. Sliding Window размера <code>k</code> движется от левого края Array к правому. Видны только <code>k</code> чисел в окне. Каждый раз окно сдвигается вправо на одну позицию.</p><p>Верните <em>максимум каждого окна</em>.</p><p>Метод класса <code>Solution</code>: <code>def maxSlidingWindow(self, nums: list[int], k: int) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,3,-1,-3,5,3,6,7], k = 3
<strong>Выход:</strong> [3,3,5,5,6,7]
<strong>Пояснение:</strong> окна [1,3,-1], [3,-1,-3], [-1,-3,5], [-3,5,3], [5,3,6], [3,6,7] дают максимумы 3, 3, 5, 5, 6, 7.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1], k = 1
<strong>Выход:</strong> [1]</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>-10<sup>4</sup> ≤ nums[i] ≤ 10<sup>4</sup></code></li><li><code>1 ≤ k ≤ nums.length</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "maxSlidingWindow"}, Cases: []sets.TestCase{
						{Input: "[[1,3,-1,-3,5,3,6,7],3]", Expected: text("[3,3,5,5,6,7]")},
						{Input: "[[1],1]", Expected: text("[1]")},
						{Input: "[[4,-2,9,1],4]", Expected: text("[9]")},
						{Input: "[[5,-1,3],1]", Expected: text("[5,-1,3]")},
						{Input: "[[7,7,7,2],2]", Expected: text("[7,7,7]")},
						{Input: "[[-10000,0,10000,-5],2]", Expected: text("[0,10000,10000]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit/",
					Number:     number(1438),
					Title:      "Longest Continuous Subarray With Absolute Diff Less Than or Equal to Limit",
					Difficulty: "medium",
					Topics:     []string{"Array", "Queue", "Sliding Window", "Heap (Priority Queue)", "Ordered Set", "Monotonic Queue"},
					Note:       "Два Monotonic Deque дают максимум и минимум. Пока max − min > limit, сдвигайте l. n - длина nums, w - наибольшая проверяемая ширина до сжатия. Время: O(n) в худшем случае: 2n добавлений, не больше 2n удалений и n сдвигов l. Память: O(w) дополнительно, в худшем случае O(n); ответ отдельно O(1). Повторные max/min дают до O(n²) работы. При limit = 0 в окне остаются равные числа.",
					Statement: `<p>Даны Array целых чисел <code>nums</code> и целое число <code>limit</code>.</p><p>Верните <em>длину самого длинного непустого Subarray</em>, в котором модуль разности любых двух элементов не больше <code>limit</code>. Subarray состоит из соседних элементов Array.</p><p>Метод класса <code>Solution</code>: <code>def longestSubarray(self, nums: list[int], limit: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [8,2,4,7], limit = 4
<strong>Выход:</strong> 2
<strong>Пояснение:</strong> [2,4] и [4,7] подходят. В [8,2,4] разность 8 − 2 = 6, в [2,4,7] разность 7 − 2 = 5. Поэтому длина 3 и больше не подходит.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [10,1,2,4,7,2], limit = 5
<strong>Выход:</strong> 4
<strong>Пояснение:</strong> Subarray [2,4,7,2] подходит: max − min = 7 − 2 = 5. Добавить слева 1 нельзя: 7 − 1 = 6.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [4,2,2,2,4,4,2,2], limit = 0
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> при limit = 0 подходят только равные числа. Самый длинный Subarray [2,2,2], его длина 3.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>1 ≤ nums[i] ≤ 10<sup>9</sup></code></li><li><code>0 ≤ limit ≤ 10<sup>9</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "longestSubarray"}, Cases: []sets.TestCase{
						{Input: "[[8,2,4,7],4]", Expected: text("2")},
						{Input: "[[10,1,2,4,7,2],5]", Expected: text("4")},
						{Input: "[[4,2,2,2,4,4,2,2],0]", Expected: text("3")},
						{Input: "[[1],0]", Expected: text("1")},
						{Input: "[[1,1000000000],999999999]", Expected: text("2")},
						{Input: "[[1,5,6,7,8,10,6,5,6],4]", Expected: text("5")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/continuous-subarrays/",
					Number:     number(2762),
					Title:      "Continuous Subarrays",
					Difficulty: "medium",
					Topics:     []string{"Array", "Queue", "Sliding Window", "Heap (Priority Queue)", "Ordered Set", "Monotonic Queue"},
					Note:       "Для каждого r прибавляйте r − l + 1. n - длина nums, w - наибольшая ширина окна. Время: O(n) в худшем случае, границы и два Deque делают суммарно O(n) работы. Память: O(w) в общем случае; при целых значениях, limit = 2 и удалении равных сзади только O(1) живых записей. Ответ отдельно: одно целое до n(n + 1)/2. Для [5,4,2,4] нужны 4 прибавления, ответ 8; Brute Force проверяет 10 интервалов.",
					Statement: `<p>Дан Array целых чисел <code>nums</code> с нумерацией с 0. Subarray называется допустимым, если разность любых двух его элементов по модулю не больше 2.</p><p>Верните <em>общее число допустимых Subarray</em>. Subarray - непустая последовательность соседних элементов Array.</p><p>Метод класса <code>Solution</code>: <code>def continuousSubarrays(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [5,4,2,4]
<strong>Выход:</strong> 8
<strong>Пояснение:</strong> длина 1: [5], [4], [2], [4]; длина 2: [5,4], [4,2], [2,4]; длина 3: [4,2,4]. Длина 4 не подходит. Всего 4 + 3 + 1 = 8.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,2,3]
<strong>Выход:</strong> 6
<strong>Пояснение:</strong> подходят [1], [2], [3], [1,2], [2,3], [1,2,3]. Всего 3 + 2 + 1 = 6.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>1 ≤ nums[i] ≤ 10<sup>9</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "continuousSubarrays"}, Cases: []sets.TestCase{
						{Input: "[[5,4,2,4]]", Expected: text("8")},
						{Input: "[[1,2,3]]", Expected: text("6")},
						{Input: "[[7]]", Expected: text("1")},
						{Input: "[[1,1000000000,1]]", Expected: text("3")},
						{Input: "[[2,2,2,2]]", Expected: text("10")},
						{Input: "[[1,3,5,3,1]]", Expected: text("10")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/maximum-number-of-robots-within-budget/",
					Number:     number(2398),
					Title:      "Maximum Number of Robots Within Budget",
					Difficulty: "hard",
					Topics:     []string{"Array", "Binary Search", "Queue", "Sliding Window", "Heap (Priority Queue)", "Prefix Sum", "Monotonic Queue"},
					Note:       "Monotonic Deque даёт максимум chargeTimes; сумму runningCosts обновляйте при движении границ. Положительные стоимости позволяют сжимать окно, пока max + k · sum > budget. n - число роботов, w - наибольшая проверяемая ширина до сжатия. Время: O(n) в худшем случае; каждый номер добавляется и удаляется не больше раза. Память: O(w), в худшем случае O(n), ответ отдельно O(1). Повторный sum или max может добавить O(n²) работы.",
					Statement: `<p>Даны два Array положительных целых чисел <code>chargeTimes</code> и <code>runningCosts</code> длины <code>n</code>. Зарядка робота <code>i</code> стоит <code>chargeTimes[i]</code>, работа - <code>runningCosts[i]</code>. Дан бюджет <code>budget</code>.</p><p>Стоимость запуска <code>k</code> роботов подряд равна <code>max(chargeTimes) + k * sum(runningCosts)</code>. Максимум и сумма берутся только по выбранным роботам.</p><p>Верните <em>наибольшее число роботов подряд</em>, которых можно запустить в пределах бюджета.</p><p>Метод класса <code>Solution</code>: <code>def maximumRobots(self, chargeTimes: list[int], runningCosts: list[int], budget: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> chargeTimes = [3,6,1,3,4], runningCosts = [2,1,3,4,5], budget = 25
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> первые три робота стоят max(3,6,1) + 3 * sum(2,1,3) = 6 + 3 * 6 = 24. Ни одно окно длины 4 не укладывается в бюджет.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> chargeTimes = [11,12,19], runningCosts = [10,8,7], budget = 19
<strong>Выход:</strong> 0
<strong>Пояснение:</strong> даже один робот стоит больше бюджета: 21, 20 или 26.</pre><h3>Ограничения</h3><ul><li><code>chargeTimes.length == runningCosts.length == n</code></li><li><code>1 ≤ n ≤ 5 · 10<sup>4</sup></code></li><li><code>1 ≤ chargeTimes[i], runningCosts[i] ≤ 10<sup>5</sup></code></li><li><code>1 ≤ budget ≤ 10<sup>15</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "maximumRobots"}, Cases: []sets.TestCase{
						{Input: "[[3,6,1,3,4],[2,1,3,4,5],25]", Expected: text("3")},
						{Input: "[[11,12,19],[10,8,7],19]", Expected: text("0")},
						{Input: "[[5],[5],10]", Expected: text("1")},
						{Input: "[[1,1,1,1],[1,1,1,1],17]", Expected: text("4")},
						{Input: "[[10,1,1,1],[1,1,1,1],13]", Expected: text("3")},
						{Input: "[[100000,100000],[100000,100000],1000000000000000]", Expected: text("2")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:      "hq3-heap-stale",
					Type:    "choice",
					Prompt:  "Сервис ищет максимальную нагрузку в каждом Sliding Window длины k с помощью heapq, храня пары (−нагрузка, индекс). На шаге i пара в корне h[0] уже вышла за левую границу окна. Как нужно действовать, чтобы весь проход по n измерениям стоил O(n log(n + 1))?",
					Options: []string{"удалять корень в цикле while, пока его индекс ≤ i − k", "удалить корень одним if, ведь за шаг окно сдвигается лишь на 1", "пройти по всему списку h и удалить все пары с индексом ≤ i − k", "вызвать heapq.heapify(h), чтобы обновить приоритеты"},
					Answer:  0,
					Explain: "1. Устаревшие пары ниже корня не мешают, пока не всплывут в h[0], потому что в h[0] всегда лежит общий максимум всех оставшихся в h пар. 2. Когда h[0] оказывается за границей окна (h[0][1] ≤ i − k), его нужно удалять в цикле while до тех пор, пока корень снова не окажется внутри окна (у элемента текущего шага индекс i > i − k, так что Heap не опустеет). 3. Каждая пара добавляется один раз и удаляется не больше одного раза, поэтому весь проход стоит O(n log(n + 1)) времени и до O(n) памяти.",
					OptionExplains: []string{
						"",
						"Одной проверкой if ограничиться нельзя: за прежним максимумом могли прятаться сразу несколько старых элементов, и после его удаления все они по очереди всплывут в корень на одном и том же шаге.",
						"Поиск и удаление старых пар по всему списку h на каждом шаге тратит O(n) времени, что даёт квадратичное время O(n²) вместо O(n log(n + 1)).",
						"heapify только восстанавливает порядок Min-Heap и не удаляет старые элементы, поэтому устаревший максимум так и останется в корне h[0].",
					},
				},
				{
					ID:      "hq3-why-drop",
					Type:    "choice",
					Prompt:  "Датчик передаёт значения в потоке, и мы ищем максимум в Sliding Window длины k через Monotonic Deque. При обработке нового элемента x на шаге i алгоритм удаляет сзади старое значение y ≤ x. Почему y больше не понадобится?",
					Options: []string{"индекс элемента y уже вышел за пределы текущего окна", "x не меньше y и при сдвиге окна вправо уйдёт позже, чем y", "x гарантированно является максимумом всего окна", "без этого длина Deque превысит k"},
					Answer:  1,
					Explain: "1. Индекс нового элемента x больше индекса элемента y, значит x пришёл позже и останется внутри окна дольше, чем y (пока в окне есть y, в нём точно есть и x). 2. Так как x ≥ y, в любом будущем окне, содержащем y, элемент x даст максимум не меньше, чем y. 3. Поэтому y уже не сможет быть единственным или более свежим кандидатом на максимум, и его безопасно удалить сзади.",
					OptionExplains: []string{
						"Элемент y может находиться прямо внутри текущего окна: устаревшие индексы убирают спереди через popleft(), а сзади через pop() удаляют слабые кандидаты внутри окна.",
						"",
						"Элемент x удаляет более слабых соседей сзади, но не обязан быть максимумом всего окна: например, в [9, 1, 5] при k = 3 новое число 5 убирает 1, но максимумом остаётся 9.",
						"Ограничение длины окна не больше k контролирует удаление спереди (dq[0] ≤ i − k). Очистка сзади убирает именно проигравшие значения: например, при росте чисел в Deque остаётся всего 1 индекс.",
					},
				},
				{
					ID:      "hq3-store-index",
					Type:    "choice",
					Prompt:  "Почему в Monotonic Deque для Sliding Window обычно хранят индексы элементов, а не сами значения?",
					Options: []string{"по индексу сразу видно выход за границу окна (dq[0] ≤ i − k), и легко различать равные значения", "в коллекции deque можно хранить только целые числа", "индексы всегда стоят по убыванию, а значения могут повторяться", "хранение значений не позволяет сравнивать элементы между собой"},
					Answer:  0,
					Explain: "1. Индекс j показывает сразу и позицию элемента (при j ≤ i − k он вышел из окна), и его значение a[j] за O(1). 2. Если хранить только значения, при повторах (например, [5, 5, 2], k = 2) проверка dq[0] == a[i − k] может ошибочно удалить свежую пятёрку или потребует сохранять все дубликаты. 3. К тому же индексы в Deque всегда строго возрастают, поэтому устаревший индекс может быть только в начале dq[0].",
					OptionExplains: []string{
						"",
						"deque в Python умеет хранить любые объекты (числа, строки, tuple), дело не в типе элементов, а в проверке срока жизни в окне.",
						"Как раз наоборот: новые индексы добавляются справа и идут в Deque по строгому возрастанию (слева направо от старых к новым).",
						"Значения сравнивать можно и напрямую, но без индекса нельзя за O(1) понять, покинул ли элемент слева границы окна или это свежее повторение того же числа.",
					},
				},
				{
					ID:       "hq3-front-check",
					Type:     "code",
					Prompt:   "Окно длины k = 2, а значения за 4 шага равны a = [5, 1, 2, 3]. Изначально dq и res пусты. В проверке спереди по ошибке поставили знак < вместо <=. Что запишется в res на шаге i = 2?",
					Language: "python",
					Code: `dq, res = deque(), []
k = 2
a = [5, 1, 2, 3]
for i, x in enumerate(a):
    while dq and a[dq[-1]] <= x:
        dq.pop()
    dq.append(i)
    if dq[0] < i - k:
        dq.popleft()
    if i >= k - 1:
        res.append(a[dq[0]])`,
					Options: []string{"2", "1", "5", "IndexError"},
					Answer:  2,
					Explain: "1. Шаг i = 0 (x = 5): dq = [0]. 2. Шаг i = 1 (x = 1): 5 > 1, dq = [0, 1]; окно [5, 1], в res добавится 5. 3. Шаг i = 2 (x = 2): сзади удаляется индекс 1 (1 ≤ 2), добавляется 2 -> dq = [0, 2]. 4. Активное окно длины 2 имеет индексы [1, 2] (значения [1, 2]), поэтому индекс 0 уже истёк. Но проверка 0 < 2 − 2 (0 < 0) ложна, индекс 0 не удаляется, и в res попадает устаревшее значение a[0] = 5 вместо 2.",
					OptionExplains: []string{
						"2 это настоящий максимум окна [1, 2], но из-за знака < индекс 0 не был удалён при i − k = 0, и впереди остался элемент a[0] = 5.",
						"Индекс 1 (значение 1) был удалён сзади циклом while, как только пришло большее значение 2.",
						"",
						"На каждом шаге перед проверкой границ в dq добавляется текущий индекс i, поэтому dq гарантированно не пуст.",
					},
				},
				{
					ID:      "hq3-deque-size",
					Type:    "short",
					Prompt:  "Алгоритм ищет максимум Sliding Window длины k = 4 с помощью Monotonic Deque (с удалением ≤ сзади и ≤ i − k спереди) на данных о трафике a = [9, 2, 7, 5, 3, 1, 4]. Сколько индексов останется в Deque сразу после выполнения шага i = 6 (для последнего числа 4)?",
					Answer:  "2",
					Explain: "1. Проследим состояние Deque по шагам (индексы и значения): i = 0: [0] (9); i = 1: [0, 1] (9, 2); i = 2: 2 уходит сзади, [0, 2] (9, 7); i = 3: [0, 2, 3] (9, 7, 5); i = 4: 0 уходит спереди (0 ≤ 0), [2, 3, 4] (7, 5, 3); i = 5: [2, 3, 4, 5] (7, 5, 3, 1). 2. На шаге i = 6 приходит x = 4: сзади удаляются индексы 5 (1 ≤ 4) и 4 (3 ≤ 4), добавляется 6 -> [2, 3, 6]. 3. Проверка спереди: индекс 2 ≤ 6 − 4 (2 ≤ 2), поэтому 2 уходит через popleft(). Остаются 2 индекса: [3, 6] (значения 5 и 4).",
					CommonMistakes: map[string]string{
						"3": "3 остаётся, если забыть удалить истёкший индекс 2 спереди (на границе 2 == 6 − 4 нужна проверка <=, а не <).",
						"4": "4 это ширина окна k, но Monotonic Deque не хранит все k элементов окна: более слабые прошлые элементы (1 и 3) удаляются сзади при приходе 4.",
						"1": "1 индекс остался бы, только если бы новое число 4 было больше всех в окне, но 5 на индексе 3 больше 4 и остаётся в Deque.",
					},
					WrongHint: "Трассируйте индексы от i = 0 до i = 6 и на последнем шаге проверьте оба конца: сначала удалите сзади значения ≤ 4, затем удалите спереди индекс ≤ 2.",
				},
				{
					ID:      "hq3-min-deque",
					Type:    "choice",
					Prompt:  "Сервис ищет минимальную задержку в окне длины k = 3 с помощью Monotonic Deque на списке замеров a = [3, 5, 4, 1, 2]. Какие значения соответствуют индексам, лежащим в Deque сразу после шага i = 2 (обработки числа 4)?",
					Options: []string{"5, 4", "3, 4", "3, 5, 4", "4"},
					Answer:  1,
					Explain: "1. Для минимума в Deque поддерживаются возрастающие значения: сзади удаляются все элементы с a[dq[-1]] >= x. 2. Шаг i = 0 (3): dq = [0] (значения [3]). Шаг i = 1 (5): 3 < 5, dq = [0, 1] ([3, 5]). 3. Шаг i = 2 (4): 5 ≥ 4, поэтому индекс 1 (5) удаляется сзади, а 3 < 4 остаётся. Добавляем индекс 2 -> в Deque лежат индексы [0, 2], то есть значения 3 и 4.",
					OptionExplains: []string{
						"5 не может остаться перед 4: пока в окне есть 5 и 4, минимумом может стать 4, но никак не 5, поэтому 5 удаляется сзади.",
						"",
						"Monotonic Deque для минимума хранит только строго возрастающую цепочку кандидатов, поэтому 5 удаляется при приходе 4.",
						"Значение 3 < 4 и ещё не вышло за левую границу окна [0, 2] (условие 0 ≤ 2 − 3 ложно); 3 уйдёт спереди только на шаге i = 3, а пока оба индекса 0 и 2 остаются в Deque.",
					},
				},
				{
					ID:      "hq3-count",
					Type:    "short",
					Prompt:  "Датчик фиксирует показания температуры nums = [1, 3, 2, 4]. Отрезок показаний (непустой Subarray) считается стабильным, если max − min в нём не больше 2. Сколько всего стабильных Subarray есть в этом списке?",
					Answer:  "9",
					Explain: "1. Считаем число допустимых начал для каждой правой границы r по формуле r − l + 1 (Two Pointers + два Monotonic Deque). 2. r = 0 ([1]): l = 0, прибавляем 1 (всего 1). 3. r = 1 ([1, 3]): 3 − 1 = 2 ≤ 2, l = 0, прибавляем 2: [1, 3] и [3] (всего 3). 4. r = 2 ([1, 3, 2]): 3 − 1 = 2 ≤ 2, l = 0, прибавляем 3: [1, 3, 2], [3, 2], [2] (всего 6). 5. r = 3 ([1, 3, 2, 4]): при l = 0 разность 4 − 1 = 3 > 2, сдвигаем l = 1; окно [3, 2, 4] даёт 4 − 2 = 2 ≤ 2. Прибавляем 3 − 1 + 1 = 3: [3, 2, 4], [2, 4], [4]. Итого 1 + 2 + 3 + 3 = 9.",
					CommonMistakes: map[string]string{
						"10": "10 это общее число всех непустых Subarray длины 4 (4 · 5 / 2 = 10), но весь отрезок [1, 3, 2, 4] не подходит: 4 − 1 = 3 > 2.",
						"8":  "8 получается, если на последнем шаге сдвинуть l до 2 (посчитав только [2, 4] и [4]), хотя 3, 2 и 4 тоже укладываются в разность 4 − 2 = 2.",
						"5":  "5 получается, если не считать одиночные элементы [1], [3], [2], [4], для которых max − min = 0 ≤ 2.",
					},
					WrongHint: "Для каждой правой границы r найдите самую левую границу l, при которой max − min ≤ 2, и сложите числа допустимых начал r − l + 1.",
				},
				{
					ID:       "hq3-robot-cost",
					Type:     "code",
					Prompt:   "Сервер запускает подряд роботов с затратами заряда chargeTimes = [30] и работы runningCosts = [10] при бюджете budget = 20. Стоимость запуска равна max(chargeTimes) + k · sum(runningCosts). Программист забыл условие l <= r в цикле сжатия while. Что случится на первом же шаге r = 0?",
					Language: "python",
					Code: `dq = deque()
l = s = best = 0
for r in range(len(chargeTimes)):
    while dq and chargeTimes[dq[-1]] <= chargeTimes[r]:
        dq.pop()
    dq.append(r)
    s += runningCosts[r]
    while chargeTimes[dq[0]] + (r - l + 1) * s > budget:
        s -= runningCosts[l]
        l += 1
        if dq[0] < l:
            dq.popleft()
    best = max(best, r - l + 1)`,
					Options: []string{"цикл остановится и вернёт best = 0", "возникнет ошибка IndexError при чтении chargeTimes[dq[0]]", "best станет равен 1", "переменная s станет отрицательной"},
					Answer:  1,
					Explain: "1. На шаге r = 0 в dq добавляется индекс 0 (l = 0, s = 10). 2. Стоимость одного робота равна 30 + 1 · 10 = 40 > 20, поэтому запускается цикл while. 3. Внутри цикла s уменьшается до 0, l становится равно 1, и так как dq[0] = 0 < 1, индекс 0 удаляется через dq.popleft(): Deque становится пустым. 4. Без проверки l <= r цикл while снова проверяет условие, пытается прочитать dq[0] у пустого Deque и выбрасывает IndexError.",
					OptionExplains: []string{
						"best = 0 вернётся только с защитой while l <= r and ...: тогда при l = 1 > r = 0 цикл сжатия остановится до обращения к пустому dq[0].",
						"",
						"Единственный робот стоит 40 > 20, поэтому окно сжимается до пустого [1, 0], где r − l + 1 = 0, а без защиты l <= r программа даже не дойдёт до этой строки.",
						"После вычитания runningCosts[0] переменная s равна 0, а на следующей проверке условие упадёт на dq[0] ещё до повторного уменьшения s.",
					},
				},
			},
			Links: []sets.Link{
				{Title: "Sliding Window", URL: "https://usaco.guide/gold/sliding-window", Source: "USACO Guide (англ.)"},
				{Title: "Minimum Stack и Minimum Queue", URL: "https://cp-algorithms.com/data_structures/stack_queue_modification.html#queue-modification-method-2", Source: "cp-algorithms (англ.)"},
				{Title: "Monotonic Queue для Sliding Window", URL: "https://labuladong.online/en/algo/data-structure/monotonic-queue/", Source: "labuladong (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "hq3-naive",
					Title: "Brute Force: a = [2,7,3,1,5,2,6,4], k = 3",
					Frames: []sets.FigureFrame{
						{Caption: "Окно [2,7,3]: максимум 7. Счётчики работы накопительные: посещения элементов и сравнения значений. Рабочая память хранит один текущий максимум; число элементов ответа считаем отдельно.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Marked: []int{1}, Window: &[2]int{0, 2}},
							{Label: "ответ", Cells: []any{7, "", "", "", "", ""}, Marked: []int{0}},
							{Label: "посещений", Cells: []any{3}},
							{Label: "сравнений", Cells: []any{2}},
							{Label: "макс (чисел)", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "Окно [7,3,1]: ещё 3 посещения и 2 сравнения. Максимум 7.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Marked: []int{1}, Window: &[2]int{1, 3}},
							{Label: "ответ", Cells: []any{7, 7, "", "", "", ""}, Marked: []int{1}},
							{Label: "посещений", Cells: []any{6}},
							{Label: "сравнений", Cells: []any{4}},
							{Label: "макс (чисел)", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{2}},
						}},
						{Caption: "Окно [3,1,5]: максимум 5.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Marked: []int{4}, Window: &[2]int{2, 4}},
							{Label: "ответ", Cells: []any{7, 7, 5, "", "", ""}, Marked: []int{2}},
							{Label: "посещений", Cells: []any{9}},
							{Label: "сравнений", Cells: []any{6}},
							{Label: "макс (чисел)", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{3}},
						}},
						{Caption: "Окно [1,5,2]: максимум 5.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Marked: []int{4}, Window: &[2]int{3, 5}},
							{Label: "ответ", Cells: []any{7, 7, 5, 5, "", ""}, Marked: []int{3}},
							{Label: "посещений", Cells: []any{12}},
							{Label: "сравнений", Cells: []any{8}},
							{Label: "макс (чисел)", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{4}},
						}},
						{Caption: "Окно [5,2,6]: максимум 6.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Marked: []int{6}, Window: &[2]int{4, 6}},
							{Label: "ответ", Cells: []any{7, 7, 5, 5, 6, ""}, Marked: []int{4}},
							{Label: "посещений", Cells: []any{15}},
							{Label: "сравнений", Cells: []any{10}},
							{Label: "макс (чисел)", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{5}},
						}},
						{Caption: "Окно [2,6,4]: максимум 6. Всего 6 · 3 = 18 посещений и 6 · 2 = 12 сравнений. Срезы не создаём; индексы занимают постоянную память.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Marked: []int{6}, Window: &[2]int{5, 7}},
							{Label: "ответ", Cells: []any{7, 7, 5, 5, 6, 6}, Marked: []int{5}},
							{Label: "посещений", Cells: []any{18}},
							{Label: "сравнений", Cells: []any{12}},
							{Label: "макс (чисел)", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{6}},
						}},
					},
				},
				{
					ID:    "hq3-deque",
					Title: "Monotonic Deque: a = [2,7,3,1,5,2,6,4], k = 3",
					Frames: []sets.FigureFrame{
						{Caption: "x = 2 входит в пустой Deque. Считаем вызовы append, удаления через pop/popleft и сравнения значений сзади. Счётчики накопительные. Живые номера Deque и числа ответа показаны после шага.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Pointers: &sets.Pointers{{Name: "i", Cell: 0}}, Window: &[2]int{0, 0}},
							{Label: "номера", Cells: []any{0}, Marked: []int{0}},
							{Label: "значения", Cells: []any{2}, Marked: []int{0}},
							{Label: "ответ", Cells: []any{"", "", "", "", "", ""}},
							{Label: "append", Cells: []any{1}},
							{Label: "удалений", Cells: []any{0}},
							{Label: "сравнений", Cells: []any{0}},
							{Label: "живых Deque", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{0}},
						}},
						{Caption: "x = 7: число 2 удаляется сзади. Приглушённые ячейки показывают удалённые записи и в живую память не входят.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}, Window: &[2]int{0, 1}},
							{Label: "номера", Cells: []any{0, 1}, Marked: []int{1}, Dimmed: []int{0}},
							{Label: "значения", Cells: []any{2, 7}, Marked: []int{1}, Dimmed: []int{0}},
							{Label: "ответ", Cells: []any{"", "", "", "", "", ""}},
							{Label: "append", Cells: []any{2}},
							{Label: "удалений", Cells: []any{1}},
							{Label: "сравнений", Cells: []any{1}},
							{Label: "живых Deque", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{0}},
						}},
						{Caption: "x = 3 добавляется сзади. Номера [1,2], значения [7,3], первый ответ 7.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}, Window: &[2]int{0, 2}},
							{Label: "номера", Cells: []any{1, 2}, Marked: []int{1}},
							{Label: "значения", Cells: []any{7, 3}, Marked: []int{1}},
							{Label: "ответ", Cells: []any{7, "", "", "", "", ""}, Marked: []int{0}},
							{Label: "append", Cells: []any{3}},
							{Label: "удалений", Cells: []any{1}},
							{Label: "сравнений", Cells: []any{2}},
							{Label: "живых Deque", Cells: []any{2}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "x = 1 добавляется сзади. Номера [1,2,3], значения [7,3,1]. Достигнут пик 3 живых номера.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}, Window: &[2]int{1, 3}},
							{Label: "номера", Cells: []any{1, 2, 3}, Marked: []int{2}},
							{Label: "значения", Cells: []any{7, 3, 1}, Marked: []int{2}},
							{Label: "ответ", Cells: []any{7, 7, "", "", "", ""}, Marked: []int{1}},
							{Label: "append", Cells: []any{4}},
							{Label: "удалений", Cells: []any{1}},
							{Label: "сравнений", Cells: []any{3}},
							{Label: "живых Deque", Cells: []any{3}},
							{Label: "чисел ответа", Cells: []any{2}},
						}},
						{Caption: "x = 5: сзади уходят 1 и 3. Сравнение 7 ≤ 5 ложно. Номер 1 ≤ 4 − 3 уходит спереди. Остаётся номер 4, ответ 5.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Pointers: &sets.Pointers{{Name: "i", Cell: 4}}, Window: &[2]int{2, 4}},
							{Label: "номера", Cells: []any{1, 2, 3, 4}, Marked: []int{3}, Dimmed: []int{0, 1, 2}},
							{Label: "значения", Cells: []any{7, 3, 1, 5}, Marked: []int{3}, Dimmed: []int{0, 1, 2}},
							{Label: "ответ", Cells: []any{7, 7, 5, "", "", ""}, Marked: []int{2}},
							{Label: "append", Cells: []any{5}},
							{Label: "удалений", Cells: []any{4}},
							{Label: "сравнений", Cells: []any{6}},
							{Label: "живых Deque", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{3}},
						}},
						{Caption: "x = 2 добавляется сзади. Номера [4,5], значения [5,2], ответ 5.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Pointers: &sets.Pointers{{Name: "i", Cell: 5}}, Window: &[2]int{3, 5}},
							{Label: "номера", Cells: []any{4, 5}, Marked: []int{1}},
							{Label: "значения", Cells: []any{5, 2}, Marked: []int{1}},
							{Label: "ответ", Cells: []any{7, 7, 5, 5, "", ""}, Marked: []int{3}},
							{Label: "append", Cells: []any{6}},
							{Label: "удалений", Cells: []any{4}},
							{Label: "сравнений", Cells: []any{7}},
							{Label: "живых Deque", Cells: []any{2}},
							{Label: "чисел ответа", Cells: []any{4}},
						}},
						{Caption: "x = 6: сзади уходят 2 и 5. Остаётся номер 6, ответ 6.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Pointers: &sets.Pointers{{Name: "i", Cell: 6}}, Window: &[2]int{4, 6}},
							{Label: "номера", Cells: []any{4, 5, 6}, Marked: []int{2}, Dimmed: []int{0, 1}},
							{Label: "значения", Cells: []any{5, 2, 6}, Marked: []int{2}, Dimmed: []int{0, 1}},
							{Label: "ответ", Cells: []any{7, 7, 5, 5, 6, ""}, Marked: []int{4}},
							{Label: "append", Cells: []any{7}},
							{Label: "удалений", Cells: []any{6}},
							{Label: "сравнений", Cells: []any{9}},
							{Label: "живых Deque", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{5}},
						}},
						{Caption: "x = 4: номера [6,7], значения [6,4]. Всего 8 добавлений + 6 удалений = 14 ≤ 2n. Ещё были 10 сравнений сзади, 8 проверок срока и 6 записей ответа.", Rows: []sets.FigureRow{
							{Label: "a", Cells: []any{2, 7, 3, 1, 5, 2, 6, 4}, Pointers: &sets.Pointers{{Name: "i", Cell: 7}}, Window: &[2]int{5, 7}},
							{Label: "номера", Cells: []any{6, 7}, Marked: []int{1}},
							{Label: "значения", Cells: []any{6, 4}, Marked: []int{1}},
							{Label: "ответ", Cells: []any{7, 7, 5, 5, 6, 6}, Marked: []int{5}},
							{Label: "append", Cells: []any{8}},
							{Label: "удалений", Cells: []any{6}},
							{Label: "сравнений", Cells: []any{10}},
							{Label: "живых Deque", Cells: []any{2}},
							{Label: "пик Deque", Cells: []any{3}},
							{Label: "чисел ответа", Cells: []any{6}},
						}},
					},
				},
				{
					ID:    "hq3-two-deques",
					Title: "Два Monotonic Deque: nums = [4,8,5,6,7,1,2], limit = 3",
					Frames: []sets.FigureFrame{
						{Caption: "x = 4 входит в оба Deque. Окно [4], лучшая длина 1. Счётчики накапливают вызовы обоих Deque и сдвиги l. Живые записи и их пик считаем для двух Deque вместе, после сжатия; ответ хранит одно число.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{4, 8, 5, 6, 7, 1, 2}, Pointers: &sets.Pointers{{Name: "l", Cell: 0}, {Name: "r", Cell: 0}}, Window: &[2]int{0, 0}},
							{Label: "макс", Cells: []any{4}, Marked: []int{0}},
							{Label: "мин", Cells: []any{4}, Marked: []int{0}},
							{Label: "append", Cells: []any{2}},
							{Label: "удалений", Cells: []any{0}},
							{Label: "сдвигов l", Cells: []any{0}},
							{Label: "живых вместе", Cells: []any{2}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "x = 8: число 4 уходит сзади из Deque максимума. Разность 4 > 3, l = 1; число 4 уходит спереди из Deque минимума. Окно [8].", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{4, 8, 5, 6, 7, 1, 2}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 1}}, Window: &[2]int{1, 1}},
							{Label: "макс", Cells: []any{4, 8}, Marked: []int{1}, Dimmed: []int{0}},
							{Label: "мин", Cells: []any{4, 8}, Marked: []int{1}, Dimmed: []int{0}},
							{Label: "append", Cells: []any{4}},
							{Label: "удалений", Cells: []any{2}},
							{Label: "сдвигов l", Cells: []any{1}},
							{Label: "живых вместе", Cells: []any{2}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "x = 5: из Deque минимума сзади уходит 8. Окно [8,5], разность 3, лучшая длина 2.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{4, 8, 5, 6, 7, 1, 2}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 2}}, Window: &[2]int{1, 2}},
							{Label: "макс", Cells: []any{8, 5}, Marked: []int{1}},
							{Label: "мин", Cells: []any{8, 5}, Marked: []int{1}, Dimmed: []int{0}},
							{Label: "append", Cells: []any{6}},
							{Label: "удалений", Cells: []any{3}},
							{Label: "сдвигов l", Cells: []any{1}},
							{Label: "живых вместе", Cells: []any{3}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "x = 6: из Deque максимума сзади уходит 5. Окно [8,5,6], разность 3, лучшая длина 3.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{4, 8, 5, 6, 7, 1, 2}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 3}}, Window: &[2]int{1, 3}},
							{Label: "макс", Cells: []any{8, 5, 6}, Marked: []int{2}, Dimmed: []int{1}},
							{Label: "мин", Cells: []any{5, 6}, Marked: []int{1}},
							{Label: "append", Cells: []any{8}},
							{Label: "удалений", Cells: []any{4}},
							{Label: "сдвигов l", Cells: []any{1}},
							{Label: "живых вместе", Cells: []any{4}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "x = 7: из Deque максимума сзади уходит 6. Окно [8,5,6,7], лучшая длина 4. Пик двух Deque вместе - 5 номеров.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{4, 8, 5, 6, 7, 1, 2}, Pointers: &sets.Pointers{{Name: "l", Cell: 1}, {Name: "r", Cell: 4}}, Window: &[2]int{1, 4}},
							{Label: "макс", Cells: []any{8, 6, 7}, Marked: []int{2}, Dimmed: []int{1}},
							{Label: "мин", Cells: []any{5, 6, 7}, Marked: []int{2}},
							{Label: "append", Cells: []any{10}},
							{Label: "удалений", Cells: []any{5}},
							{Label: "сдвигов l", Cells: []any{1}},
							{Label: "живых вместе", Cells: []any{5}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "x = 1: сзади из Deque минимума уходят 7, 6, 5. l сдвигается с 1 до 5, спереди из Deque максимума уходят 8 и 7. Окно [1], ответ остаётся 4.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{4, 8, 5, 6, 7, 1, 2}, Pointers: &sets.Pointers{{Name: "l", Cell: 5}, {Name: "r", Cell: 5}}, Window: &[2]int{5, 5}},
							{Label: "макс", Cells: []any{8, 7, 1}, Marked: []int{2}, Dimmed: []int{0, 1}},
							{Label: "мин", Cells: []any{5, 6, 7, 1}, Marked: []int{3}, Dimmed: []int{0, 1, 2}},
							{Label: "append", Cells: []any{12}},
							{Label: "удалений", Cells: []any{10}},
							{Label: "сдвигов l", Cells: []any{5}},
							{Label: "живых вместе", Cells: []any{2}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "x = 2: из Deque максимума сзади уходит 1. Окно [1,2], ответ 4. Условие max − min проверено 7 + 5 = 12 раз за весь проход.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{4, 8, 5, 6, 7, 1, 2}, Pointers: &sets.Pointers{{Name: "l", Cell: 5}, {Name: "r", Cell: 6}}, Window: &[2]int{5, 6}},
							{Label: "макс", Cells: []any{1, 2}, Marked: []int{1}, Dimmed: []int{0}},
							{Label: "мин", Cells: []any{1, 2}, Marked: []int{1}},
							{Label: "append", Cells: []any{14}},
							{Label: "удалений", Cells: []any{11}},
							{Label: "сдвигов l", Cells: []any{5}},
							{Label: "живых вместе", Cells: []any{3}},
							{Label: "пик вместе", Cells: []any{5}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
					},
				},
				{
					ID:    "hq3-robots",
					Title: "Роботы, budget = 25: Monotonic Deque и сумма окна",
					Frames: []sets.FigureFrame{
						{Caption: "Окно 0..0: 3 + 1 · 2 = 5 ≤ 25. Счётчики вызовов накопительные; «обновл. суммы» считает прибавления и вычитания. Память после сжатия: живые номера Deque, одно число суммы и одно число ответа.", Rows: []sets.FigureRow{
							{Label: "charge", Cells: []any{3, 6, 1, 3, 4}, Pointers: &sets.Pointers{{Name: "l", Cell: 0}, {Name: "r", Cell: 0}}, Window: &[2]int{0, 0}},
							{Label: "cost", Cells: []any{2, 1, 3, 4, 5}, Window: &[2]int{0, 0}},
							{Label: "макс", Cells: []any{3}, Marked: []int{0}},
							{Label: "append", Cells: []any{1}},
							{Label: "удалений", Cells: []any{0}},
							{Label: "обновл. суммы", Cells: []any{1}},
							{Label: "живых Deque", Cells: []any{1}},
							{Label: "чисел суммы", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "Из Deque сзади уходит 3. Окно 0..1: 6 + 2 · 3 = 12 ≤ 25, лучшая длина 2.", Rows: []sets.FigureRow{
							{Label: "charge", Cells: []any{3, 6, 1, 3, 4}, Pointers: &sets.Pointers{{Name: "l", Cell: 0}, {Name: "r", Cell: 1}}, Window: &[2]int{0, 1}},
							{Label: "cost", Cells: []any{2, 1, 3, 4, 5}, Window: &[2]int{0, 1}},
							{Label: "макс", Cells: []any{3, 6}, Marked: []int{1}, Dimmed: []int{0}},
							{Label: "append", Cells: []any{2}},
							{Label: "удалений", Cells: []any{1}},
							{Label: "обновл. суммы", Cells: []any{2}},
							{Label: "живых Deque", Cells: []any{1}},
							{Label: "чисел суммы", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "Окно 0..2: 6 + 3 · 6 = 24 ≤ 25, лучшая длина 3. Пик Deque - 2 номера.", Rows: []sets.FigureRow{
							{Label: "charge", Cells: []any{3, 6, 1, 3, 4}, Pointers: &sets.Pointers{{Name: "l", Cell: 0}, {Name: "r", Cell: 2}}, Window: &[2]int{0, 2}},
							{Label: "cost", Cells: []any{2, 1, 3, 4, 5}, Window: &[2]int{0, 2}},
							{Label: "макс", Cells: []any{6, 1}, Marked: []int{1}},
							{Label: "append", Cells: []any{3}},
							{Label: "удалений", Cells: []any{1}},
							{Label: "обновл. суммы", Cells: []any{3}},
							{Label: "живых Deque", Cells: []any{2}},
							{Label: "чисел суммы", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "Сзади уходит 1. Окна 0..3 и 1..3 стоят 46 и 30, оба выше 25. Два вычитания дают l = 2, число 6 уходит спереди. Цена окна 2..3: 3 + 2 · 7 = 17.", Rows: []sets.FigureRow{
							{Label: "charge", Cells: []any{3, 6, 1, 3, 4}, Pointers: &sets.Pointers{{Name: "l", Cell: 2}, {Name: "r", Cell: 3}}, Window: &[2]int{2, 3}},
							{Label: "cost", Cells: []any{2, 1, 3, 4, 5}, Window: &[2]int{2, 3}},
							{Label: "макс", Cells: []any{6, 1, 3}, Marked: []int{2}, Dimmed: []int{0, 1}},
							{Label: "append", Cells: []any{4}},
							{Label: "удалений", Cells: []any{3}},
							{Label: "обновл. суммы", Cells: []any{6}},
							{Label: "живых Deque", Cells: []any{1}},
							{Label: "чисел суммы", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "Сзади уходит 3. Цена окна 2..4 равна 40 > 25. После вычитания cost[2] получаем l = 3, цена 4 + 2 · 9 = 22. Ответ 3; всего 8 проверок цены.", Rows: []sets.FigureRow{
							{Label: "charge", Cells: []any{3, 6, 1, 3, 4}, Pointers: &sets.Pointers{{Name: "l", Cell: 3}, {Name: "r", Cell: 4}}, Window: &[2]int{3, 4}},
							{Label: "cost", Cells: []any{2, 1, 3, 4, 5}, Window: &[2]int{3, 4}},
							{Label: "макс", Cells: []any{3, 4}, Marked: []int{1}, Dimmed: []int{0}},
							{Label: "append", Cells: []any{5}},
							{Label: "удалений", Cells: []any{4}},
							{Label: "обновл. суммы", Cells: []any{8}},
							{Label: "живых Deque", Cells: []any{1}},
							{Label: "пик Deque", Cells: []any{2}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
					},
				},
			},
		},
		{
			Title:         "Heap и Greedy",
			Summary:       "Heap выбирает лучшее из доступного сейчас. K-Way Merge, порядок задач, удаление худшего кандидата и выбор k пар: считаем операции, построение структуры, Sorting и память результата.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 1}, {Set: "permutations-and-combinations", Chapter: 2}, {Set: "two-pointers", Chapter: 3}, {Set: "binary-search", Chapter: 3}, {Set: "heaps-and-queues", Chapter: 2}},
			Lesson:        lesson4,
			Tasks: []sets.Task{
				{
					URL:        "https://leetcode.com/problems/kth-smallest-element-in-a-sorted-matrix/",
					Number:     number(378),
					Title:      "Kth Smallest Element in a Sorted Matrix",
					Difficulty: "medium",
					Topics:     []string{"Array", "Binary Search", "Sorting", "Heap (Priority Queue)", "Matrix"},
					Note:       "K-Way Merge строк Matrix: Heap хранит (число, строка, столбец). r - число строк, k - нужный порядковый номер. Время: O(r + k log(r + 1)) в худшем случае после Heapify и k удалений; чтение всех r² чисел отдельно O(r²). Память: O(r) дополнительно; ответ отдельно O(1). Sorting всех r² чисел требует O(r² log(r + 1)) времени и O(r²) рабочих записей. Повторы считаются.",
					Statement: `<p>Дана Matrix <code>matrix</code> размера <code>n x n</code>. Каждая строка и каждый столбец отсортированы по неубыванию. Верните <em><code>k</code>-й наименьший элемент</em>. Повторяющиеся значения считаются отдельно.</p><p>Найдите решение с дополнительной памятью меньше O(n<sup>2</sup>).</p><p>Метод класса <code>Solution</code>: <code>def kthSmallest(self, matrix: list[list[int]], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> matrix = [[1,5,9],[10,11,13],[12,13,15]], k = 8
<strong>Выход:</strong> 13
<strong>Пояснение:</strong> порядок чисел [1,5,9,10,11,12,13,13,15], восьмое число 13.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> matrix = [[-5]], k = 1
<strong>Выход:</strong> -5</pre><h3>Ограничения</h3><ul><li><code>n == matrix.length == matrix[i].length</code></li><li><code>1 ≤ n ≤ 300</code></li><li><code>-10<sup>9</sup> ≤ matrix[i][j] ≤ 10<sup>9</sup></code></li><li>Все строки и столбцы отсортированы по неубыванию.</li><li><code>1 ≤ k ≤ n<sup>2</sup></code></li></ul><p><strong>Дополнительный вопрос:</strong> можно ли решить задачу с O(1) рабочей памяти? Можно ли получить время O(n)? Последняя оценка требует более сложного алгоритма.</p>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "kthSmallest"}, Cases: []sets.TestCase{
						{Input: "[[[1,5,9],[10,11,13],[12,13,15]],8]", Expected: text("13")},
						{Input: "[[[-5]],1]", Expected: text("-5")},
						{Input: "[[[1,2],[1,3]],2]", Expected: text("1")},
						{Input: "[[[-10,-5,0],[-8,-3,2],[-6,1,9]],5]", Expected: text("-3")},
						{Input: "[[[-1000000000,1000000000],[1000000000,1000000000]],2]", Expected: text("1000000000")},
						{Input: "[[[1,3,5],[2,4,6],[7,8,9]],6]", Expected: text("6")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/maximum-subsequence-score/",
					Number:     number(2542),
					Title:      "Maximum Subsequence Score",
					Difficulty: "medium",
					Topics:     []string{"Array", "Greedy", "Sorting", "Heap (Priority Queue)"},
					Note:       "Sorting пар по nums2 от большего к меньшему, Min-Heap из k наибольших nums1 и сохранённая сумма. n - число пар, k - размер выбора. Время: O(n log(n + 1)) в худшем случае, включая Sorting и O(n log(k + 1)) для Heap. Память: O(n + k) = O(n) дополнительно; ответ отдельно O(1). Новый sum(h) при каждом полном Heap добавляет (n − k + 1)k посещений: общая оценка O(n log(n + 1) + nk).",
					Statement: `<p>Даны два Array неотрицательных целых чисел <code>nums1</code> и <code>nums2</code> длины <code>n</code> и положительное <code>k</code>. Выберите Subsequence из <code>k</code> разных номеров. Subsequence сохраняет исходный порядок, но номера могут идти не подряд.</p><p>Счёт равен сумме выбранных <code>nums1</code>, умноженной на минимум выбранных <code>nums2</code>. Верните <em>наибольший возможный счёт</em>.</p><p>Метод класса <code>Solution</code>: <code>def maxScore(self, nums1: list[int], nums2: list[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums1 = [1,3,3,2], nums2 = [2,1,3,4], k = 3
<strong>Выход:</strong> 12
<strong>Пояснение:</strong> варианты номеров и счёт:
0,1,2: (1+3+3) * min(2,1,3) = 7;
0,1,3: (1+3+2) * min(2,1,4) = 6;
0,2,3: (1+3+2) * min(2,3,4) = 12;
1,2,3: (3+3+2) * min(1,3,4) = 8.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums1 = [4,2,3,1,1], nums2 = [7,5,10,9,6], k = 1
<strong>Выход:</strong> 30
<strong>Пояснение:</strong> номер 2 даёт 3 * 10 = 30, это наибольший счёт.</pre><h3>Ограничения</h3><ul><li><code>n == nums1.length == nums2.length</code></li><li><code>1 ≤ n ≤ 10<sup>5</sup></code></li><li><code>0 ≤ nums1[i], nums2[j] ≤ 10<sup>5</sup></code></li><li><code>1 ≤ k ≤ n</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "maxScore"}, Cases: []sets.TestCase{
						{Input: "[[1,3,3,2],[2,1,3,4],3]", Expected: text("12")},
						{Input: "[[4,2,3,1,1],[7,5,10,9,6],1]", Expected: text("30")},
						{Input: "[[1,2,3],[3,2,1],3]", Expected: text("6")},
						{Input: "[[0,0],[5,5],1]", Expected: text("0")},
						{Input: "[[5,1,1],[1,5,5],2]", Expected: text("10")},
						{Input: "[[100000],[100000],1]", Expected: text("10000000000")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1526/C2",
					Title:      "Potions (Hard Version)",
					Difficulty: "medium",
					Topics:     []string{"Array", "Greedy", "Heap (Priority Queue)"},
					Note:       "Codeforces, рейтинг 1600. Эта задача сложнее других задач главы. Принимайте каждое зелье и добавляйте его в Min-Heap. Если здоровье отрицательно, удалите самое вредное принятое зелье; одного удаления достаточно. n - число зелий. Время: O(n log(n + 1)) в худшем случае, n добавлений и не больше n удалений. Память: O(n) дополнительно; ответ отдельно O(1). Brute Force по маскам с проверкой порядка требует O(n · 2ⁿ) времени.",
					Statement: `<p>Это сложная версия задачи с <code>n ≤ 200000</code>. В ряд стоят <code>n</code> зелий. Зелье <code>i</code> меняет здоровье на <code>a<sub>i</sub></code>, в том числе может уменьшить его.</p><p>Здоровье начинается с 0. Вы идёте слева направо. Каждое зелье можно выпить или пропустить. Здоровье всегда должно оставаться неотрицательным. Найдите наибольшее число зелий, которые можно выпить.</p><h3>Входные данные</h3><p>В первой строке целое <code>n</code>. Во второй строке <code>n</code> целых изменений здоровья <code>a<sub>1</sub>, ..., a<sub>n</sub></code>.</p><h3>Выходные данные</h3><p>Выведите наибольшее число принятых зелий.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>6
4 -4 1 -3 1 -3</pre><p><strong>Выходные данные:</strong></p><pre>5</pre><p><strong>Пояснение:</strong> можно выпить зелья 1, 3, 4, 5 и 6. Здоровье будет 4, 5, 2, 3, 0. Все 6 выпить нельзя.</p><h3>Ограничения</h3><ul><li><code>1 ≤ n ≤ 200000</code></li><li><code>-10<sup>9</sup> ≤ a<sub>i</sub> ≤ 10<sup>9</sup></code></li><li>Ограничение по времени: 1 секунда на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: `6
4 -4 1 -3 1 -3
`, Expected: text(`5
`)},
						{Input: `1
-5
`, Expected: text(`0
`)},
						{Input: `1
0
`, Expected: text(`1
`)},
						{Input: `5
5 -5 -1 -1 -1
`, Expected: text(`4
`)},
						{Input: `3
1000000000 -1000000000 -1000000000
`, Expected: text(`2
`)},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/single-threaded-cpu/",
					Number:     number(1834),
					Title:      "Single-Threaded CPU",
					Difficulty: "medium",
					Topics:     []string{"Array", "Sorting", "Heap (Priority Queue)"},
					Note:       "Sorting по приходу, Min-Heap из (длительность, номер) доступных задач. Если Heap пуст, перенесите время на следующий приход. n - число задач. Время: O(n log(n + 1)) в худшем случае: Sorting, n добавлений и n удалений. Память: O(n) дополнительно для порядка прихода, Sorting и Heap; ответ отдельно O(n) номеров. Ожидание по одному такту добавляет H шагов для H единиц простоя.",
					Statement: `<p>Даны <code>n</code> задач с номерами <code>0..n - 1</code> в виде двумерного Array <code>tasks</code>. Запись <code>tasks[i] = [enqueueTime<sub>i</sub>, processingTime<sub>i</sub>]</code> задаёт время прихода и длительность задачи.</p><p>Однопоточный процессор выполняет не больше одной задачи за раз. Когда он свободен, выбирает самую короткую из доступных задач; при равенстве длительностей - меньший номер. Если доступных задач нет, ждёт. Начатую задачу выполняет до конца без остановок.</p><p>Верните <em>порядок номеров выполненных задач</em>.</p><p>Метод класса <code>Solution</code>: <code>def getOrder(self, tasks: list[list[int]]) -&gt; list[int]</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> tasks = [[1,2],[2,4],[3,2],[4,1]]
<strong>Выход:</strong> [0,2,3,1]
<strong>Пояснение:</strong> задача 0 работает с 1 до 3, задача 2 с 3 до 5, задача 3 с 5 до 6, задача 1 с 6 до 10.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> tasks = [[7,10],[7,12],[7,5],[7,4],[7,2]]
<strong>Выход:</strong> [4,3,2,0,1]
<strong>Пояснение:</strong> все задачи пришли в 7. Длительности по порядку 2, 4, 5, 10, 12. Моменты завершения 9, 13, 18, 28, 40.</pre><h3>Ограничения</h3><ul><li><code>tasks.length == n</code></li><li><code>1 ≤ n ≤ 10<sup>5</sup></code></li><li><code>1 ≤ enqueueTime<sub>i</sub>, processingTime<sub>i</sub> ≤ 10<sup>9</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "getOrder"}, Cases: []sets.TestCase{
						{Input: "[[[1,2],[2,4],[3,2],[4,1]]]", Expected: text("[0,2,3,1]")},
						{Input: "[[[7,10],[7,12],[7,5],[7,4],[7,2]]]", Expected: text("[4,3,2,0,1]")},
						{Input: "[[[5,5]]]", Expected: text("[0]")},
						{Input: "[[[1,3],[10,2],[10,2]]]", Expected: text("[0,1,2]")},
						{Input: "[[[3,1],[1,1],[2,1]]]", Expected: text("[1,2,0]")},
						{Input: "[[[1000000000,1000000000],[1,1000000000]]]", Expected: text("[1,0]")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/total-cost-to-hire-k-workers/",
					Number:     number(2462),
					Title:      "Total Cost to Hire K Workers",
					Difficulty: "medium",
					Topics:     []string{"Array", "Two Pointers", "Heap (Priority Queue)", "Simulation"},
					Note:       "Два Min-Heap содержат доступных работников с концов. n - число цен, c = candidates, h = min(n, 2c), k - число наймов. Heapify начальных групп, затем пополнение с выбранной стороны при l ≤ r. Время: O(h + k log(h + 1)) в худшем случае; чтение входа отдельно O(n). Повторные вставки при построении стоят O(h log(h + 1)). Память: O(h) дополнительно; ответ отдельно O(1). Общий Sorting неверен, если не все работники доступны.",
					Statement: `<p>Дан Array целых цен <code>costs</code>. Нужно нанять ровно <code>k</code> работников за <code>k</code> раундов.</p><p>В каждом раунде доступны первые <code>candidates</code> и последние <code>candidates</code> оставшихся работников. Выберите минимальную цену; при равенстве - меньший номер. Если группы пересекаются, работник участвует в выборе один раз. Каждый работник может быть нанят только один раз. Порядок оставшихся сохраняется.</p><p>Верните <em>общую цену найма</em>.</p><p>Метод класса <code>Solution</code>: <code>def totalCost(self, costs: list[int], k: int, candidates: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> costs = [17,12,10,2,7,2,11,20,8], k = 3, candidates = 4
<strong>Выход:</strong> 11
<strong>Пояснение:</strong> по исходным номерам выбираем 3 с ценой 2, затем 5 с ценой 2, затем 4 с ценой 7. Цена 2 + 2 + 7 = 11.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> costs = [1,2,4,1], k = 3, candidates = 3
<strong>Выход:</strong> 4
<strong>Пояснение:</strong> все работники доступны. По исходным номерам выбираем 0, 3, 1. Цена 1 + 1 + 2 = 4.</pre><h3>Ограничения</h3><ul><li><code>1 ≤ costs.length ≤ 10<sup>5</sup></code></li><li><code>1 ≤ costs[i] ≤ 10<sup>5</sup></code></li><li><code>1 ≤ k, candidates ≤ costs.length</code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "totalCost"}, Cases: []sets.TestCase{
						{Input: "[[17,12,10,2,7,2,11,20,8],3,4]", Expected: text("11")},
						{Input: "[[1,2,4,1],3,3]", Expected: text("4")},
						{Input: "[[5],1,1]", Expected: text("5")},
						{Input: "[[2,1,9,9,5,2],2,1]", Expected: text("3")},
						{Input: "[[1,2],2,2]", Expected: text("3")},
						{Input: "[[100000,100000,100000],3,1]", Expected: text("300000")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:      "hq4-merge-tuple",
					Type:    "choice",
					Prompt:  "Агрегатор объединяет k отсортированных по времени лент событий (каждая хранится как list) в один общий поток через K-Way Merge и heapq. Какой tuple нужно класть в Min-Heap, чтобы события выходили по возрастанию времени и после heappop было понятно, откуда взять следующее?",
					Options: []string{"только время события", "(время, номер_ленты, позиция)", "(позиция, время)", "(номер_ленты, позиция, время)"},
					Answer:  1,
					Explain: "1. Python сравнивает tuple по полям слева направо, поэтому на первое место ставим время события: так в корне Min-Heap всегда окажется самое раннее из текущих событий. 2. После вызова heappop(h) нужно взять следующее событие из того же источника: второе поле (номер ленты) указывает нужный список, а третье (позиция) задаёт индекс текущего элемента (следующий берём по позиция + 1).",
					OptionExplains: []string{
						"Если класть только число, после извлечения минимума программа не узнает, из какого списка и с какого индекса нужно доложить следующее событие.",
						"",
						"Если поставить позицию на первое место, Min-Heap выдаст сначала все нулевые элементы всех лент, затем первые и так далее, нарушив порядок времени.",
						"Если поставить номер_ленты первым, heapq сначала полностью выгрузит всю ленту 0, затем ленту 1 и так далее, не смешивая события по времени.",
					},
				},
				{
					ID:      "hq4-merge-next",
					Type:    "short",
					Prompt:  "Сервис сливает три отсортированные ленты цен [2, 8, 9], [1, 4, 14] и [3, 5, 6] алгоритмом K-Way Merge через Min-Heap (сначала в Heap лежат первые числа каждой ленты: 2, 1 и 3). Какое число алгоритм положит в Heap сразу после удаления числа 4?",
					Answer:  "14",
					Explain: "1. На старте в Heap лежат первые элементы лент: (1, 1, 0), (2, 0, 0), (3, 2, 0). 2. Извлекаем 1 (добавляем 4 из ленты 1), затем 2 (добавляем 8 из ленты 0), затем 3 (добавляем 5 из ленты 2). 3. На четвёртом шаге в корне лежит 4 из ленты 1 на позиции 1: сразу после его удаления в Heap кладётся следующий элемент той же ленты: число 14 (позиция 2).",
					CommonMistakes: map[string]string{
						"5": "5 уже попало в Heap на предыдущем шаге, когда из третьей ленты удалили число 3.",
						"8": "8 уже было добавлено на втором шаге после удаления числа 2 из первой ленты.",
						"6": "6 стоит в третьей ленте после 5, а число 4 находится во второй ленте [1, 4, 14], откуда следующим идёт 14.",
					},
					WrongHint: "Найдите, в какой ленте находится число 4 и какое число стоит сразу после него в этой же ленте.",
				},
				{
					ID:       "hq4-merge-step",
					Type:     "code",
					Prompt:   "На одном шаге K-Way Merge код достаёт минимальное событие из Min-Heap h и добавляет в out. Какой tuple нужно передать в heappush на месте ___, чтобы доложить следующий элемент из той же ленты?",
					Language: "python",
					Code: `v, i, j = heapq.heappop(h)
out.append(v)
if j + 1 < len(lists[i]):
    heapq.heappush(h, ___)`,
					Options: []string{"(i, lists[i][j + 1], j + 1)", "(lists[i][j + 1], i, j)", "(lists[i][j + 1], i, j + 1)", "(lists[i][j + 1], j + 1, i)"},
					Answer:  2,
					Explain: "1. Распаковка v, i, j = heapq.heappop(h) показывает формат записи: (значение, номер_списка, позиция). 2. Мы хотим взять следующий элемент того же списка i, то есть позицию j + 1 и значение lists[i][j + 1]. 3. Значит, в heappush нужно передать (lists[i][j + 1], i, j + 1).",
					OptionExplains: []string{
						"Первым элементом поставлен номер списка i вместо значения: порядок сравнения нарушится, и лента 0 вытеснит меньшие значения из ленты 1.",
						"Позиция осталась старой (j вместо j + 1): условие j + 1 < len(lists[i]) будет выполняться бесконечно, снова и снова добавляя одно и то же число.",
						"",
						"Индексы j + 1 и i перепутаны местами: при следующей распаковке v, i, j = heapq.heappop(h) номер списка и позиция поменяются ролями и приведут к чтению неверной ленты или IndexError.",
					},
				},
				{
					ID:      "hq4-merge-size",
					Type:    "choice",
					Prompt:  "Нужно объединить 4 отсортированных файла по 25 000 чисел в каждом (всего 100 000 чисел) методом K-Way Merge через Min-Heap. Сколько tuple хранится в Min-Heap после завершения любого полного шага, пока ни один файл не закончился?",
					Options: []string{"4", "100 000", "1", "25 000"},
					Answer:  0,
					Explain: "1. По инварианту K-Way Merge в Min-Heap лежит ровно по одному текущему кандидату от каждого ещё не закончившегося файла. 2. Пока ни один из 4 файлов не прочитан до конца, каждый шаг удаляет 1 tuple (heappop) и сразу докладывает 1 новый tuple из того же файла (heappush). 3. Поэтому размер Heap остаётся равным 4 (O(k) дополнительной памяти, не считая результата), а не 100 000.",
					OptionExplains: []string{
						"",
						"100 000 было бы, если бы мы загрузили в Heap все числа из всех файлов сразу. В K-Way Merge в Heap лежит только по одному следующему числу от каждого источника.",
						"Один элемент не позволяет выбрать следующий минимум среди оставшихся 3 файлов: в Heap должны одновременно ждать кандидаты из всех 4 источников.",
						"25 000 это размер одного файла целиком, но считывать весь файл в Heap не нужно: достаточно держать в памяти по 1 записи на файл.",
					},
				},
				{
					ID:      "hq4-potion-drop",
					Type:    "choice",
					Prompt:  "В игре запас энергии начинается с 0, и герой по очереди встречает 5 событий с изменениями [5, −4, 1, −1, −2]. Если пройти все 5 подряд, в конце энергия станет равна −1 (меньше 0, проигрыш). Алгоритм Greedy + Min-Heap хочет оставить как можно больше событий с энергией ≥ 0. От какого одного уже взятого события он откажется?",
					Options: []string{"от −2, последнего события", "от −1", "от −4", "от 5, первого события"},
					Answer:  2,
					Explain: "1. Если вычеркнуть −4, останутся 4 события [5, 1, −1, −2] с энергией 5, 6, 5, 3 (везде ≥ 0, итоговый запас 3). 2. Если вычеркнуть −2 или −1, останутся те же 4 события, но итоговый запас энергии будет меньше (1 или 0), что ухудшит шансы на следующих отрицательных событиях. 3. Именно поэтому алгоритм хранит принятые числа в Min-Heap и при уходе в минус удаляет наименьшее (самое затратное) число из корня: здесь это −4.",
					OptionExplains: []string{
						"Отказ от последнего события −2 оставит 4 события [5, −4, 1, −1], но итоговая энергия будет лишь 1 вместо 3: меньший запас помешает пройти дальнейшие затраты.",
						"Отказ от −1 даст [5, −4, 1, −2] с нулевым запасом энергии 0 вместо 3, а любой будущий минус сразу приведёт к проигрышу.",
						"",
						"Отказ от положительного заряда 5 сделает энергию отрицательной (−6) и разрушит прохождение; Min-Heap возвращает самое маленькое (отрицательное) число.",
					},
				},
				{
					ID:      "hq4-cpu-idle",
					Type:    "short",
					Prompt:  "Однопоточный сервер обрабатывает 4 запроса (время_прихода, длительность): [[4, 2], [5, 3], [20, 2], [21, 2]], начиная с t = 0. В наивной реализации, если Heap доступных запросов пуст, код ждёт вхолостую по одному такту: t += 1. Сколько раз выполнится t += 1 до завершения всех 4 запросов?",
					Answer:  "15",
					Explain: "1. В начале при t = 0 ни один запрос ещё не пришёл: чтобы дождаться первого запроса в t = 4, команда t += 1 выполнится 4 раза (0 -> 1 -> 2 -> 3 -> 4). 2. Запрос [4, 2] работает с 4 до 6, за это время приходит [5, 3] и работает с 6 до 9. 3. В t = 9 Heap снова пуст, а следующий запрос придёт только в t = 20: цикл сделает ещё 20 − 9 = 11 тактов ожидания (от 9 до 20). 4. Запросы [20, 2] и [21, 2] отработают подряд до 24 без простоя. Всего: 4 + 11 = 15 раз (чтобы не зависать при больших паузах, время переносят сразу через t = max(t, next_arrival)).",
					CommonMistakes: map[string]string{
						"11": "11 это только простой между первым пакетом (конец в t = 9) и вторым (приход в t = 20). Потеряны 4 начальных такта ожидания от t = 0 до t = 4.",
						"20": "20 это момент прихода третьего запроса, но с t = 4 до t = 9 сервер был занят первыми двумя запросами (2 + 3 = 5 тактов) и не выполнял t += 1.",
						"16": "На шаге t = 4 (и t = 20) запрос уже считается пришедшим (приход ≤ t), поэтому лишний такт t += 1 не нужен.",
						"2":  "2 это количество прыжков времени (к 4 и к 20), если заменить потактовый цикл на прямое присваивание t = max(t, next_arrival).",
					},
					WrongHint: "Посчитайте два участка простоя отдельно: от t = 0 до первого запроса и от конца второго запроса до прихода третьего.",
				},
				{
					ID:      "hq4-score",
					Type:    "short",
					Prompt:  "Для команды из k = 2 серверов даны их скорости nums1 = [2, 3, 1, 5] и показатели надёжности nums2 = [3, 2, 9, 3]. Общий счёт команды равен (сумма выбранных скоростей) × (минимум выбранной надёжности). Чему равен наибольший возможный счёт?",
					Answer:  "21",
					Explain: "1. Отсортируем серверы по убыванию надёжности (nums2, nums1): (9, 1), (3, 5), (3, 2), (2, 3). 2. Набираем лучшие k = 2 скорости в Min-Heap: после первых двух пар в Heap лежат [1, 5], счёт = (1 + 5) · 3 = 18. 3. Третья пара (3, 2): добавляем 2 и выталкиваем минимум 1 -> в Heap [2, 5], счёт = (2 + 5) · 3 = 21. 4. Четвёртая пара (2, 3): добавляем 3 и выталкиваем 2 -> в Heap [3, 5], счёт = (3 + 5) · 2 = 16. Наибольший счёт равен 21.",
					CommonMistakes: map[string]string{
						"24": "24 получится, если взять две наибольшие скорости (5 + 3 = 8) и умножить на 3, но у сервера со скоростью 3 надёжность равна 2, поэтому минимум пары равен 2 (счёт 16), а не 3.",
						"18": "18 это пара (9, 1) и (3, 5): её можно улучшить, заменив сервер со скоростью 1 и надёжностью 9 на сервер со скоростью 2 и надёжностью 3.",
						"16": "16 получается при выборе двух самых быстрых серверов (3 + 5) · 2: отказ от скорости 3 ради 2 повышает минимальную надёжность с 2 до 3 и даёт 21.",
					},
					WrongHint: "Упорядочьте серверы по убыванию надёжности nums2 и с помощью Min-Heap размера k = 2 отслеживайте k наибольших скоростей среди уже просмотренных.",
				},
				{
					ID:      "hq4-cpu-fourth",
					Type:    "short",
					Prompt:  "Однопоточный процессор выполняет 5 задач с номерами 0..4, заданных парами (время_прихода, длительность): [[2, 5], [1, 4], [3, 1], [3, 2], [10, 1]]. Освободившись, процессор берёт самую короткую из уже пришедших задач (если доступных нет, ждёт ближайшую). Какой номер задачи выполнится четвёртым по счёту?",
					Answer:  "0",
					Explain: "1. При t = 0 задач нет, процессор ждёт до t = 1: доступна только задача 1 ([1, 4]), она работает с 1 до 5. 2. К моменту t = 5 пришли задачи 0 (длина 5), 2 (длина 1) и 3 (длина 2). Самая короткая задача 2, она работает с 5 до 6. 3. В t = 6 остаются задачи 3 (длина 2) и 0 (длина 5): третьей выполняется задача 3 (с 6 до 8). 4. В t = 8 задача 4 (приход в 10) ещё не поступила, поэтому четвёртой идёт задача 0 (с 8 до 13). Итоговый порядок: [1, 2, 3, 0, 4].",
					CommonMistakes: map[string]string{
						"4": "4 выполнится четвёртой, только если в t = 8 выбрать более короткую задачу 4 (длительность 1 < 5) без проверки времени прихода: в t = 8 задача 4 ещё не пришла (приход 10).",
						"3": "3 это четвёртая задача в порядке прихода [1, 0, 2, 3, 4], но процессор ставит более короткие доступные задачи 2 и 3 раньше долгой задачи 0.",
						"1": "Задача 1 приходит в момент 1 раньше остальных и выполняется первой, а не четвёртой.",
					},
					WrongHint: "Отслеживайте текущее время t и на каждом освобождении процессора выбирайте минимум длительности только среди задач с временем_прихода ≤ t.",
				},
			},
			Links: []sets.Link{
				{Title: "Priority Queue", URL: "https://neerc.ifmo.ru/wiki/index.php?title=%D0%9F%D1%80%D0%B8%D0%BE%D1%80%D0%B8%D1%82%D0%B5%D1%82%D0%BD%D1%8B%D0%B5_%D0%BE%D1%87%D0%B5%D1%80%D0%B5%D0%B4%D0%B8", Source: "Викиконспекты ИТМО"},
				{Title: "Priority Queue", URL: "https://ru.wikipedia.org/wiki/%D0%9E%D1%87%D0%B5%D1%80%D0%B5%D0%B4%D1%8C_%D1%81_%D0%BF%D1%80%D0%B8%D0%BE%D1%80%D0%B8%D1%82%D0%B5%D1%82%D0%BE%D0%BC_(%D0%BF%D1%80%D0%BE%D0%B3%D1%80%D0%B0%D0%BC%D0%BC%D0%B8%D1%80%D0%BE%D0%B2%D0%B0%D0%BD%D0%B8%D0%B5)", Source: "Википедия"},
				{Title: "Heap (Priority Queue)", URL: "https://usaco.guide/silver/priority-queues", Source: "USACO Guide (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "hq4-merge",
					Title: "K-Way Merge: L0 = [1,5,9], L1 = [2,3,10], L2 = [4,6,7]",
					Frames: []sets.FigureFrame{
						{Caption: "Созданы 3 начальные записи, выполнен 1 heapify. Запись tuple хранит (число, источник, позиция). Счётчики heappop/heappush накапливают вызовы после Heapify. Память: число живых tuple в Heap и отдельно число элементов ответа.", Rows: []sets.FigureRow{
							{Label: "L0", Cells: []any{1, 5, 9}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
							{Label: "L1", Cells: []any{2, 3, 10}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
							{Label: "L2", Cells: []any{4, 6, 7}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
							{Label: "Heap", Cells: []any{"(1, 0, 0)", "(2, 1, 0)", "(4, 2, 0)"}, Marked: []int{0, 1, 2}, Tree: true},
							{Label: "ответ", Cells: []any{"", "", "", "", "", "", "", "", ""}},
							{Label: "heappop", Cells: []any{0}},
							{Label: "heappush", Cells: []any{0}},
							{Label: "живых Heap", Cells: []any{3}},
							{Label: "чисел ответа", Cells: []any{0}},
						}},
						{Caption: "Удаляем (1,0,0), пишем 1, добавляем (5,0,1). Память показана после полного шага.", Rows: []sets.FigureRow{
							{Label: "L0", Cells: []any{1, 5, 9}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}},
							{Label: "L1", Cells: []any{2, 3, 10}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
							{Label: "L2", Cells: []any{4, 6, 7}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
							{Label: "Heap", Cells: []any{"(2, 1, 0)", "(4, 2, 0)", "(5, 0, 1)"}, Marked: []int{2}, Tree: true},
							{Label: "ответ", Cells: []any{1, "", "", "", "", "", "", "", ""}, Marked: []int{0}},
							{Label: "heappop", Cells: []any{1}},
							{Label: "heappush", Cells: []any{1}},
							{Label: "живых Heap", Cells: []any{3}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "Удаляем (2,1,0), пишем 2, добавляем (3,1,1).", Rows: []sets.FigureRow{
							{Label: "L0", Cells: []any{1, 5, 9}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}},
							{Label: "L1", Cells: []any{2, 3, 10}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}},
							{Label: "L2", Cells: []any{4, 6, 7}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
							{Label: "Heap", Cells: []any{"(3, 1, 1)", "(5, 0, 1)", "(4, 2, 0)"}, Marked: []int{0}, Tree: true},
							{Label: "ответ", Cells: []any{1, 2, "", "", "", "", "", "", ""}, Marked: []int{1}},
							{Label: "heappop", Cells: []any{2}},
							{Label: "heappush", Cells: []any{2}},
							{Label: "живых Heap", Cells: []any{3}},
							{Label: "чисел ответа", Cells: []any{2}},
						}},
						{Caption: "Удаляем (3,1,1), пишем 3, добавляем (10,1,2).", Rows: []sets.FigureRow{
							{Label: "L0", Cells: []any{1, 5, 9}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}},
							{Label: "L1", Cells: []any{2, 3, 10}, Marked: []int{2}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "L2", Cells: []any{4, 6, 7}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
							{Label: "Heap", Cells: []any{"(4, 2, 0)", "(5, 0, 1)", "(10, 1, 2)"}, Marked: []int{2}, Tree: true},
							{Label: "ответ", Cells: []any{1, 2, 3, "", "", "", "", "", ""}, Marked: []int{2}},
							{Label: "heappop", Cells: []any{3}},
							{Label: "heappush", Cells: []any{3}},
							{Label: "живых Heap", Cells: []any{3}},
							{Label: "чисел ответа", Cells: []any{3}},
						}},
						{Caption: "Удаляем (4,2,0), пишем 4, добавляем (6,2,1).", Rows: []sets.FigureRow{
							{Label: "L0", Cells: []any{1, 5, 9}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}},
							{Label: "L1", Cells: []any{2, 3, 10}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "L2", Cells: []any{4, 6, 7}, Marked: []int{1}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}},
							{Label: "Heap", Cells: []any{"(5, 0, 1)", "(10, 1, 2)", "(6, 2, 1)"}, Marked: []int{2}, Tree: true},
							{Label: "ответ", Cells: []any{1, 2, 3, 4, "", "", "", "", ""}, Marked: []int{3}},
							{Label: "heappop", Cells: []any{4}},
							{Label: "heappush", Cells: []any{4}},
							{Label: "живых Heap", Cells: []any{3}},
							{Label: "чисел ответа", Cells: []any{4}},
						}},
						{Caption: "Удаляем (5,0,1), пишем 5, добавляем (9,0,2).", Rows: []sets.FigureRow{
							{Label: "L0", Cells: []any{1, 5, 9}, Marked: []int{2}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "L1", Cells: []any{2, 3, 10}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "L2", Cells: []any{4, 6, 7}, Dimmed: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}},
							{Label: "Heap", Cells: []any{"(6, 2, 1)", "(10, 1, 2)", "(9, 0, 2)"}, Marked: []int{2}, Tree: true},
							{Label: "ответ", Cells: []any{1, 2, 3, 4, 5, "", "", "", ""}, Marked: []int{4}},
							{Label: "heappop", Cells: []any{5}},
							{Label: "heappush", Cells: []any{5}},
							{Label: "живых Heap", Cells: []any{3}},
							{Label: "чисел ответа", Cells: []any{5}},
						}},
						{Caption: "Удаляем (6,2,1), пишем 6, добавляем (7,2,2).", Rows: []sets.FigureRow{
							{Label: "L0", Cells: []any{1, 5, 9}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "L1", Cells: []any{2, 3, 10}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "L2", Cells: []any{4, 6, 7}, Marked: []int{2}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "Heap", Cells: []any{"(7, 2, 2)", "(10, 1, 2)", "(9, 0, 2)"}, Marked: []int{0}, Tree: true},
							{Label: "ответ", Cells: []any{1, 2, 3, 4, 5, 6, "", "", ""}, Marked: []int{5}},
							{Label: "heappop", Cells: []any{6}},
							{Label: "heappush", Cells: []any{6}},
							{Label: "живых Heap", Cells: []any{3}},
							{Label: "чисел ответа", Cells: []any{6}},
						}},
						{Caption: "Удаляем (7,2,2), пишем 7. Источник 2 закончился: нового heappush нет.", Rows: []sets.FigureRow{
							{Label: "L0", Cells: []any{1, 5, 9}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "L1", Cells: []any{2, 3, 10}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "L2", Cells: []any{4, 6, 7}, Dimmed: []int{0, 1, 2}},
							{Label: "Heap", Cells: []any{"(9, 0, 2)", "(10, 1, 2)"}, Tree: true},
							{Label: "ответ", Cells: []any{1, 2, 3, 4, 5, 6, 7, "", ""}, Marked: []int{6}},
							{Label: "heappop", Cells: []any{7}},
							{Label: "heappush", Cells: []any{6}},
							{Label: "живых Heap", Cells: []any{2}},
							{Label: "чисел ответа", Cells: []any{7}},
						}},
						{Caption: "Удаляем (9,0,2), пишем 9. Источник 0 закончился.", Rows: []sets.FigureRow{
							{Label: "L0", Cells: []any{1, 5, 9}, Dimmed: []int{0, 1, 2}},
							{Label: "L1", Cells: []any{2, 3, 10}, Dimmed: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "L2", Cells: []any{4, 6, 7}, Dimmed: []int{0, 1, 2}},
							{Label: "Heap", Cells: []any{"(10, 1, 2)"}, Tree: true},
							{Label: "ответ", Cells: []any{1, 2, 3, 4, 5, 6, 7, 9, ""}, Marked: []int{7}},
							{Label: "heappop", Cells: []any{8}},
							{Label: "heappush", Cells: []any{6}},
							{Label: "живых Heap", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{8}},
						}},
						{Caption: "Удаляем (10,1,2), пишем 10. Heap пуст. Всего 9 удалений, 6 добавлений после Heapify и 9 записей ответа; пик Heap - 3 tuple.", Rows: []sets.FigureRow{
							{Label: "L0", Cells: []any{1, 5, 9}, Dimmed: []int{0, 1, 2}},
							{Label: "L1", Cells: []any{2, 3, 10}, Dimmed: []int{0, 1, 2}},
							{Label: "L2", Cells: []any{4, 6, 7}, Dimmed: []int{0, 1, 2}},
							{Label: "Heap", Cells: []any{""}, Tree: true},
							{Label: "ответ", Cells: []any{1, 2, 3, 4, 5, 6, 7, 9, 10}, Marked: []int{8}},
							{Label: "heappop", Cells: []any{9}},
							{Label: "heappush", Cells: []any{6}},
							{Label: "живых Heap", Cells: []any{0}},
							{Label: "пик Heap", Cells: []any{3}},
							{Label: "чисел ответа", Cells: []any{9}},
						}},
					},
				},
				{
					ID:    "hq4-cpu",
					Title: "Single-Threaded CPU: выбор из доступных задач",
					Frames: []sets.FigureFrame{
						{Caption: "t = 1: пришла задача 0, она работает до 3. Рисунок Heap показывает состояние до выбора; накопленные вызовы и живые записи - после heappop. Ответ считаем в номерах задач. Порядок прихода отдельно хранит 5 номеров во всех кадрах.", Rows: []sets.FigureRow{
							{Label: "задачи", Cells: []any{0, 1, 2, 3, 4}, Marked: []int{0}},
							{Label: "приход", Cells: []any{1, 2, 3, 4, 20}},
							{Label: "Heap до выбора", Cells: []any{"(2, 0)"}, Marked: []int{0}, Tree: true},
							{Label: "порядок", Cells: []any{0, "", "", "", ""}, Marked: []int{0}},
							{Label: "heappush", Cells: []any{1}},
							{Label: "heappop", Cells: []any{1}},
							{Label: "живых после", Cells: []any{0}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "t = 3: доступны задачи 1 и 2. Задача 2 короче, работает до 5. Перед выбором достигнут пик Heap - 2 записи.", Rows: []sets.FigureRow{
							{Label: "задачи", Cells: []any{0, 1, 2, 3, 4}, Marked: []int{1, 2}, Dimmed: []int{0}},
							{Label: "приход", Cells: []any{1, 2, 3, 4, 20}},
							{Label: "Heap до выбора", Cells: []any{"(2, 2)", "(4, 1)"}, Marked: []int{0}, Tree: true},
							{Label: "порядок", Cells: []any{0, 2, "", "", ""}, Marked: []int{1}},
							{Label: "heappush", Cells: []any{3}},
							{Label: "heappop", Cells: []any{2}},
							{Label: "живых после", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{2}},
						}},
						{Caption: "t = 5: пришла задача 3. Она короче задачи 1, работает до 6.", Rows: []sets.FigureRow{
							{Label: "задачи", Cells: []any{0, 1, 2, 3, 4}, Marked: []int{1, 3}, Dimmed: []int{0, 2}},
							{Label: "приход", Cells: []any{1, 2, 3, 4, 20}},
							{Label: "Heap до выбора", Cells: []any{"(1, 3)", "(4, 1)"}, Marked: []int{0}, Tree: true},
							{Label: "порядок", Cells: []any{0, 2, 3, "", ""}, Marked: []int{2}},
							{Label: "heappush", Cells: []any{4}},
							{Label: "heappop", Cells: []any{3}},
							{Label: "живых после", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{3}},
						}},
						{Caption: "t = 6: осталась задача 1, она работает до 10.", Rows: []sets.FigureRow{
							{Label: "задачи", Cells: []any{0, 1, 2, 3, 4}, Marked: []int{1}, Dimmed: []int{0, 2, 3}},
							{Label: "приход", Cells: []any{1, 2, 3, 4, 20}},
							{Label: "Heap до выбора", Cells: []any{"(4, 1)"}, Marked: []int{0}, Tree: true},
							{Label: "порядок", Cells: []any{0, 2, 3, 1, ""}, Marked: []int{3}},
							{Label: "heappush", Cells: []any{4}},
							{Label: "heappop", Cells: []any{4}},
							{Label: "живых после", Cells: []any{0}},
							{Label: "чисел ответа", Cells: []any{4}},
						}},
						{Caption: "t = 10: Heap пуст, следующий приход в 20. Одно присваивание t = 20 пропускает 10 пустых тактов; вызовов Heap нет.", Rows: []sets.FigureRow{
							{Label: "задачи", Cells: []any{0, 1, 2, 3, 4}, Dimmed: []int{0, 2, 3, 1}},
							{Label: "приход", Cells: []any{1, 2, 3, 4, 20}},
							{Label: "Heap", Cells: []any{""}, Tree: true},
							{Label: "порядок", Cells: []any{0, 2, 3, 1, ""}},
							{Label: "heappush", Cells: []any{4}},
							{Label: "heappop", Cells: []any{4}},
							{Label: "живых после", Cells: []any{0}},
							{Label: "чисел ответа", Cells: []any{4}},
						}},
						{Caption: "t = 20: задача 4 работает до 23. Ответ [0,2,3,1,4]. Всего 5 добавлений и 5 удалений; время простоя не определяет число вызовов Heap.", Rows: []sets.FigureRow{
							{Label: "задачи", Cells: []any{0, 1, 2, 3, 4}, Marked: []int{4}, Dimmed: []int{0, 2, 3, 1}},
							{Label: "приход", Cells: []any{1, 2, 3, 4, 20}},
							{Label: "Heap до выбора", Cells: []any{"(3, 4)"}, Marked: []int{0}, Tree: true},
							{Label: "порядок", Cells: []any{0, 2, 3, 1, 4}, Marked: []int{4}},
							{Label: "heappush", Cells: []any{5}},
							{Label: "heappop", Cells: []any{5}},
							{Label: "живых после", Cells: []any{0}},
							{Label: "пик Heap", Cells: []any{2}},
							{Label: "чисел ответа", Cells: []any{5}},
						}},
					},
				},
				{
					ID:    "hq4-potions",
					Title: "Potions: [4,−3,−1,−2,2], Min-Heap хранит принятые зелья",
					Frames: []sets.FigureFrame{
						{Caption: "i = 0: принимаем 4, здоровье 4. Счётчики heappush/heappop накапливают вызовы. Память соответствует показанному состоянию: записи Heap, одно число здоровья и отдельно одно число ответа.", Rows: []sets.FigureRow{
							{Label: "зелья", Cells: []any{4, -3, -1, -2, 2}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 0}}},
							{Label: "принято", Cells: []any{4}, Marked: []int{0}, Tree: true},
							{Label: "heappush", Cells: []any{1}},
							{Label: "heappop", Cells: []any{0}},
							{Label: "живых Heap", Cells: []any{1}},
							{Label: "чисел здоровья", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "i = 1: принимаем −3, здоровье 1. Минимальное принятое число −3 находится в корне.", Rows: []sets.FigureRow{
							{Label: "зелья", Cells: []any{4, -3, -1, -2, 2}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}},
							{Label: "принято", Cells: []any{-3, 4}, Marked: []int{0}, Tree: true},
							{Label: "heappush", Cells: []any{2}},
							{Label: "heappop", Cells: []any{0}},
							{Label: "живых Heap", Cells: []any{2}},
							{Label: "чисел здоровья", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "i = 2: принимаем −1, здоровье 0, удаление не нужно.", Rows: []sets.FigureRow{
							{Label: "зелья", Cells: []any{4, -3, -1, -2, 2}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}},
							{Label: "принято", Cells: []any{-3, 4, -1}, Marked: []int{2}, Tree: true},
							{Label: "heappush", Cells: []any{3}},
							{Label: "heappop", Cells: []any{0}},
							{Label: "живых Heap", Cells: []any{3}},
							{Label: "чисел здоровья", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "i = 3: принимаем −2, здоровье −2. Это промежуточное состояние до исправления; достигнут пик 4 записи.", Rows: []sets.FigureRow{
							{Label: "зелья", Cells: []any{4, -3, -1, -2, 2}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}},
							{Label: "принято", Cells: []any{-3, -2, -1, 4}, Marked: []int{1}, Tree: true},
							{Label: "heappush", Cells: []any{4}},
							{Label: "heappop", Cells: []any{0}},
							{Label: "живых Heap", Cells: []any{4}},
							{Label: "чисел здоровья", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "heappop удаляет −3. Здоровье −2 + 3 = 1, принято 3 зелья. Удаление текущего −2 дало бы только 0 здоровья.", Rows: []sets.FigureRow{
							{Label: "зелья", Cells: []any{4, -3, -1, -2, 2}, Dimmed: []int{1}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}},
							{Label: "принято", Cells: []any{-2, 4, -1}, Tree: true},
							{Label: "heappush", Cells: []any{4}},
							{Label: "heappop", Cells: []any{1}},
							{Label: "живых Heap", Cells: []any{3}},
							{Label: "чисел здоровья", Cells: []any{1}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "i = 4: принимаем 2, здоровье 3. Ответ 4. Всего 5 добавлений, 1 удаление и 6 изменений здоровья.", Rows: []sets.FigureRow{
							{Label: "зелья", Cells: []any{4, -3, -1, -2, 2}, Marked: []int{4}, Dimmed: []int{1}, Pointers: &sets.Pointers{{Name: "i", Cell: 4}}},
							{Label: "принято", Cells: []any{-2, 2, -1, 4}, Marked: []int{1}, Tree: true},
							{Label: "heappush", Cells: []any{5}},
							{Label: "heappop", Cells: []any{1}},
							{Label: "живых Heap", Cells: []any{4}},
							{Label: "пик Heap", Cells: []any{4}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
					},
				},
				{
					ID:    "hq4-two-heaps",
					Title: "Два Min-Heap: costs = [5,1,8,9,7,2,6], candidates = 2, k = 3",
					Frames: []sets.FigureFrame{
						{Caption: "Создаём группы L из номеров 0,1 и R из 5,6; вызываем heapify два раза. В рисунке показаны цены; ключи также хранят исходные номера. Счётчики накапливают вызовы при найме и пополнении, а также сравнения двух вершин. Живые записи считаем для L и R вместе; ответ хранит одно число.", Rows: []sets.FigureRow{
							{Label: "costs", Cells: []any{5, 1, 8, 9, 7, 2, 6}, Marked: []int{0, 1, 5, 6}, Pointers: &sets.Pointers{{Name: "l", Cell: 2}, {Name: "r", Cell: 4}}},
							{Label: "L", Cells: []any{1, 5}, Marked: []int{0, 1}, Tree: true},
							{Label: "R", Cells: []any{2, 6}, Marked: []int{0, 1}, Tree: true},
							{Label: "heappop", Cells: []any{0}},
							{Label: "heappush", Cells: []any{0}},
							{Label: "сравнений", Cells: []any{0}},
							{Label: "живых L+R", Cells: []any{4}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "Сравниваем цены 1 и 2. Нанимаем номер 1 за 1 из L. Добавляем в L номер 2 за 8, l = 3. Память дана после пополнения.", Rows: []sets.FigureRow{
							{Label: "costs", Cells: []any{5, 1, 8, 9, 7, 2, 6}, Marked: []int{2}, Dimmed: []int{1}, Pointers: &sets.Pointers{{Name: "l", Cell: 3}, {Name: "r", Cell: 4}}},
							{Label: "L", Cells: []any{5, 8}, Marked: []int{1}, Tree: true},
							{Label: "R", Cells: []any{2, 6}, Tree: true},
							{Label: "heappop", Cells: []any{1}},
							{Label: "heappush", Cells: []any{1}},
							{Label: "сравнений", Cells: []any{1}},
							{Label: "живых L+R", Cells: []any{4}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "Сравниваем 5 и 2. Нанимаем номер 5 за 2 из R. Добавляем в R номер 4 за 7, r = 3. Общая цена 3.", Rows: []sets.FigureRow{
							{Label: "costs", Cells: []any{5, 1, 8, 9, 7, 2, 6}, Marked: []int{4}, Dimmed: []int{1, 5}, Pointers: &sets.Pointers{{Name: "l", Cell: 3}, {Name: "r", Cell: 3}}},
							{Label: "L", Cells: []any{5, 8}, Tree: true},
							{Label: "R", Cells: []any{6, 7}, Marked: []int{1}, Tree: true},
							{Label: "heappop", Cells: []any{2}},
							{Label: "heappush", Cells: []any{2}},
							{Label: "сравнений", Cells: []any{2}},
							{Label: "живых L+R", Cells: []any{4}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
						{Caption: "Сравниваем 5 и 6. Нанимаем номер 0 за 5 из L, добавляем номер 3 за 9. Теперь l = 4 > r = 3. Ответ 1 + 2 + 5 = 8, пик двух Heap вместе 4 записи.", Rows: []sets.FigureRow{
							{Label: "costs", Cells: []any{5, 1, 8, 9, 7, 2, 6}, Marked: []int{3}, Dimmed: []int{1, 5, 0}, Pointers: &sets.Pointers{{Name: "l", Cell: 4}, {Name: "r", Cell: 3}}},
							{Label: "L", Cells: []any{8, 9}, Marked: []int{1}, Tree: true},
							{Label: "R", Cells: []any{6, 7}, Tree: true},
							{Label: "heappop", Cells: []any{3}},
							{Label: "heappush", Cells: []any{3}},
							{Label: "сравнений", Cells: []any{3}},
							{Label: "живых L+R", Cells: []any{4}},
							{Label: "чисел ответа", Cells: []any{1}},
						}},
					},
				},
			},
		},
		{
			Title:         "Monotonic Deque: Prefix Sum, Dynamic Programming и круг",
			Summary:       "Monotonic Deque из главы 3 этой лекции работает с любыми прошлыми значениями: с Prefix Sum и со значениями Dynamic Programming. Окно задаёт, какие прошлые номера ещё можно взять, и может идти по кругу. Deque хранит только лучшие номера.",
			Prerequisites: []sets.Prerequisite{{Set: "complexity", Chapter: 1}, {Set: "complexity", Chapter: 2}, {Set: "permutations-and-combinations", Chapter: 4}, {Set: "prefix-sums", Chapter: 1}, {Set: "sliding-window", Chapter: 1}, {Set: "sliding-window", Chapter: 2}, {Set: "heaps-and-queues", Chapter: 1}, {Set: "heaps-and-queues", Chapter: 3}},
			Lesson:        lesson5,
			Tasks: []sets.Task{
				{
					URL:        "https://codeforces.com/problemset/problem/1744/C",
					Title:      "Traffic Light",
					Difficulty: "easy",
					Topics:     []string{"String", "Sliding Window"},
					Note:       "Codeforces, рейтинг 1000. Удвоенная строка и проход справа налево с номером ближайшей g. n - длина строки набора. Время: O(n) на набор, O(Σn) на весь вход. Память: O(n) дополнительно для удвоенной строки. Для rggry и r ожидания 1 и 3, ответ 3. Ходьба от каждого места c до g: O(n²).",
					Statement: `<p>Вы стоите на необычном перекрёстке со странным светофором. У светофора три цвета: красный (r), жёлтый (y) и зелёный (g). Известно, что светофор повторяет свои цвета каждые <code>n</code> секунд, и в <code>i</code>-ю секунду горит цвет <code>s<sub>i</sub></code>.</p><p>Так порядок цветов задаёт строка. Например, если <code>s = "rggry"</code>, светофор работает так: красный, зелёный, зелёный, красный, жёлтый, красный, зелёный, зелёный, красный, жёлтый, ... и так далее.</p><p>Строже: дана строка <code>s<sub>1</sub>, s<sub>2</sub>, ..., s<sub>n</sub></code> длины <code>n</code>. В первую секунду горит цвет <code>s<sub>1</sub></code>, во вторую - <code>s<sub>2</sub></code>, ..., в <code>n</code>-ю секунду горит цвет <code>s<sub>n</sub></code>, в <code>(n + 1)</code>-ю секунду снова горит цвет <code>s<sub>1</sub></code>, и так далее.</p><p>Вам нужно перейти дорогу, а это можно сделать, только когда горит зелёный.</p><p>Вы знаете, какой цвет горит сейчас, но не знаете, какая сейчас секунда. Найдите наименьшее время, через которое вы гарантированно перейдёте дорогу.</p><p>Считайте, что дорогу вы переходите мгновенно.</p><p>Например, при <code>s = "rggry"</code> и текущем цвете r есть два варианта: зелёный загорится через <code>1</code> секунду или через <code>3</code>. Поэтому ответ равен <code>3</code>: через столько секунд вы гарантированно перейдёте дорогу, если сейчас горит r.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>4</sup></code>): количество наборов входных данных.</p><p>Дальше идут описания наборов.</p><p>В первой строке набора записаны целое число <code>n</code> и символ <code>c</code> (<code>1 ≤ n ≤ 2 · 10<sup>5</sup></code>, <code>c</code> - один из цветов светофора r, y или g): длина строки <code>s</code> и текущий цвет светофора.</p><p>Во второй строке набора записана строка <code>s</code> длины <code>n</code> из букв r, y и g.</p><p>Гарантируется, что символ g есть в строке <code>s</code> и символ <code>c</code> есть в строке <code>s</code>.</p><p>Гарантируется, что сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите наименьшее число секунд, через которое вы гарантированно перейдёте дорогу.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>6
5 r
rggry
1 g
g
3 r
rrg
5 y
yrrgy
7 r
rgrgyrg
9 y
rrrgyyygy</pre><p><strong>Выходные данные:</strong></p><pre>3
0
2
4
1
4</pre><h3>Примечание</h3><p>Первый набор разобран в условии.</p><p>Во втором наборе горит зелёный, поэтому дорогу можно перейти сразу.</p><p>В третьем наборе, если красный горел во вторую секунду, зелёный придётся ждать одну секунду. Если красный горел в первую секунду, зелёный придётся ждать две секунды.</p><p>В четвёртом наборе дольше всего придётся ждать зелёный, если начать ждать в пятую секунду.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>4</sup></code></li><li><code>1 ≤ n ≤ 2 · 10<sup>5</sup></code></li><li><code>c</code> - одна из букв r, y и g</li><li><code>s</code> состоит из <code>n</code> букв r, y и g; в <code>s</code> есть g и <code>c</code></li><li>сумма <code>n</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 1 секунда на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "6\n5 r\nrggry\n1 g\ng\n3 r\nrrg\n5 y\nyrrgy\n7 r\nrgrgyrg\n9 y\nrrrgyyygy\n", Expected: text("3\n0\n2\n4\n1\n4\n")},
						{Input: "1\n2 r\nrg\n", Expected: text("1\n")},
						{Input: "1\n4 y\ngyyy\n", Expected: text("3\n")},
						{Input: "1\n3 r\nrgr\n", Expected: text("2\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/maximum-sum-circular-subarray/",
					Number:     number(918),
					Title:      "Maximum Sum Circular Subarray",
					Difficulty: "medium",
					Topics:     []string{"Array", "Prefix Sum", "Monotonic Queue", "Dynamic Programming"},
					Note:       "Prefix Sum удвоенного Array и Monotonic Deque для минимума p[i] в окне j − n..j − 1. n = len(nums). Время: O(n). Память: O(n) дополнительно: p из 2n + 1 чисел и Deque. Для [5, −3, 5] ответ 10. Перебор начала и длины: O(n²).",
					Statement: `<p>Дан <strong>круговой Array</strong> целых чисел <code>nums</code> длины <code>n</code>. Верните <em>наибольшую возможную сумму непустого <strong>Subarray</strong></em> <code>nums</code>.</p><p><strong>Круговой Array</strong> - это Array, у которого конец соединён с началом. Строже: следующий элемент после <code>nums[i]</code> - это <code>nums[(i + 1) % n]</code>, а предыдущий элемент перед <code>nums[i]</code> - это <code>nums[(i − 1 + n) % n]</code>.</p><p><strong>Subarray</strong> может взять каждый элемент Array <code>nums</code> не больше одного раза. Строже: для Subarray <code>nums[i], nums[i + 1], ..., nums[j]</code> нет таких <code>i ≤ k1</code>, <code>k2 ≤ j</code>, что <code>k1 % n == k2 % n</code>.</p><p>Метод класса <code>Solution</code>: <code>def maxSubarraySumCircular(self, nums: list[int]) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,-2,3,-2]
<strong>Выход:</strong> 3
<strong>Пояснение:</strong> Subarray [3] имеет наибольшую сумму 3.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [5,-3,5]
<strong>Выход:</strong> 10
<strong>Пояснение:</strong> Subarray [5,5] имеет наибольшую сумму 5 + 5 = 10.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [-3,-2,-3]
<strong>Выход:</strong> -2
<strong>Пояснение:</strong> Subarray [-2] имеет наибольшую сумму -2.</pre><h3>Ограничения</h3><ul><li><code>n == nums.length</code></li><li><code>1 ≤ n ≤ 3 · 10<sup>4</sup></code></li><li><code>−3 · 10<sup>4</sup> ≤ nums[i] ≤ 3 · 10<sup>4</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "maxSubarraySumCircular"}, Cases: []sets.TestCase{
						{Input: "[[1,-2,3,-2]]", Expected: text("3")},
						{Input: "[[5,-3,5]]", Expected: text("10")},
						{Input: "[[-3,-2,-3]]", Expected: text("-2")},
						{Input: "[[-30000]]", Expected: text("-30000")},
						{Input: "[[2,-10,3,-10,2]]", Expected: text("4")},
						{Input: "[[1,1,1]]", Expected: text("3")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/jump-game-vi/",
					Number:     number(1696),
					Title:      "Jump Game VI",
					Difficulty: "medium",
					Topics:     []string{"Array", "Dynamic Programming", "Monotonic Queue"},
					Note:       "dp[i] = nums[i] + max(dp[i − k..i − 1]); максимум окна даёт Monotonic Deque. n = len(nums). Время: O(n). Память: O(n) для dp и O(min(n, k + 1)) для Deque. Для [1, −1, −2, 4, −7, 3] и k = 2 dp = [1, 0, −1, 4, −3, 7], ответ 7. Перебор k прошлых dp: O(nk).",
					Statement: `<p>Дан Array целых чисел <code>nums</code> с <strong>индексами от 0</strong> и целое число <code>k</code>.</p><p>Сначала вы стоите на индексе <code>0</code>. За один ход можно прыгнуть вперёд не больше чем на <code>k</code> шагов и не выйти за границы Array. То есть с индекса <code>i</code> можно прыгнуть на любой индекс из отрезка <code>[i + 1, min(n − 1, i + k)]</code> <strong>включительно</strong>.</p><p>Вы хотите попасть на последний индекс Array (индекс <code>n − 1</code>). Ваш <strong>счёт</strong> - это <strong>сумма</strong> всех <code>nums[j]</code> для каждого индекса <code>j</code>, на котором вы побывали.</p><p>Верните <em><strong>наибольший счёт</strong>, который можно получить</em>.</p><p>Метод класса <code>Solution</code>: <code>def maxResult(self, nums: list[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1,-1,-2,4,-7,3], k = 2
<strong>Выход:</strong> 7
<strong>Пояснение:</strong> Выберите индексы 0, 1, 3, 5: прыжки дают Subsequence [1,-1,4,3]. Сумма равна 7.</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [10,-5,-2,4,0,3], k = 3
<strong>Выход:</strong> 17
<strong>Пояснение:</strong> Выберите индексы 0, 3, 5: прыжки дают Subsequence [10,4,3]. Сумма равна 17.</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [1,-5,-20,4,-1,3,-6,-3], k = 2
<strong>Выход:</strong> 0</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length, k ≤ 10<sup>5</sup></code></li><li><code>−10<sup>4</sup> ≤ nums[i] ≤ 10<sup>4</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "maxResult"}, Cases: []sets.TestCase{
						{Input: "[[1,-1,-2,4,-7,3],2]", Expected: text("7")},
						{Input: "[[10,-5,-2,4,0,3],3]", Expected: text("17")},
						{Input: "[[1,-5,-20,4,-1,3,-6,-3],2]", Expected: text("0")},
						{Input: "[[5],1]", Expected: text("5")},
						{Input: "[[1,-1,-1,-1,1],1]", Expected: text("-1")},
						{Input: "[[1,-5,-5,-5,2],100]", Expected: text("3")},
					}},
				},
				{
					URL:        "https://codeforces.com/problemset/problem/1941/E",
					Title:      "Rudolf and k Bridges",
					Difficulty: "medium",
					Topics:     []string{"Array", "Dynamic Programming", "Monotonic Queue", "Sliding Window"},
					Note:       "Codeforces, рейтинг 1600. Эта задача сложнее других задач главы. Для строки сетки dp[j] = a[j] + 1 + min(dp[j − d − 1..j − 1]) с Monotonic Deque, потом окно из k соседних строк сетки. Время: O(n · m) на набор, O(Σ n · m) на весь вход. Память: O(m) для одной строки сетки и O(n) для цен строк сетки. В первом примере цены строк сетки 8, 4 и 8, при k = 1 ответ 4. Перебор прошлых опор: O(m · d) на строку сетки.",
					Statement: `<p>Бернард любит ходить в гости к Рудольфу, но всегда опаздывает. Дело в том, что Бернарду нужно переправляться через реку на пароме. Рудольф решил помочь другу решить эту задачу.</p><p>Река - это клетчатое поле из <code>n</code> строк и <code>m</code> столбцов. На пересечении <code>i</code>-й строки и <code>j</code>-го столбца записано число <code>a<sub>i,j</sub></code>: глубина в этой клетке. Все клетки первого и последнего столбцов - берега реки, поэтому их глубина равна <code>0</code>.</p><p>Рудольф может выбрать строку <code>(i, 1), (i, 2), ..., (i, m)</code> и построить над ней мост. В каждой клетке строки он может поставить опору моста. Опора в клетке <code>(i, j)</code> стоит <code>a<sub>i,j</sub> + 1</code>. Опоры нужно поставить так, чтобы выполнялись условия:</p><ol><li>опора стоит в клетке <code>(i, 1)</code>;</li><li>опора стоит в клетке <code>(i, m)</code>;</li><li>расстояние между любыми двумя соседними опорами не больше <code>d</code>. Расстояние между опорами <code>(i, j<sub>1</sub>)</code> и <code>(i, j<sub>2</sub>)</code> равно <code>|j<sub>1</sub> − j<sub>2</sub>| − 1</code>.</li></ol><p>Строить только один мост скучно. Поэтому Рудольф решил построить <code>k</code> мостов на соседних строках реки: выбрать некоторое <code>i</code> (<code>1 ≤ i ≤ n − k + 1</code>) и независимо построить мост на каждой из строк <code>i, i + 1, ..., i + k − 1</code>. Помогите Рудольфу сделать общую стоимость установки опор наименьшей.</p><h3>Входные данные</h3><p>В первой строке записано одно целое число <code>t</code> (<code>1 ≤ t ≤ 10<sup>3</sup></code>): количество наборов входных данных. Дальше идут описания наборов.</p><p>В первой строке набора записаны четыре целых числа <code>n</code>, <code>m</code>, <code>k</code> и <code>d</code> (<code>1 ≤ k ≤ n ≤ 100</code>, <code>3 ≤ m ≤ 2 · 10<sup>5</sup></code>, <code>1 ≤ d ≤ m</code>): число строк и число столбцов поля, число мостов и наибольшее расстояние между опорами.</p><p>Дальше идут <code>n</code> строк. В <code>i</code>-й строке записаны <code>m</code> целых чисел <code>a<sub>i,j</sub></code> (<code>0 ≤ a<sub>i,j</sub> ≤ 10<sup>6</sup></code>, <code>a<sub>i,1</sub> = a<sub>i,m</sub> = 0</code>): глубины клеток реки.</p><p>Гарантируется, что сумма <code>n · m</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code>.</p><h3>Выходные данные</h3><p>Для каждого набора выведите одно число: наименьшую общую стоимость установки опор.</p><h3>Пример 1</h3><p><strong>Входные данные:</strong></p><pre>5
3 11 1 4
0 1 2 3 4 5 4 3 2 1 0
0 1 2 3 2 1 2 3 3 2 0
0 1 2 3 5 5 5 5 5 2 0
4 4 2 1
0 3 3 0
0 2 1 0
0 1 2 0
0 3 3 0
4 5 2 5
0 1 1 1 0
0 2 2 2 0
0 2 1 1 0
0 3 2 1 0
1 8 1 1
0 10 4 8 4 4 2 0
4 5 3 2
0 8 4 4 0
0 3 4 8 0
0 8 1 10 0
0 10 1 5 0</pre><p><strong>Выходные данные:</strong></p><pre>4
8
4
15
14</pre><h3>Примечание</h3><p>В первом наборе выгоднее всего построить мост на второй строке.</p><p>Во втором наборе выгоднее всего построить мосты на второй и третьей строках. Опоры встанут в клетки <code>(2, 3)</code>, <code>(3, 2)</code> и на берегах реки.</p><p>В третьем наборе опоры можно поставить только на берегах реки.</p><h3>Ограничения</h3><ul><li><code>1 ≤ t ≤ 10<sup>3</sup></code></li><li><code>1 ≤ k ≤ n ≤ 100</code></li><li><code>3 ≤ m ≤ 2 · 10<sup>5</sup></code></li><li><code>1 ≤ d ≤ m</code></li><li><code>0 ≤ a<sub>i,j</sub> ≤ 10<sup>6</sup></code>, <code>a<sub>i,1</sub> = a<sub>i,m</sub> = 0</code></li><li>сумма <code>n · m</code> по всем наборам не больше <code>2 · 10<sup>5</sup></code></li><li>Ограничение по времени: 2 секунды на тест.</li><li>Ограничение по памяти: 256 мегабайт на тест.</li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio"}, Cases: []sets.TestCase{
						{Input: "5\n3 11 1 4\n0 1 2 3 4 5 4 3 2 1 0\n0 1 2 3 2 1 2 3 3 2 0\n0 1 2 3 5 5 5 5 5 2 0\n4 4 2 1\n0 3 3 0\n0 2 1 0\n0 1 2 0\n0 3 3 0\n4 5 2 5\n0 1 1 1 0\n0 2 2 2 0\n0 2 1 1 0\n0 3 2 1 0\n1 8 1 1\n0 10 4 8 4 4 2 0\n4 5 3 2\n0 8 4 4 0\n0 3 4 8 0\n0 8 1 10 0\n0 10 1 5 0\n", Expected: text("4\n8\n4\n15\n14\n")},
						{Input: "1\n1 3 1 1\n0 5 0\n", Expected: text("2\n")},
						{Input: "1\n1 4 1 1\n0 5 7 0\n", Expected: text("8\n")},
						{Input: "1\n3 5 2 1\n0 4 1 4 0\n0 1 9 1 0\n0 5 5 5 0\n", Expected: text("10\n")},
					}},
				},
				{
					URL:        "https://leetcode.com/problems/shortest-subarray-with-sum-at-least-k/",
					Number:     number(862),
					Title:      "Shortest Subarray with Sum at Least K",
					Difficulty: "hard",
					Topics:     []string{"Array", "Prefix Sum", "Monotonic Queue", "Sliding Window"},
					Note:       "Prefix Sum и Monotonic Deque с возрастающими p: спереди забираем начала с p[j] − p[i] ≥ k, сзади удаляем p ≥ p[j]. n = len(nums). Время: O(n). Память: O(n) дополнительно. Для [2, −1, 2] и k = 3 ответ 3. Шаблон главы 2 лекции «Sliding Window» ошибается из-за отрицательных чисел; перебор: O(n²).",
					Statement: `<p>Дан Array целых чисел <code>nums</code> и целое число <code>k</code>. Верните <em>длину самого короткого непустого <strong>Subarray</strong></em> <code>nums</code><em> с суммой не меньше </em><code>k</code>. Если такого <strong>Subarray</strong> нет, верните <code>-1</code>.</p><p><strong>Subarray</strong> - это <strong>непрерывная</strong> часть Array.</p><p>Метод класса <code>Solution</code>: <code>def shortestSubarray(self, nums: list[int], k: int) -&gt; int</code>.</p><h3>Пример 1</h3><pre><strong>Вход:</strong> nums = [1], k = 1
<strong>Выход:</strong> 1</pre><h3>Пример 2</h3><pre><strong>Вход:</strong> nums = [1,2], k = 4
<strong>Выход:</strong> -1</pre><h3>Пример 3</h3><pre><strong>Вход:</strong> nums = [2,-1,2], k = 3
<strong>Выход:</strong> 3</pre><h3>Ограничения</h3><ul><li><code>1 ≤ nums.length ≤ 10<sup>5</sup></code></li><li><code>−10<sup>5</sup> ≤ nums[i] ≤ 10<sup>5</sup></code></li><li><code>1 ≤ k ≤ 10<sup>9</sup></code></li></ul>`,
					Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "shortestSubarray"}, Cases: []sets.TestCase{
						{Input: "[[1],1]", Expected: text("1")},
						{Input: "[[1,2],4]", Expected: text("-1")},
						{Input: "[[2,-1,2],3]", Expected: text("3")},
						{Input: "[[-1,-1],1]", Expected: text("-1")},
						{Input: "[[84,-37,32,40,95],167]", Expected: text("3")},
						{Input: "[[17,85,93,-45,-21],150]", Expected: text("2")},
					}},
				},
			},
			Cards: []sets.Card{
				{
					ID:      "sw4-window",
					Type:    "choice",
					Prompt:  "Чтобы найти максимальную прибыль в кольцевом расписании из n часов, мы удвоили Array до длины 2n и построили Prefix Sum p. Сумма отрезка на местах i..j − 1 равна p[j] − p[i]. Какие начала i можно брать для правого конца j, чтобы отрезок был непустым и ни один час круга не вошёл дважды?",
					Options: []string{"0 ≤ i ≤ j − 1", "j − n ≤ i ≤ j − 1", "j − n + 1 ≤ i ≤ j", "j − n − 1 ≤ i ≤ j − 1"},
					Answer:  1,
					Explain: "1. Отрезок nums[i..j − 1] содержит ровно (j − 1) − i + 1 = j − i элементов. 2. Чтобы отрезок был непустым (длина j − i ≥ 1), нужно i ≤ j − 1. 3. Чтобы в кольцевом списке каждый элемент входил не больше одного раза (длина j − i ≤ n), нужно i ≥ j − n. Объединяя оба условия, получаем j − n ≤ i ≤ j − 1.",
					OptionExplains: []string{
						"Условие 0 ≤ i разрешает отрезки длиной до 2n: например, на кольце [1, 1, 1] при j = 6 и i = 0 программа возьмёт каждый элемент дважды и получит 6 вместо 3.",
						"",
						"Здесь допущено i = j, что даёт пустой Subarray длины 0 с суммой 0 (а на отрицательных числах ответ обязан быть непустым), и потеряна полная длина n при i = j − n.",
						"При i = j − n − 1 длина отрезка равна j − (j − n − 1) = n + 1 > n, поэтому первый элемент круга будет учтён два раза.",
					},
				},
				{
					ID:       "sw4-prefix",
					Type:     "code",
					Prompt:   "Для быстрого расчёта сумм на отрезках потока данных построен Prefix Sum p, где p[0] = 0 и p[k + 1] = p[k] + nums[k]. Что нужно вернуть вместо ___, чтобы получить сумму элементов nums[l..r] (оба конца l и r входят в отрезок)?",
					Language: "python",
					Code: `def range_sum(p, l, r):
    return ___`,
					Options: []string{"p[r] - p[l]", "p[r + 1] - p[l]", "p[r] - p[l - 1]", "p[r + 1] - p[l + 1]"},
					Answer:  1,
					Explain: "1. Проверим на примере nums = [3, −1, 2]: p = [0, 3, 2, 4], а сумма nums[1..2] равна −1 + 2 = 1. 2. Элемент p[r + 1] хранит сумму всех элементов от 0 до r включительно (p[3] = 3 − 1 + 2 = 4), а p[l] хранит сумму всех элементов строго до l (p[1] = 3). 3. Вычитая префикс до l, получаем ровно сумму от l до r: p[r + 1] − p[l] = 4 − 3 = 1.",
					OptionExplains: []string{
						"p[r] хранит сумму элементов от 0 до r − 1 (не включая nums[r]), поэтому p[r] − p[l] потеряет последний элемент отрезка nums[r].",
						"",
						"При l = 0 выражение p[l - 1] обратится к p[-1] (концу списка!) и вычтет сумму всего списка, а при l > 0 захватит лишний элемент nums[l - 1].",
						"p[l + 1] уже включает элемент nums[l], поэтому вычитание p[l + 1] выбросит начало отрезка и посчитает сумму только от l + 1 до r.",
					},
				},
				{
					ID:      "sw4-front",
					Type:    "choice",
					Prompt:  "При поиске самого короткого Subarray с суммой ≥ k (через Prefix Sum p и возрастающий Monotonic Deque dq) цикл спереди удаляет индекс i = dq[0], как только p[j] − p[i] ≥ k. Почему индекс i больше никогда не понадобится для следующих концов j' > j?",
					Options: []string{"значение p[i] больше всех остальных в Deque", "после этого сумма следующих окон обязательно станет отрицательной", "для любого j' > j отрезок от i будет строго длиннее (j' − i > j − i), а лучший для i уже найден", "без удаления i спереди новые значения p в Deque перестанут возрастать"},
					Answer:  2,
					Explain: "1. На шаге j мы уже нашли отрезок [i..j − 1] длиной j − i с суммой p[j] − p[i] ≥ k. 2. Любой более поздний правый конец j' > j даст с тем же началом i длину j' − i > j − i, поэтому улучшить ответ с помощью i уже невозможно. 3. Следовательно, индекс i можно смело убрать через popleft() навсегда.",
					OptionExplains: []string{
						"Так как сзади удаляются элементы с p ≥ p[j], значения p в Deque возрастают, поэтому в начале dq[0] стоит наименьший, а не наибольший p[i].",
						"Сумма p[j'] − p[i] вполне может остаться положительной и даже ≥ k, но нас интересует кратчайшая длина j' − i, которая от увеличения j' только растёт.",
						"",
						"Возрастание значений p в Deque поддерживает очистка сзади (while dq and p[dq[-1]] >= p[j]:), а не удаление подходящих начал спереди.",
					},
				},
				{
					ID:      "sw4-dp",
					Type:    "short",
					Prompt:  "В платформере игрок стартует с позиции 0, за один ход может прыгнуть вперёд на 1 или 2 клетки (k = 2) и должен закончить на последней клетке. На клетках записаны очки nums = [2, −3, −1, 5], счёт равен сумме посещённых клеток. Какой наибольший счёт можно набрать?",
					Answer:  "6",
					Explain: "1. Пусть dp[i] хранит лучший счёт на клетке i: dp[i] = nums[i] + max из последних 2 значений dp. 2. База: dp[0] = 2. Клетка 1: dp[1] = −3 + dp[0] = −1. 3. Клетка 2 (прыжок с 0 или 1): dp[2] = −1 + max(2, −1) = 1. 4. Клетка 3 (прыжок с 1 или 2): dp[3] = 5 + max(−1, 1) = 6 (путь 0 -> 2 -> 3: 2 − 1 + 5 = 6).",
					CommonMistakes: map[string]string{
						"7": "7 (2 + 5) получилось бы при прямом прыжке 0 -> 3 через 3 клетки, но максимальная длина прыжка равна k = 2.",
						"3": "3 (2 − 3 − 1 + 5) получается, если наступить на все клетки подряд, хотя пропуск клетки 1 с −3 разрешён.",
						"4": "4 (2 − 3 + 5) это путь 0 -> 1 -> 3, который хуже пути 0 -> 2 -> 3 со значением −1 вместо −3.",
						"5": "5 это очки только последней клетки без учёта стартового бонуса nums[0] = 2, хотя игра начинается с посещения клетки 0.",
					},
					WrongHint: "Посчитайте последовательно dp[0], dp[1], dp[2] и dp[3], выбирая на каждом шаге максимум из 1..2 предыдущих значений dp.",
				},
				{
					ID:      "sw4-kadane",
					Type:    "choice",
					Prompt:  "В коде поиска наибольшей непустой суммы на круговом списке через Prefix Sum и Monotonic Deque программист написал best = 0 вместо best = nums[0]. Какой ошибочный ответ вернёт этот код для набора убытков nums = [−5, −1, −2]?",
					Options: []string{"0", "−1", "−8", "−5"},
					Answer:  0,
					Explain: "1. Любой непустой Subarray в [−5, −1, −2] имеет отрицательную сумму (наибольшая равна −1 для [−1]). 2. В цикле формула best = max(best, p[j] − p[dq[0]]) сравнивает каждую вычисленную сумму (не больше −1) с начальным значением best = 0. 3. Поскольку max(0, −1) = 0, начальный ноль никогда не обновится и вернёт сумму пустого Subarray 0, хотя пустой отрезок запрещён.",
					OptionExplains: []string{
						"",
						"−1 это правильный ответ для непустого Subarray [−1], но он получится только при инициализации best = nums[0] (или −∞), а не best = 0.",
						"−8 это сумма всех трёх чисел списка сразу; такой вариант не является максимумом и тем более не перебьёт стартовый 0.",
						"−5 это nums[0]: код даже не хранит −5 в best, если переменная изначально равна 0.",
					},
				},
				{
					ID:      "sw4-bridge",
					Type:    "short",
					Prompt:  "Нужно построить мост через строку сетки глубин a = [0, 3, 1, 2, 0] (берега 0 и 4 имеют глубину 0). Опоры обязательно стоят на обоих берегах (индексы 0 и 4), цена опоры в столбце j равна a[j] + 1, а между любыми двумя соседними опорами должно быть не больше d = 1 пустого столбца (|j1 − j2| − 1 ≤ 1). Какова наименьшая возможная цена моста?",
					Answer:  "4",
					Explain: "1. Цены опор в каждом столбце (a[j] + 1): [1, 4, 2, 3, 1]. Условие |j1 − j2| − 1 ≤ 1 означает, что предыдущая опора отстоит не дальше чем на 2 шага (j − 2 или j − 1). 2. dp[0] = 1, dp[1] = 4 + 1 = 5. 3. dp[2] = 2 + min(dp[0], dp[1]) = 2 + 1 = 3. 4. dp[3] = 3 + min(dp[1], dp[2]) = 3 + 3 = 6; dp[4] = 1 + min(dp[2], dp[3]) = 1 + 3 = 4 (опоры на местах 0, 2, 4).",
					CommonMistakes: map[string]string{
						"11": "11 получится, если поставить опоры в каждом столбце (1 + 4 + 2 + 3 + 1), взяв окно длины d = 1 (j − 1..j − 1) вместо j − d − 1..j − 1.",
						"6":  "6 это либо dp[3] = 6 без обязательной опоры на правом берегу 4 (опоры 0, 2, 3), либо сумма глубин 3 + 1 + 2 без прибавления +1 к цене каждой опоры.",
						"2":  "2 получится, если забыть поставить обязательные опоры на берегах 0 и 4 (или взять только одну опору в глубине 1).",
					},
					WrongHint: "Запишите цены опор a[j] + 1 и для каждого j от 1 до 4 берите минимум dp в окне max(0, j − 2)..j − 1.",
				},
				{
					ID:       "sw4-sign",
					Type:     "code",
					Prompt:   "Функция ищет длину кратчайшего Subarray с суммой ≥ k (вход может содержать отрицательные числа). В Monotonic Deque dq индексы должны идти со строго возрастающими значениями Prefix Sum p. Какой оператор сравнения нужно поставить вместо ___?",
					Language: "python",
					Code: `for j in range(len(p)):
    while dq and p[j] - p[dq[0]] >= k:
        best = min(best, j - dq.popleft())
    while dq and p[dq[-1]] ___ p[j]:
        dq.pop()
    dq.append(j)`,
					Options: []string{">=", "<=", "<", "=="},
					Answer:  0,
					Explain: "1. Если более ранний индекс i в конце Deque имеет p[i] ≥ p[j], то для любого будущего конца j' > j старт из j даст и не меньшую сумму (p[j'] − p[j] ≥ p[j'] − p[i]), и меньшую длину (j' − j < j' − i). 2. Поэтому все старые индексы с p[dq[-1]] >= p[j] хуже нового начала j и удаляются сзади. 3. После этого в dq остаются строго возрастающие значения p, и наименьший p[dq[0]] всегда стоит спереди.",
					OptionExplains: []string{
						"",
						"Знак <= удаляет сзади более маленькие значения Prefix Sum: например, на [2, −1, 2], k = 3 код выбросит индекс 0 (p[0] = 0) на шаге j = 1 и вернёт −1 вместо 3.",
						"Знак < тоже оставляет большие p и удаляет меньшие p[0] = 0, из-за чего теряются самые выгодные начала Subarray.",
						"Знак == удалит только равные p и оставит в Deque старые индексы со слишком большим p[i] > p[j], нарушив возрастание: на [1, −2, 3], k = 3 на шаге j = 3 (p[3] = 2) цикл спереди остановится на p[0] = 0 (2 − 0 < 3) и не дойдёт до p[2] = −1 (2 − (−1) = 3).",
					},
				},
				{
					ID:      "sw4-circle",
					Type:    "short",
					Prompt:  `Умный светофор на перекрёстке бесконечно повторяет цикл цветов длиной 3 секунды по строке s = "grr" (секунда 0: зелёный g, секунды 1 и 2: красный r). Известно, что сейчас горит красный r, но неизвестно, на какой именно позиции цикла мы подошли. Через сколько секунд можно гарантированно перейти дорогу (переход на зелёный g мгновенный)?`,
					Answer:  "2",
					Explain: `1. Удвоим строку круга: d = "grrgrr" (индексы 0..5). 2. Если мы стоим на позиции 1 (r), ближайший зелёный g на позиции 3 загорится через 3 − 1 = 2 секунды. 3. Если мы стоим на позиции 2 (r), ближайший g на позиции 3 загорится через 3 − 2 = 1 секунду. 4. Гарантированное время это максимум из всех возможных ожиданий: max(2, 1) = 2.`,
					CommonMistakes: map[string]string{
						"1": "1 секунда это минимальное время ожидания (если повезло подойти к позиции 2), но для гарантии нужно учитывать худший случай (позицию 1, где ждать 2 секунды).",
						"0": `0 секунд бывает только при цвете g или при ошибке, когда строку "grr" не удвоили (после позиций 1 и 2 в одинарной строке нет символа g).`,
						"3": "3 это полная длина цикла строки s, а не расстояние до ближайшего зелёного: даже в самом неудачном случае с позиции 1 до g ровно 2 шага.",
					},
					WrongHint: `Удвойте строку до "grrgrr", посчитайте ожидание до ближайшего g от каждой буквы r в первой половине и выберите максимум.`,
				},
			},
			Links: []sets.Link{
				{Title: "Prefix Sum, минимум в окне и Deque", URL: "https://informatics.msk.ru/pluginfile.php/376779/mod_resource/content/0/Linear_algorithms.pdf", Source: "informatics.msk.ru"},
				{Title: "Dynamic Programming на примерах", URL: "https://brestprog.by/topics/dp/", Source: "brestprog"},
				{Title: "Subarray с наибольшей суммой через Prefix Sum", URL: "https://cp-algorithms.com/others/maximum_average_segment.html", Source: "cp-algorithms (англ.)"},
				{Title: "Maximum Subarray Problem", URL: "https://en.wikipedia.org/wiki/Maximum_subarray_problem", Source: "Википедия (англ.)"},
			},
			Figures: []sets.Figure{
				{
					ID:    "sw4-circle",
					Title: "Круг через удвоение: nums = [5, −3, 5]",
					Frames: []sets.FigureFrame{
						{Caption: "j = 1: начало i = 0, сумма p[1] − p[0] = 5.", Rows: []sets.FigureRow{
							{Label: "удвоенный", Cells: []any{5, -3, 5, 5, -3, 5}, Marked: []int{0}},
							{Label: "p", Cells: []any{0, 5, 2, 7, 12, 9, 14}, Marked: []int{0, 1}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}, Window: &[2]int{0, 0}},
							{Label: "Deque номера", Cells: []any{0, 1}},
							{Label: "лучшая", Cells: []any{5}},
						}},
						{Caption: "j = 2: сумма 2 − 0 = 2. p[1] = 5 ≥ p[2] = 2, номер 1 уходит сзади.", Rows: []sets.FigureRow{
							{Label: "удвоенный", Cells: []any{5, -3, 5, 5, -3, 5}, Marked: []int{0, 1}},
							{Label: "p", Cells: []any{0, 5, 2, 7, 12, 9, 14}, Marked: []int{0, 2}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}, Window: &[2]int{0, 1}},
							{Label: "Deque номера", Cells: []any{0, 2}},
							{Label: "лучшая", Cells: []any{5}},
						}},
						{Caption: "j = 3: окно начал 0..2, минимум p[0] = 0, сумма 7.", Rows: []sets.FigureRow{
							{Label: "удвоенный", Cells: []any{5, -3, 5, 5, -3, 5}, Marked: []int{0, 1, 2}},
							{Label: "p", Cells: []any{0, 5, 2, 7, 12, 9, 14}, Marked: []int{0, 3}, Pointers: &sets.Pointers{{Name: "j", Cell: 3}}, Window: &[2]int{0, 2}},
							{Label: "Deque номера", Cells: []any{0, 2, 3}},
							{Label: "лучшая", Cells: []any{7}},
						}},
						{Caption: "j = 4: номер 0 вне окна 1..3 и уходит спереди. Минимум p[2] = 2, сумма 12 − 2 = 10: это 5 + 5 через конец круга.", Rows: []sets.FigureRow{
							{Label: "удвоенный", Cells: []any{5, -3, 5, 5, -3, 5}, Marked: []int{2, 3}},
							{Label: "p", Cells: []any{0, 5, 2, 7, 12, 9, 14}, Marked: []int{2, 4}, Pointers: &sets.Pointers{{Name: "j", Cell: 4}}, Window: &[2]int{1, 3}},
							{Label: "Deque номера", Cells: []any{2, 3, 4}},
							{Label: "лучшая", Cells: []any{10}},
						}},
						{Caption: "j = 5: сумма 9 − 2 = 7. p[4] = 12 ≥ 9, номер 4 уходит сзади.", Rows: []sets.FigureRow{
							{Label: "удвоенный", Cells: []any{5, -3, 5, 5, -3, 5}, Marked: []int{2, 3, 4}},
							{Label: "p", Cells: []any{0, 5, 2, 7, 12, 9, 14}, Marked: []int{2, 5}, Pointers: &sets.Pointers{{Name: "j", Cell: 5}}, Window: &[2]int{2, 4}},
							{Label: "Deque номера", Cells: []any{2, 3, 5}},
							{Label: "лучшая", Cells: []any{10}},
						}},
						{Caption: "j = 6: номер 2 вне окна 3..5. Минимум p[3] = 7, сумма 7. Ответ 10.", Rows: []sets.FigureRow{
							{Label: "удвоенный", Cells: []any{5, -3, 5, 5, -3, 5}, Marked: []int{3, 4, 5}},
							{Label: "p", Cells: []any{0, 5, 2, 7, 12, 9, 14}, Marked: []int{3, 6}, Pointers: &sets.Pointers{{Name: "j", Cell: 6}}, Window: &[2]int{3, 5}},
							{Label: "Deque номера", Cells: []any{3, 5, 6}},
							{Label: "лучшая", Cells: []any{10}},
						}},
					},
				},
				{
					ID:    "sw4-shortest",
					Title: "Самый короткий Subarray: nums = [2, −1, 2], k = 3",
					Frames: []sets.FigureFrame{
						{Caption: "j = 0: p[0] = 0, Deque [0].", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{2, -1, 2}},
							{Label: "p", Cells: []any{0, 2, 1, 3}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "j", Cell: 0}}},
							{Label: "Deque номера", Cells: []any{0}},
							{Label: "Deque p", Cells: []any{0}},
							{Label: "лучшая длина", Cells: []any{"нет"}},
						}},
						{Caption: "j = 1: p[1] − p[0] = 2 < 3. p растёт, номер 1 встаёт сзади.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{2, -1, 2}},
							{Label: "p", Cells: []any{0, 2, 1, 3}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "j", Cell: 1}}},
							{Label: "Deque номера", Cells: []any{0, 1}},
							{Label: "Deque p", Cells: []any{0, 2}},
							{Label: "лучшая длина", Cells: []any{"нет"}},
						}},
						{Caption: "j = 2: p[1] = 2 ≥ p[2] = 1. Номер 1 уходит сзади: начало 2 не хуже и ближе.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{2, -1, 2}},
							{Label: "p", Cells: []any{0, 2, 1, 3}, Marked: []int{2}, Pointers: &sets.Pointers{{Name: "j", Cell: 2}}},
							{Label: "Deque номера", Cells: []any{0, 2}},
							{Label: "Deque p", Cells: []any{0, 1}},
							{Label: "лучшая длина", Cells: []any{"нет"}},
						}},
						{Caption: "j = 3: p[3] − p[0] = 3 ≥ 3, длина 3, номер 0 уходит спереди. p[3] − p[2] = 2 < 3. Ответ 3.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{2, -1, 2}, Marked: []int{0, 1, 2}},
							{Label: "p", Cells: []any{0, 2, 1, 3}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "j", Cell: 3}}},
							{Label: "Deque номера", Cells: []any{2, 3}},
							{Label: "Deque p", Cells: []any{1, 3}},
							{Label: "лучшая длина", Cells: []any{3}},
						}},
					},
				},
				{
					ID:    "sw4-dp",
					Title: "Dynamic Programming с Deque: nums = [1, −1, −2, 4, −7, 3], k = 2",
					Frames: []sets.FigureFrame{
						{Caption: "i = 1: лучший прошлый dp[0] = 1, dp[1] = −1 + 1 = 0.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, -1, -2, 4, -7, 3}, Marked: []int{1}},
							{Label: "dp", Cells: []any{1, 0, "", "", "", ""}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 1}}, Window: &[2]int{0, 0}},
							{Label: "Deque номера", Cells: []any{0, 1}},
						}},
						{Caption: "i = 2: окно dp[0..1], максимум 1, dp[2] = −2 + 1 = −1.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, -1, -2, 4, -7, 3}, Marked: []int{2}},
							{Label: "dp", Cells: []any{1, 0, -1, "", "", ""}, Marked: []int{0}, Pointers: &sets.Pointers{{Name: "i", Cell: 2}}, Window: &[2]int{0, 1}},
							{Label: "Deque номера", Cells: []any{0, 1, 2}},
						}},
						{Caption: "i = 3: номер 0 вне окна 1..2 и уходит спереди. dp[3] = 4 + 0 = 4. Номера 2 и 1 уходят сзади: 4 больше.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, -1, -2, 4, -7, 3}, Marked: []int{3}},
							{Label: "dp", Cells: []any{1, 0, -1, 4, "", ""}, Marked: []int{1}, Pointers: &sets.Pointers{{Name: "i", Cell: 3}}, Window: &[2]int{1, 2}},
							{Label: "Deque номера", Cells: []any{3}},
						}},
						{Caption: "i = 4: dp[4] = −7 + 4 = −3. Deque [3, 4].", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, -1, -2, 4, -7, 3}, Marked: []int{4}},
							{Label: "dp", Cells: []any{1, 0, -1, 4, -3, ""}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "i", Cell: 4}}, Window: &[2]int{2, 3}},
							{Label: "Deque номера", Cells: []any{3, 4}},
						}},
						{Caption: "i = 5: dp[5] = 3 + 4 = 7. Ответ 7: путь по местам 0, 1, 3, 5.", Rows: []sets.FigureRow{
							{Label: "nums", Cells: []any{1, -1, -2, 4, -7, 3}, Marked: []int{5}},
							{Label: "dp", Cells: []any{1, 0, -1, 4, -3, 7}, Marked: []int{3}, Pointers: &sets.Pointers{{Name: "i", Cell: 5}}, Window: &[2]int{3, 4}},
							{Label: "Deque номера", Cells: []any{5}},
						}},
					},
				},
			},
		},
	},
}
