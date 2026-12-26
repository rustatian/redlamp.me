package main

import (
	"slices"
	"strings"

	"golang.org/x/text/unicode/norm"
)

type topicEntry struct {
	Name    string   `json:"name"`
	Aliases []string `json:"aliases"`
}

type contextualTopicAlias struct {
	Alias     string   `json:"alias"`
	Slugs     []string `json:"slugs"`
	Canonical string   `json:"canonical"`
}

type topicsFile struct {
	Topics            []topicEntry           `json:"topics"`
	ContextualAliases []contextualTopicAlias `json:"contextualAliases"`
}

// buildTopicsData returns all 56 canonical topics (55 from backend/internal/notebook/topics.go plus Breadth-First Search)
// and the 3 slug-scoped contextual alias rules.
func buildTopicsData() topicsFile {
	return topicsFile{
		Topics: []topicEntry{
			{Name: "Hash Table", Aliases: []string{"HashTable", "Hash-Table", "Хеш-таблица", "Хэш-таблица", "Хеш таблица", "Хэш таблица"}},
			{Name: "Array", Aliases: []string{"Arrays", "Массив", "Массивы"}},
			{Name: "String", Aliases: []string{"Строка", "Строки"}},
			{Name: "Two Pointers", Aliases: []string{"Два указателя"}},
			{Name: "Binary Search", Aliases: []string{"Двоичный поиск", "Бинарный поиск"}},
			{Name: "Sliding Window", Aliases: []string{"Скользящее окно"}},
			{Name: "Sorting", Aliases: []string{"Сортировка"}},
			{Name: "Heap (Priority Queue)", Aliases: []string{"Heap", "Priority Queue", "Куча", "Очередь с приоритетом", "Приоритетная очередь"}},
			{Name: "Monotonic Queue", Aliases: []string{"Monotonic deque", "Монотонная очередь", "Монотонный дек"}},
			{Name: "Queue", Aliases: []string{"Очередь"}},
			{Name: "Deque", Aliases: []string{"Дек", "Двусторонняя очередь"}},
			{Name: "Stack", Aliases: []string{"Стек"}},
			{Name: "Quickselect", Aliases: []string{"Быстрый выбор"}},
			{Name: "Divide and Conquer", Aliases: []string{"Разделяй и властвуй"}},
			{Name: "Meet-in-the-Middle", Aliases: []string{"Meet in the Middle"}},
			{Name: "Greedy", Aliases: []string{"Жадный алгоритм"}},
			{Name: "Simulation", Aliases: []string{"Моделирование"}},
			{Name: "Math", Aliases: []string{"Математика"}},
			{Name: "Combinatorics", Aliases: []string{"Комбинаторика"}},
			{Name: "Recursion", Aliases: []string{"Рекурсия"}},
			{Name: "Matrix", Aliases: []string{"Матрица"}},
			{Name: "Prefix Sum", Aliases: []string{"Префиксные суммы"}},
			{Name: "Trie", Aliases: []string{"Префиксное дерево"}},
			{Name: "Counting", Aliases: []string{"Подсчёт"}},
			{Name: "Counting Sort", Aliases: []string{"Сортировка подсчётом"}},
			{Name: "Bucket Sort", Aliases: []string{}},
			{Name: "Ordered Set", Aliases: []string{"Упорядоченное множество"}},
			{Name: "Range Minimum/Maximum Query", Aliases: []string{"Минимум и максимум на отрезке"}},
			{Name: "Segment Tree", Aliases: []string{"Дерево отрезков"}},
			{Name: "Graph Theory", Aliases: []string{"Graph", "Graphs", "Граф", "Графы"}},
			{Name: "Permutations", Aliases: []string{"Перестановки"}},
			{Name: "Combinations", Aliases: []string{"Сочетания"}},
			{Name: "Subsets", Aliases: []string{"Подмножества"}},
			{Name: "Factorial", Aliases: []string{"Факториал"}},
			{Name: "Product Rule", Aliases: []string{"Правило произведения"}},
			{Name: "Sum Rule", Aliases: []string{"Правило суммы"}},
			{Name: "Lexicographic Order", Aliases: []string{"Словарный порядок"}},
			{Name: "Pruning", Aliases: []string{"Отсечение"}},
			{Name: "Backtracking", Aliases: []string{"перебор с возвратом", "поиск с возвратом"}},
			{Name: "Dynamic Programming", Aliases: []string{"Динамическое программирование"}},
			{Name: "Enumeration", Aliases: []string{}},
			{Name: "Brute Force", Aliases: []string{}},
			{Name: "Implementation", Aliases: []string{"Реализация"}},
			{Name: "Constructive Algorithms", Aliases: []string{}},
			{Name: "Number Theory", Aliases: []string{"Теория чисел"}},
			{Name: "Data Structures", Aliases: []string{"Структуры данных"}},
			{Name: "Game Theory", Aliases: []string{"Теория игр"}},
			{Name: "Bit Manipulation", Aliases: []string{"Битовые операции"}},
			{Name: "Geometry", Aliases: []string{"Геометрия"}},
			{Name: "Depth-First Search", Aliases: []string{"DFS", "Поиск в глубину"}},
			{Name: "Union Find", Aliases: []string{"DSU"}},
			{Name: "Tree", Aliases: []string{"Дерево", "Деревья"}},
			{Name: "Hash Function", Aliases: []string{}},
			{Name: "Probability and Statistics", Aliases: []string{}},
			{Name: "Shortest Path", Aliases: []string{"Кратчайший путь"}},
			{Name: "Breadth-First Search", Aliases: []string{"BFS", "Поиск в ширину"}},
		},
		ContextualAliases: []contextualTopicAlias{
			{
				Alias: "перебор",
				Slugs: []string{
					"letter-case-permutation",
					"subsets",
					"permutations",
					"combinations",
					"letter-combinations-of-a-phone-number",
					"subsets-ii",
					"permutations-ii",
					"combination-sum",
					"generate-parentheses",
					"cf-1097-b",
					"n-queens",
				},
				Canonical: "Backtracking",
			},
			{
				Alias:     "таблица",
				Slugs:     []string{"unique-paths"},
				Canonical: "Dynamic Programming",
			},
			{
				Alias:     "сортировка подсчётом",
				Slugs:     []string{"top-k-frequent-words"},
				Canonical: "Bucket Sort",
			},
		},
	}
}

type topicNormalizer struct {
	canonical map[string]string
	context   []contextualTopicAlias
}

func newTopicNormalizer(data topicsFile) topicNormalizer {
	canonical := make(map[string]string, len(data.Topics)*3)
	for _, entry := range data.Topics {
		canonical[strings.ToLower(entry.Name)] = entry.Name
		for _, alias := range entry.Aliases {
			canonical[strings.ToLower(norm.NFC.String(alias))] = entry.Name
		}
	}
	return topicNormalizer{canonical: canonical, context: data.ContextualAliases}
}

func (n topicNormalizer) normalizeOne(value, slug string) string {
	clean := strings.Join(strings.Fields(norm.NFC.String(value)), " ")
	key := strings.ToLower(clean)
	for _, rule := range n.context {
		if key == rule.Alias && slices.Contains(rule.Slugs, slug) {
			return rule.Canonical
		}
	}
	if canon, ok := n.canonical[key]; ok {
		return canon
	}
	return clean
}

func (n topicNormalizer) normalizeList(values []string, slug string) []string {
	out := make([]string, 0, len(values))
	seen := map[string]bool{}
	for _, value := range values {
		topic := n.normalizeOne(value, slug)
		key := strings.ToLower(topic)
		if !seen[key] {
			seen[key] = true
			out = append(out, topic)
		}
	}
	return out
}
