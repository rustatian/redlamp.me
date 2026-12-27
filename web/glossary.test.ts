/// <reference types="vite/client" />
import { expect, it } from 'vitest';
import { glossary, splitTerms } from '../shared/glossary';
import { extractProseSegments, parseMarkdown } from '../shared/markdown';
import type { ProblemJson, QuizJson, SetJson } from '../shared/schemas';

// Shows each term as [word]. The texts are the text nodes of one page and share seen, so a word marked in an earlier text stays plain in a later one.
function marked(texts: string[]) {
	const seen = new Set<number>();
	return texts.map(text => splitTerms(text, seen).map(part => typeof part === 'string' ? part : `[${part.term}]`).join(''));
}

it.each([
	{ name: 'inflected form gets the tip', texts: ['Держите по инварианту.'], expected: ['Держите по [инварианту].'] },
	{ name: 'only the first match of a word', texts: ['Инвариант и снова инвариант.'], expected: ['[Инвариант] и снова инвариант.'] },
	{ name: 'each word has its own first match', texts: ['Кортеж в heap, кортеж в deque.'], expected: ['[Кортеж] в [heap], кортеж в [deque].'] },
	{ name: 'word marked in an earlier text stays plain', texts: ['Кортеж в heap.', 'Кортеж и deque.'], expected: ['[Кортеж] в [heap].', 'Кортеж и [deque].'] },
	{ name: 'word that only overlaps an earlier word stays free for a later text', texts: ['Время O(log n).', 'Память O(1).'], expected: ['Время O([log] n).', 'Память [O(1)].'] },
	{ name: 'capital at the sentence start', texts: ['Кортежи сравниваются по первому элементу.'], expected: ['[Кортежи] сравниваются по первому элементу.'] },
	{ name: 'English name at the sentence start', texts: ['Heap хранит наименьший элемент в h[0].'], expected: ['[Heap] хранит наименьший элемент в h[0].'] },
	{ name: 'heapq is not heap', texts: ['Модуль heapq и heap.'], expected: ['Модуль heapq и [heap].'] },
	{ name: 'dequeue is not deque or queue', texts: ['Слово dequeue, потом deque и queue.'], expected: ['Слово dequeue, потом [deque] и [queue].'] },
	{ name: 'code name is not a term', texts: ['collections.deque, deque([1]), deque.popleft() и queue.Queue.'], expected: ['collections.deque, deque([1]), deque.popleft() и queue.Queue.'] },
	{ name: 'deque at the sentence end', texts: ['pop from an empty deque.'], expected: ['pop from an empty [deque].'] },
	{ name: 'priority queue is one term', texts: ['Это priority queue, а не queue.'], expected: ['Это [priority queue], а не [queue].'] },
	{ name: 'monotonic deque is one term', texts: ['В monotonic deque, а потом в deque.'], expected: ['В [monotonic deque], а потом в [deque].'] },
	{ name: 'canonical hash table and array terms', texts: ['Hash Table хранит значения Array.'], expected: ['[Hash Table] хранит значения [Array].'] },
	{ name: 'difference array before array', texts: ['Difference Array и Array.'], expected: ['[Difference Array] и [Array].'] },
	{ name: 'full canonical heap topic', texts: ['Heap (Priority Queue) и Queue.'], expected: ['[Heap (Priority Queue)] и [Queue].'] },
	{ name: 'specific heap names before generic heap', texts: ['Min-Heap, Max-Heap и Heap.'], expected: ['[Min-Heap], [Max-Heap] и [Heap].'] },
	{ name: 'call stack before stack', texts: ['Call Stack и Stack.'], expected: ['[Call Stack] и [Stack].'] },
	{ name: 'monotonic queue before queue', texts: ['Monotonic Queue и Queue.'], expected: ['[Monotonic Queue] и [Queue].'] },
	{ name: 'algorithm names in Russian prose', texts: ['Сравните Linear Scan и Binary Search.'], expected: ['Сравните [Linear Scan] и [Binary Search].'] },
	{ name: 'two-word bound name before its argument', texts: ['Lower Bound(x) и Upper Bound(3).'], expected: ['[Lower Bound](x) и [Upper Bound](3).'] },
	{ name: 'pointer and window techniques', texts: ['Two Pointers и Sliding Window.'], expected: ['[Two Pointers] и [Sliding Window].'] },
	{ name: 'anagram in Russian prose, not in a method name', texts: ['findAnagrams ищет анаграммы.'], expected: ['findAnagrams ищет [анаграммы].'] },
	{ name: 'possessive algorithm name is one term', texts: ["Kadane's Algorithm находит сумму."], expected: ["[Kadane's Algorithm] находит сумму."] },
	{ name: 'enumeration and recursion terms', texts: ['Backtracking строит Subsets через Recursion.'], expected: ['[Backtracking] строит [Subsets] через [Recursion].'] },
	{ name: 'next permutation before permutations', texts: ['Next Permutation и Permutations.'], expected: ['[Next Permutation] и [Permutations].'] },
	{ name: 'next combination before combinations', texts: ['Next Combination и Combinations.'], expected: ['[Next Combination] и [Combinations].'] },
	{ name: 'worst case in an inflected form and Timsort', texts: ['В худшем случае Timsort делает то же.'], expected: ['В [худшем случае] [Timsort] делает то же.'] },
	{ name: 'merge variants before merge', texts: ['K-Way Merge, Merge Sort и Merge.'], expected: ['[K-Way Merge], [Merge Sort] и [Merge].'] },
	{ name: 'code identifiers stay plain for new terms', texts: ['hash_table, array.array, dict(), set.add, nextPermutation и Array.'], expected: ['hash_table, array.array, dict(), set.add, nextPermutation и [Array].'] },
	{ name: 'dynamic programming and pruning', texts: ['Dynamic Programming и Pruning.'], expected: ['[Dynamic Programming] и [Pruning].'] },
	{ name: 'repeated phrase keeps its full meaning', texts: ['Next Permutation, Next Permutation и Permutations.'], expected: ['[Next Permutation], Next Permutation и [Permutations].'] },
	{ name: 'repeated phrase across nodes keeps the generic term available', texts: ['Min-Heap и Merge Sort.', 'Min-Heap, Merge Sort, Heap и Merge.'], expected: ['[Min-Heap] и [Merge Sort].', 'Min-Heap, Merge Sort, [Heap] и [Merge].'] },
	{ name: 'English aliases exclude calls and dotted identifiers', texts: ['subsets([1]), itertools.permutations(a), obj.recursion, my_backtracking, permutations_count и Subsets.'], expected: ['subsets([1]), itertools.permutations(a), obj.recursion, my_backtracking, permutations_count и [Subsets].'] },
	{ name: 'distinct graph structures have separate tips', texts: ['Graph, Tree и Trie.'], expected: ['[Graph], [Tree] и [Trie].'] },
	{ name: 'binary tree before tree', texts: ['Binary Tree и Tree.'], expected: ['[Binary Tree] и [Tree].'] },
	{ name: 'distinct counting rules have separate tips', texts: ['Product Rule и Sum Rule.'], expected: ['[Product Rule] и [Sum Rule].'] },
	{ name: 'методика is not метод', texts: ['Методика урока.'], expected: ['Методика урока.'] },
	{ name: 'регистрация is not регистр', texts: ['Регистрация на сайте.'], expected: ['Регистрация на сайте.'] },
	{ name: 'регистрах is a form of регистр', texts: ['Буквы в разных регистрах.'], expected: ['Буквы в разных [регистрах].'] },
	{ name: 'регистрами is a form of регистр', texts: ['Буквы с разными регистрами.'], expected: ['Буквы с разными [регистрами].'] },
	{ name: 'линейное время', texts: ['Решите задачу за линейное время.'], expected: ['Решите задачу за [линейное время].'] },
	{ name: 'петель and кратных рёбер are forms of the graph terms', texts: ['Двудольный Graph без петель и кратных рёбер.'], expected: ['[Двудольный] [Graph] без [петель] и [кратных рёбер].'] },
	{ name: 'кратна is not кратное ребро', texts: ['Сумма кратна 3, а кратное ребро повторяет пару.'], expected: ['Сумма кратна 3, а [кратное ребро] повторяет пару.'] },
	{ name: 'связного is a form of связный', texts: ['Форма связного Graph.'], expected: ['Форма [связного] [Graph].'] },
	{ name: 'поддеревьев is a form of поддерево', texts: ['Размеры поддеревьев.'], expected: ['Размеры [поддеревьев].'] },
	{ name: 'диаметра is a form of диаметр', texts: ['Середина диаметра.'], expected: ['Середина [диаметра].'] },
	{ name: 'битовая is a form of бит, 32-битный is its own term', texts: ['Битовая запись, 32-битный тип и биты.'], expected: ['[Битовая] запись, [32-битный] тип и биты.'] },
	{ name: 'срезы is a form of срез, срезать is not', texts: ['Срезы копируют, листья срезать.'], expected: ['[Срезы] копируют, листья срезать.'] },
	{ name: 'переполнение', texts: ['Целые числа не переполняются.'], expected: ['Целые числа не [переполняются].'] },
	{ name: 'log inside O(n log n)', texts: ['Время O(n log n).'], expected: ['Время O(n [log] n).'] },
	{ name: 'log before its base', texts: ['Около n · log2 n шагов.'], expected: ['Около n · [log]2 n шагов.'] },
	{ name: 'O and log in one text', texts: ['За O(1) или за O(log n).'], expected: ['За [O(1)] или за O([log] n).'] },
	{ name: 'O with brackets inside', texts: ['Время O(n log(k)), память O(n log(k)).'], expected: ['Время O(n [log](k)), память [O(n log(k))].'] },
	{ name: 'lower-case o is not O', texts: ['Вызов foo(1) и o(n).'], expected: ['Вызов foo(1) и o(n).'] },
	{ name: 'phrase term', texts: ['Метод класса Solution: def f(self).'], expected: ['[Метод класса] Solution: def f(self).'] },
	{ name: 'word of a phrase term alone', texts: ['Четыре метода работают за O(1).'], expected: ['Четыре [метода] работают за [O(1)].'] },
	{ name: 'phrase across a line break', texts: ['Это перебор\nс возвратом.'], expected: ['Это [перебор\nс возвратом].'] },
	{ name: 'ambiguous корень stays plain', texts: ['Корень это пустой список.'], expected: ['Корень это пустой список.'] },
	{ name: 'ambiguous место stays plain', texts: ['Число стоит на месте 2.'], expected: ['Число стоит на месте 2.'] },
	{ name: 'ambiguous сочетание stays plain', texts: ['Любое сочетание двух разных букв.'], expected: ['Любое сочетание двух разных букв.'] },
	{ name: 'класс остатков in an inflected form', texts: ['Числа одного класса остатков.'], expected: ['Числа одного [класса остатков].'] },
	{ name: 'класс alone stays plain', texts: ['Метод класса Solution и класс 0.'], expected: ['[Метод класса] Solution и класс 0.'] },
	{ name: 'обратный элемент in an inflected form', texts: ['Делите через обратный элемент.'], expected: ['Делите через [обратный элемент].'] },
	{ name: 'малая теорема Ферма in an inflected form', texts: ['По малой теореме Ферма остаток равен 1.'], expected: ['По [малой теореме Ферма] остаток равен 1.'] },
	{ name: 'малая теорема without the name', texts: ['Малая теорема верна для p = 7.'], expected: ['[Малая теорема] верна для p = 7.'] },
	{ name: 'математическое ожидание in an inflected form', texts: ['Найдите математическое ожидание произведения.'], expected: ['Найдите [математическое ожидание] произведения.'] },
	{ name: 'combinatorics models are one term each', texts: ["Pascal's Triangle и Stars and Bars."], expected: ["[Pascal's Triangle] и [Stars and Bars]."] },
	{ name: 'divmod, isqrt and gcd exclude calls', texts: ['Функция divmod и divmod(11, 5), функция isqrt и isqrt(D), функция gcd и gcd(4, 6).'], expected: ['Функция [divmod] и divmod(11, 5), функция [isqrt] и isqrt(D), функция [gcd] и gcd(4, 6).'] },
	{ name: 'AND, OR and XOR are case-sensitive', texts: ['AND, OR и XOR, а в Stars and Bars и в коде (i > start and a or b).'], expected: ['[AND], [OR] и [XOR], а в [Stars and Bars] и в коде (i > start and a or b).'] },
	{ name: 'a submask has its own tip', texts: ['У маски 1010 четыре подмаски. Перебор подмасок.'], expected: ['У [маски] 1010 четыре [подмаски]. Перебор подмасок.'] },
	{ name: 'Russian mask and palindrome terms', texts: ['По маскам строят палиндромы, а сдвиг и множество остаются без подсказки.'], expected: ['По [маскам] строят [палиндромы], а сдвиг и множество остаются без подсказки.'] },
	{ name: 'English Palindrome excludes isPalindrome', texts: ['isPalindrome проверяет Palindrome.'], expected: ['isPalindrome проверяет [Palindrome].'] },
	{ name: 'exponent and absolute difference terms', texts: ['Показатели степени и показатель 0, а также модуль разности.'], expected: ['[Показатели степени] и показатель 0, а также [модуль разности].'] },
	{ name: 'absolute value of a number keeps bare modulus plain', texts: ['По модулю 7 берут остаток, а модулю числа равен его вклад.'], expected: ['По модулю 7 берут остаток, а [модулю числа] равен его вклад.'] },
	{ name: 'lcm, gcd and Euclidean algorithm terms', texts: ['Общие кратные и наименьшее общее кратное, наибольший общий делитель, алгоритм Евклида и расширенный алгоритм Евклида.'], expected: ['Общие [кратные] и [наименьшее общее кратное], [наибольший общий делитель], [алгоритм Евклида] и [расширенный алгоритм Евклида].'] },
	{ name: 'range query, tree knapsack, XOR basis and convex terms keep precedence', texts: ['Square Root Decomposition, Segment Tree с Lazy Propagation, Tree Knapsack, Meet-in-the-Middle, XOR Basis и выпуклая функция; далее XOR и Tree.'], expected: ['[Square Root Decomposition], [Segment Tree] с [Lazy Propagation], [Tree Knapsack], [Meet-in-the-Middle], [XOR Basis] и [выпуклая] функция; далее [XOR] и [Tree].'] },
	{ name: 'new Olympiad English terms keep precedence over shorter terms', texts: ['Superset Bitmasks и Bitmask; Minimum Spanning Tree, Spanning Tree, Spanning Forest, MST и Tree; Submatrix и Matrix; Binary String, Substring и String.'], expected: ['[Superset Bitmasks] и [Bitmask]; [Minimum Spanning Tree], [Spanning Tree], [Spanning Forest], [MST] и [Tree]; [Submatrix] и [Matrix]; [Binary String], [Substring] и [String].'] },
	{ name: 'graph and algorithm English terms get tips and exclude code names', texts: ['Connected Components, Clique, Union Find, Binary Lifting, KMP, Prefix Function, Rolling Hash, Prefix Hash, Prefix Parity, Suffix Minimum, SOS DP, Inclusion-Exclusion, Linear Span, Catalan Numbers, Inverse Ackermann Function, substring(s), clique_size.'], expected: ['[Connected Components], [Clique], [Union Find], [Binary Lifting], [KMP], [Prefix Function], [Rolling Hash], [Prefix Hash], [Prefix Parity], [Suffix Minimum], [SOS DP], [Inclusion-Exclusion], [Linear Span], [Catalan Numbers], [Inverse Ackermann Function], substring(s), clique_size.'] },
	{ name: 'text without hard words', texts: ['Два указателя идут навстречу.'], expected: ['Два указателя идут навстречу.'] },
	{ name: 'empty text', texts: [''], expected: [''] },
])('$name', ({ texts, expected }) => {
	expect(marked(texts)).toEqual(expected);
});

const setFiles = import.meta.glob<SetJson>('../content/sets/*/set.json', { import: 'default', eager: true });
const lessonFiles = import.meta.glob<string>('../content/sets/*/chapters/*.md', { query: '?raw', import: 'default', eager: true });
const quizFiles = import.meta.glob<QuizJson>('../content/sets/*/chapters/*-quiz.json', { import: 'default', eager: true });
const problemFiles = import.meta.glob<ProblemJson>('../content/problems/*/problem.json', { import: 'default', eager: true });
const statementFiles = import.meta.glob<string>('../content/problems/*/statement.md', { query: '?raw', import: 'default', eager: true });
const editorialFiles = import.meta.glob<string>('../content/problems/*/editorial.md', { query: '?raw', import: 'default', eager: true });

const sets = Object.values(setFiles).sort((a, b) => a.order - b.order);

function markdownProse(md: string): string {
	return extractProseSegments(parseMarkdown(md)).map(segment => segment.text).join('\n');
}

function slugFromProblemPath(filePath: string): string {
	const parts = filePath.split('/');
	return parts[parts.length - 2];
}

// The hard words that need a tip in shared/glossary.ts. The list also has words that no set uses yet, so a new set with such a word fails until the word gets a tip.
// An English name of a data structure is a word of its own: heapq, dequeue, collections.deque, deque(...) and deque.popleft are code.
const hardWord = /(?<!\p{L})(?:инвариант|O\(|log|метод|(?<![\d_.])(?:(?:heap|deque|queue|stack|array|string|substring|binary\s+string|subset|permutation|combination|anagram|palindrome|bitmask|superset\s+bitmask|connected\s+component|clique)s?|kadane|monotonic|priority|hash\s+table|binary\s+tree|minimum\s+spanning\s+tree|spanning\s+tree|spanning\s+forest|MST|union\s+find|binary\s+lifting|KMP|prefix\s+function|rolling\s+hash|prefix\s+hash|prefix\s+parity|suffix\s+minimum|SOS\s+DP|inclusion-exclusion|linear\s+span|catalan\s+numbers?|inverse\s+ackermann\s+function|segment\s+tree|tree\s+knapsack|square\s+root\s+decomposition|lazy\s+propagation|meet-in-the-middle|XOR\s+basis|two\s+pointers|linear\s+scan|binary\s+search|lower\s+bound|upper\s+bound|ternary\s+search|modular\s+arithmetic|binary\s+exponentiation|repeated\s+multiplication|trial\s+division|sieve\s+of\s+eratosthenes|pascal's\s+triangle|stars\s+and\s+bars|sliding\s+window|dynamic\s+programming|brute\s+force|prefix\s+product|difference\s+array|submatri(?:x|ces)|matri(?:x|ces)|backtracking|recursion|pruning|factorial|sorting|timsort|merge|greedy|simulation|quickselect|next\s+combination|pyodide|cpython|josephus|IndexError|KeyError|TypeError|StopIteration|RecursionError|FIFO|Counter|float|leaf\s+peeling|graph\s+в\s+форме\s+звезды|graph\s+с\s+цикл(?:ом|ами)|DFS|BFS|(?-i:AND|OR|XOR)|bisect(?:_left|_right)?|divmod|isqrt|gcd|list\s+comprehensions?|generator\s+expressions?)(?![\p{L}\d_(]|\.\p{L})|монотонн|выпукл|невозраст|медиан|жадн|моделир|кортеж|рекурс|перебор\p{L}*\s+с\s+возврат|отсеч|трассир|подмассив|подпоследовательн|анаграмм|палиндром|лексикограф|ленив|индекс|срез(?:а|у|ом|е|ы|ов|ам|ами|ах)?(?!\p{L})|факториал|перестановк|подмножеств|(?:под)?ма(?:ск(?:а|и|е|у|ой|ою|ам|ами|ах)|сок)(?!\p{L})|скользящ|ASCII|регистр|слияни|32-бит|64-бит|бит(?:ов\p{L}*|а|у|ом|е|ы|ам|ами|ах)?(?!\p{L})|вес\p{L}*\s+бит(?:а|ов)(?!\p{L})|двоичн|перевод(?:а|у|ом|е|ы|ов|ам|ами|ах)?\s+строки(?!\p{L})|слагаем|префикс|суффикс|включени\p{L}*\s+и\s+исключени|линейн|переполн|амортиз|асимптот|ожидаем|худш\p{L}*\s+случа|мемоиз|итератор|компаратор|эвристик|коллизи|логарифм|треугольн\p{L}*\s+чис|повёрнут|граф|бинарн|ключ\p{L}*\s+словар|сч[её]тчик|показател(?:ь|я|ю|ем|е|и|ей|ям|ями|ях)(?!\p{L})|период\p{L}*\s+остатк|прост(?:ой|ого|ому|ым|ом|ые|ых|ыми)\s+(?:множител|модул(?:ь|я|ю|ем|е|и|ей|ям|ями|ях)(?!\p{L}))|модул(?:ь|я|ю|ем|е|и|ей|ям|ями|ях)\s+разност(?:и|ей)(?!\p{L})|модул(?:ь|я|ю|ем|е|и|ей|ям|ями|ях)\s+чис(?:ла|ел)(?!\p{L})|составн|целочисленн\p{L}*\s+делени|нов\p{L}*\s+частот\p{L}*\s+букв|класс\p{L}*\s+остатк|обратн\p{L}*\s+элемент|мал\p{L}*\s+теорем|математическ\p{L}*\s+ожидани|наименьш\p{L}*\s+общ\p{L}*\s+кратн(?:ое|ого|ому|ым|ом|ые|ых|ыми)(?!\p{L})|наибольш\p{L}*\s+общ\p{L}*\s+делител(?:ь|я|ю|ем|е|и|ей|ям|ями|ях)(?!\p{L})|расширенн\p{L}*\s+алгоритм\p{L}*\s+евклид\p{L}*|алгоритм\p{L}*\s+евклид\p{L}*|связн|двудольн|пет(?:л|ел)|кратн\p{L}*\s+р[её]б|кратн(?:ое|ого|ому|ым|ом|ые|ых|ыми)(?!\p{L})|поддерев|диаметр|кор(?:ень|н(?:я|ю|ем|е|и|ей|ям|ями|ях))\s+(?:tree|дерев(?:а|ьев))(?![\p{L}\p{N}_(]|\.\p{L})|центр(?:а|у|ом|е|ы|ов|ам|ами|ах)?\s+(?:tree|дерев(?:а|ьев))(?![\p{L}\p{N}_(]|\.\p{L})|степен\p{L}*\s+вершин(?:ы)?(?!\p{L})|флаг\p{L}*\s+(?:[01](?!\d)|р[её]бер|выбора)(?!\p{L})|(?:сосед(?:а|у|ом|е|и|ей|ям|ями|ях)?|дет(?:и|ей|ям|ьми|ях)|реб[её]н(?:ок|к(?:а|у|ом|е)))-лист(?:а|у|ом|е|ья|ьев|ьям|ьями|ьях)?(?!\p{L})|лист\p{L}*\s+(?:(?:её\s+)?поддерев|в\s+поддерев)|от\s+корня\s+(?:до\s+листа|к\s+листу)(?!\p{L})|глубин\p{L}*\s+вершин(?:ы)?(?!\p{L})|раскра(?:ск|сок)|баланс\p{L}*\s+поддерев|значени\p{L}*\s+предк(?:а|ов)(?!\p{L})|родител\p{L}*\s+вершин(?:ы)?(?!\p{L})|округл\p{L}*\s+вверх|внутренн\p{L}*\s+вершин\p{L}*\s+пут(?:и|ей)(?!\p{L})|сжати\p{L}*\s+пут(?:и|ей)(?!\p{L})|развил(?:к|ок)|сло\p{L}*\s+расстояни|спис(?:ок|к\p{L}*)\s+соседей|ветв\p{L}*\s+в\s+вершине(?!\p{L})|(?:дет(?:и|ей|ям|ьми|ях)|реб[её]н(?:ок|к\p{L}*))\s+вершин(?:ы)?(?!\p{L})|цепоч(?:к\p{L}*|ек)\s+от\s+корня(?!\p{L})|ссыл(?:к\p{L}*|ок)\s+на\s+(?:строк[уи]|веса?)(?!\p{L})|кадр\p{L}*\s+вызов(?:а|ов)?(?!\p{L}))/giu;
// The hard words of the text that no match of the patterns covers.
const untipped = (text: string, patterns: RegExp[]) => [...text.matchAll(hardWord)].filter(word => !patterns.some(pattern => [...text.matchAll(pattern)].some(match => match.index <= word.index && word.index < match.index + match[0].length))).map(word => word[0]);
it.each(sets.map(item => ({ name: item.slug, item })))('$name hard words have a tip', ({ item }) => {
	const patterns = glossary.map(entry => entry.pattern);
	const texts: [string, string][] = [['summary', item.summary], ...item.chapters.flatMap((chapter): [string, string][] => {
		const lessonMd = lessonFiles[`../content/sets/${item.slug}/${chapter.file}`];
		const quiz = quizFiles[`../content/sets/${item.slug}/${chapter.quiz}`];
		return [
			[`chapter ${chapter.number} summary`, chapter.summary],
			[`chapter ${chapter.number} lesson`, markdownProse(lessonMd)],
			...chapter.tasks.flatMap((slug): [string, string][] => {
				const problem = problemFiles[`../content/problems/${slug}/problem.json`];
				const statementMd = statementFiles[`../content/problems/${slug}/statement.md`] ?? '';
				return [
					[`${problem.title} statement`, markdownProse(statementMd)],
					[`${problem.title} note`, problem.complexityNote ?? problem.teaser],
				];
			}),
			...quiz.cards.flatMap((card): [string, string][] => [
				[`${card.id} prompt`, card.prompt],
				...(card.type === 'short' ? [] : card.options.map((text, idx): [string, string] => [`${card.id} option ${idx}`, text])),
				[`${card.id} explain`, card.explain],
				...(card.type === 'short' ? [] : card.optionExplains.flatMap((text, idx): [string, string][] => text ? [[`${card.id} optionExplain ${idx}`, text]] : [])),
				...(card.type === 'short' ? Object.entries(card.commonMistakes ?? {}).map(([wrong, text]): [string, string] => [`${card.id} commonMistake ${wrong}`, text]) : []),
				...(card.type === 'short' && card.wrongHint ? [[`${card.id} wrongHint`, card.wrongHint] as [string, string]] : []),
			]),
		];
	})];
	expect(texts.flatMap(([place, text]) => untipped(text, patterns).map(word => `${place}: ${word}`))).toEqual([]);
});

// The title holds the whole slug: vitest cuts a long $name.
it.each(Object.entries(editorialFiles).map(([file, md]) => [`${slugFromProblemPath(file)} hard words have a tip`, md] as const))('%s', (_, md) => {
	expect(untipped(markdownProse(md), glossary.map(entry => entry.pattern))).toEqual([]);
});

it('each tip is plain', () => {
	expect(glossary.filter(entry => /[–—]/.test(entry.tip) || untipped(entry.tip, [entry.pattern]).length).map(entry => entry.tip)).toEqual([]);
});
