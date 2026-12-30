/// <reference types="vite/client" />
import * as parse5 from 'parse5';
import type { DefaultTreeAdapterTypes } from 'parse5';
import { describe, expect, it } from 'vitest';
import rawGlossary from '../content/glossary.json';
import {
	findUntippedTerms,
	isDigit,
	isLetter,
	isWhitespace,
	splitTermsTyped,
	type GlossaryData,
} from './glossary-matcher';
import { stripMathFromText } from './math-segments';
import { renderMarkdownToHtml } from './markdown-html';
import type { ProblemJson, QuizJson, SetJson } from './schemas';

const glossaryData = rawGlossary as unknown as GlossaryData;
const { entries, auditTerms } = glossaryData;

// Shows each matched term as [word]. Texts share one seen set like text nodes of one page.
function marked(texts: string[]): string[] {
	const seen = new Set<number>();
	return texts.map(text =>
		splitTermsTyped(text, entries, seen)
			.map(part => (typeof part === 'string' ? part : `[${part.term}]`))
			.join(''),
	);
}

// Extracts prose from HTML via parse5 DOM traversal, separating adjacent elements with spaces
// and skipping pre, code, comment, and KaTeX math spans without regular expressions.
function extractProse(html: string): string {
	const fragment = parse5.parseFragment(html);
	const parts: string[] = [];
	const walk = (node: DefaultTreeAdapterTypes.Node): void => {
		if (node.nodeName === '#comment') return;
		if ('tagName' in node && (node.tagName === 'pre' || node.tagName === 'code')) return;
		if (node.nodeName === '#text' && 'value' in node) {
			parts.push(stripMathFromText(node.value));
			return;
		}
		if ('childNodes' in node) {
			for (const child of node.childNodes) walk(child);
		}
	};
	walk(fragment);
	return parts.join(' ');
}

describe('splitTermsTyped unit matching', () => {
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
		{ name: 'Kruskal, Prim, Path Compression and Union by Size terms get tips', texts: ["Kruskal's algorithm, Kruskal, Prim's algorithm, Prim, Path Compression и Union by Size."], expected: ["[Kruskal's algorithm], Kruskal, [Prim's algorithm], Prim, [Path Compression] и [Union by Size]."] },
		{ name: 'short Kruskal and Prim forms get tips', texts: ['Kruskal и Prim.'], expected: ['[Kruskal] и [Prim].'] },
		{ name: 'DSU acronym is case-sensitive and excludes code identifiers', texts: ['DSU, dsu и dsu_size.'], expected: ['[DSU], dsu и dsu_size.'] },
		{ name: 'text without hard words', texts: ['Два указателя идут навстречу.'], expected: ['Два указателя идут навстречу.'] },
		{ name: 'empty text', texts: [''], expected: [''] },
	])('$name', ({ texts, expected }) => {
		expect(marked(texts)).toEqual(expected);
	});
});

describe('matcher edge cases and character helpers', () => {
	it('classifies letters, digits, and whitespace without regex', () => {
		expect(isLetter('a')).toBe(true);
		expect(isLetter('Я')).toBe(true);
		expect(isLetter('ё')).toBe(true);
		expect(isLetter('0')).toBe(false);
		expect(isLetter('_')).toBe(false);
		expect(isDigit('0')).toBe(true);
		expect(isDigit('9')).toBe(true);
		expect(isDigit('a')).toBe(false);
		expect(isWhitespace(' ')).toBe(true);
		expect(isWhitespace('\n')).toBe(true);
		expect(isWhitespace('\t')).toBe(true);
		expect(isWhitespace('\u00a0')).toBe(true);
		expect(isWhitespace('x')).toBe(false);
	});

	it('handles big-o nested parens, unclosed parens, and depth limits', () => {
		const bigOOnly = [entries[1]];
		const markBigO = (text: string) =>
			splitTermsTyped(text, bigOOnly)
				.map(part => (typeof part === 'string' ? part : `[${part.term}]`))
				.join('');
		expect(markBigO('O(1)')).toBe('[O(1)]');
		expect(markBigO('O(n log(k))')).toBe('[O(n log(k))]');
		expect(markBigO('O(foo O(n)')).toBe('O(foo [O(n)]');
		expect(markBigO('O(a(b(c))), o(n), FOO(1)')).toBe('O(a(b(c))), o(n), FOO(1)');
	});

	it('enforces digit, hyphen, and multiline boundaries', () => {
		expect(marked(['Флаг 01 и флаг 0a, а флаг 0 верный.'])).toEqual(['Флаг 01 и флаг 0a, а [флаг 0] верный.']);
		expect(marked(['132-битный не 32-битный.'])).toEqual(['132-битный не [32-битный].']);
		expect(marked(['Соседа-листать нельзя, а соседа-листа можно.'])).toEqual(['Соседа-листать нельзя, а [соседа-листа] можно.']);
		expect(marked(['Priority\n  Queue и Heap.'])).toEqual(['[Priority\n  Queue] и [Heap].']);
		expect(marked(['İstanbul и инвариант.'])).toEqual(['İstanbul и [инвариант].']);
	});

	it('returns exact term, tip, and index objects from splitTermsTyped', () => {
		const seen = new Set<number>();
		const parts = splitTermsTyped('Время O(log n).', entries, seen);
		expect(parts).toEqual([
			'Время O(',
			{ term: 'log', tip: entries[0].tip, index: 0 },
			' n).',
		]);
		expect(splitTermsTyped('Память O(1).', entries, seen)).toEqual([
			'Память ',
			{ term: 'O(1)', tip: entries[1].tip, index: 1 },
			'.',
		]);
	});

	it('contains unique slug ids for all glossary entries and audit terms', () => {
		expect(entries.length).toBeGreaterThan(0);
		const ids = new Set(entries.map(entry => entry.id));
		expect(ids.size).toBe(entries.length);
		for (const id of [...ids, ...auditTerms.map(term => term.id)]) {
			expect(id.length).toBeGreaterThan(0);
			const first = id[0];
			expect(first >= 'a' && first <= 'z').toBe(true);
			expect(id.endsWith('-')).toBe(false);
			expect(id.includes('--')).toBe(false);
			for (const ch of id) {
				const valid = (ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') || ch === '-';
				expect(valid).toBe(true);
			}
		}
	});
});

const setFiles = import.meta.glob<SetJson>('../content/sets/*/set.json', { import: 'default', eager: true });
const topkaSetFiles = import.meta.glob<SetJson>('../content/topka/*/set.json', { import: 'default', eager: true });
const chapterFiles = import.meta.glob<string>('../content/sets/*/chapters/*.md', { query: '?raw', import: 'default', eager: true });
const topkaChapterFiles = import.meta.glob<string>('../content/topka/*/chapters/*.md', { query: '?raw', import: 'default', eager: true });
const quizFiles = import.meta.glob<QuizJson>('../content/sets/*/chapters/*-quiz.json', { import: 'default', eager: true });
const topkaQuizFiles = import.meta.glob<QuizJson>('../content/topka/*/chapters/*-quiz.json', { import: 'default', eager: true });
const problemFiles = import.meta.glob<ProblemJson>('../content/problems/*/problem.json', { import: 'default', eager: true });
const statementFiles = import.meta.glob<string>('../content/problems/*/statement.md', { query: '?raw', import: 'default', eager: true });
const editorialFiles = import.meta.glob<string>('../content/problems/*/editorial.md', { query: '?raw', import: 'default', eager: true });

const sets = Object.values(setFiles).sort((a, b) => a.order - b.order);
const topkaSets = Object.values(topkaSetFiles).sort((a, b) => a.order - b.order);

describe('corpus parity across all learning sets and topka sets', () => {
	it.each([
		...sets.map(item => ({ name: item.slug, item, folder: 'sets' as const })),
		...topkaSets.map(item => ({ name: `topka:${item.slug}`, item, folder: 'topka' as const })),
	])('$name has 0 untipped hard words', ({ item, folder }) => {
		const texts: [string, string][] = [['summary', item.summary]];
		const chaptersMap = folder === 'topka' ? topkaChapterFiles : chapterFiles;
		const quizzesMap = folder === 'topka' ? topkaQuizFiles : quizFiles;
		for (const chapter of item.chapters) {
			const lessonMd = chaptersMap[`../content/${folder}/${item.slug}/${chapter.file}`] ?? '';
			const quiz = quizzesMap[`../content/${folder}/${item.slug}/${chapter.quiz}`];
			const lessonHtml = renderMarkdownToHtml(lessonMd, { exercises: quiz?.exercises ?? [] });
			texts.push([`chapter ${chapter.number} summary`, chapter.summary]);
			texts.push([`chapter ${chapter.number} lesson`, extractProse(lessonHtml)]);
			for (const taskSlug of chapter.tasks) {
				const prob = problemFiles[`../content/problems/${taskSlug}/problem.json`];
				const stmtMd = statementFiles[`../content/problems/${taskSlug}/statement.md`] ?? '';
				texts.push([`${prob?.title ?? taskSlug} statement`, extractProse(renderMarkdownToHtml(stmtMd))]);
				texts.push([`${prob?.title ?? taskSlug} note`, prob?.complexityNote ?? prob?.teaser ?? '']);
			}
			for (const card of quiz?.cards ?? []) {
				texts.push([`${card.id} prompt`, card.prompt]);
				if (card.type !== 'short') {
					for (let idx = 0; idx < card.options.length; idx++) {
						texts.push([`${card.id} option ${idx}`, card.options[idx]]);
					}
				}
				texts.push([`${card.id} explain`, card.explain]);
				if (card.type !== 'short') {
					for (let idx = 0; idx < card.optionExplains.length; idx++) {
						const text = card.optionExplains[idx];
						if (text) texts.push([`${card.id} optionExplain ${idx}`, text]);
					}
				} else {
					for (const [wrong, text] of Object.entries(card.commonMistakes ?? {})) {
						texts.push([`${card.id} commonMistake ${wrong}`, text]);
					}
					if (card.wrongHint) {
						texts.push([`${card.id} wrongHint`, card.wrongHint]);
					}
				}
			}
		}
		const failures = texts.flatMap(([place, text]) =>
			findUntippedTerms(text, auditTerms, entries).map(word => `${place}: ${word}`),
		);
		expect(failures).toEqual([]);
	}, 15_000);

	it('every editorial has 0 untipped hard words', () => {
		const failures: string[] = [];
		for (const [file, md] of Object.entries(editorialFiles)) {
			const untipped = findUntippedTerms(extractProse(renderMarkdownToHtml(md)), auditTerms, entries);
			for (const word of untipped) failures.push(`${file}: ${word}`);
		}
		expect(Object.keys(editorialFiles).length).toBeGreaterThan(0);
		expect(Object.keys(editorialFiles).length).toBe(Object.keys(problemFiles).length);
		expect(failures).toEqual([]);
	}, 30_000);

	it('every glossary tip has no en-dash or em-dash and passes self-coverage', () => {
		const badTips = entries
			.filter(
				entry =>
					entry.tip.includes('\u2013') ||
					entry.tip.includes('\u2014') ||
					findUntippedTerms(entry.tip, auditTerms, [entry]).length > 0,
			)
			.map(entry => `${entry.id}: ${entry.tip}`);
		expect(badTips).toEqual([]);
	});
});

describe('findUntippedTerms negative regression checks', () => {
	it.each([
		{ name: 'catches инвариант without its entry', text: 'Держите инвариант цикла.', omitId: 'invariant', expected: ['инвариант'] },
		{ name: 'catches метода without its entry', text: 'Четыре метода работают быстро.', omitId: 'method', expected: ['метода'] },
		{ name: 'catches регистрах without its entry', text: 'Буквы в разных регистрах.', omitId: 'letter-case', expected: ['регистрах'] },
		{ name: 'catches O(n) without its entry', text: 'Время работы O(n).', omitId: 'big-o', expected: ['O(n)'] },
		{ name: 'catches Binary Search without its entry', text: 'Используйте Binary Search.', omitId: 'binary-search', expected: ['Binary Search'] },
		{ name: 'catches un-glossed guardrail мемоизация', text: 'Используем мемоизацию.', omitId: null, expected: ['мемоизацию'] },
		{ name: 'catches un-glossed guardrail итератор', text: 'Создадим итератор.', omitId: null, expected: ['итератор'] },
		{ name: 'catches un-glossed guardrail компаратор', text: 'Зададим компаратор.', omitId: null, expected: ['компаратор'] },
		{ name: 'catches un-glossed guardrail эвристика', text: 'Простая эвристика.', omitId: null, expected: ['эвристика'] },
		{ name: 'catches un-glossed guardrail граф', text: 'Дан неориентированный граф.', omitId: null, expected: ['граф'] },
		{ name: 'catches un-glossed guardrail бинарный', text: 'Бинарный поиск по ответу.', omitId: null, expected: ['Бинарный'] },
	])('$name', ({ text, omitId, expected }) => {
		const subset = omitId ? entries.filter(entry => entry.id !== omitId) : entries;
		expect(findUntippedTerms(text, auditTerms, subset)).toEqual(expected);
	});

	it.each([
		{ name: 'rejects ambiguous корень', text: 'Корень это пустой список.' },
		{ name: 'rejects методика', text: 'Методика урока помогает ученику.' },
		{ name: 'rejects регистрация', text: 'Регистрация на сайте закрыта.' },
		{ name: 'rejects срезать', text: 'Листья можно срезать.' },
		{ name: 'rejects heapq', text: 'Подключите модуль heapq.' },
		{ name: 'rejects collections.deque', text: 'Используйте collections.deque.' },
		{ name: 'rejects deque.popleft()', text: 'Вызовите deque.popleft() в цикле.' },
		{ name: 'rejects deque([1])', text: 'Создайте deque([1]).' },
		{ name: 'rejects isPalindrome and findAnagrams', text: 'Функции isPalindrome и findAnagrams.' },
		{ name: 'rejects lowercase o(n) and foo(1)', text: 'Вызов foo(1) и o(n).' },
		{ name: 'rejects lowercase and, or, xor', text: 'В коде (i > start and a or b xor c).' },
		{ name: 'rejects флаг 01 and 132-битный', text: 'Проверьте флаг 01 и 132-битный формат.' },
		{ name: 'rejects кратна', text: 'Сумма кратна 3.' },
	])('$name', ({ text }) => {
		expect(findUntippedTerms(text, auditTerms, [])).toEqual([]);
	});

	it('separates words across adjacent HTML tags so audit terms at tag edges are caught (regression #30)', () => {
		const prose = extractProse('<h3>Function</h3><p>инвариант</p><table><tr><th>опорами</th><th>инварианта</th></tr></table>');
		expect(prose).not.toContain('Functionинвариант');
		expect(prose).not.toContain('опорамиинварианта');
		expect(findUntippedTerms(prose, auditTerms, [])).toEqual(['инвариант', 'инварианта']);
	});
});
