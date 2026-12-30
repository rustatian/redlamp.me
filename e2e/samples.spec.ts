import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { parseMarkdown, type MarkdownNode } from '../shared/markdown';
import { loadSetJsons, loadTopkaJsons, resolveRunnerUrl } from './fixtures';

const expectedSamples = [
	{ name: 'complexity/chapter1 sample 1', output: '8\n' },
	{ name: 'complexity/chapter1 sample 2', output: '[3, 1, 4] [99, 1, 4]\n' },
	{ name: 'complexity/chapter1 sample 3', output: '(8, 3)\n' },
	{ name: 'complexity/chapter1 sample 4', output: '1\n' },
	{ name: 'complexity/chapter1 sample 5', output: '[1, 2]\n' },
	{ name: 'complexity/chapter2 sample 1', output: '5050 5050\n' },
	{ name: 'complexity/chapter2 sample 2', output: '9\n' },
	{ name: 'permutations-and-combinations/chapter1 sample 1', output: '12\n' },
	{ name: 'permutations-and-combinations/chapter1 sample 2', output: '120\n' },
	{ name: 'permutations-and-combinations/chapter1 sample 3', output: '10\n120 120\n' },
	{ name: 'permutations-and-combinations/chapter2 sample 1', output: '[[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]]\n' },
	{ name: 'permutations-and-combinations/chapter2 sample 2', output: '[[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]\n' },
	{ name: 'permutations-and-combinations/chapter2 sample 3', output: '[[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]\n' },
	{ name: 'permutations-and-combinations/chapter2 sample 4', output: "['ad', 'ae', 'af', 'bd', 'be', 'bf', 'cd', 'ce', 'cf']\n" },
	{ name: 'permutations-and-combinations/chapter3 sample 1', output: '[[2, 2, 3], [7]]\n' },
	{ name: 'permutations-and-combinations/chapter3 sample 2', output: "['((()))', '(()())', '(())()', '()(())', '()()()']\n" },
	{ name: 'permutations-and-combinations/chapter3 sample 3', output: 'YES\n' },
	{ name: 'permutations-and-combinations/chapter4 sample 1', output: '[1, 3, 2, 4, 5]\n' },
	{ name: 'permutations-and-combinations/chapter4 sample 2', output: '6\n' },
	{ name: 'permutations-and-combinations/chapter4 sample 3', output: '2314\n' },
	{ name: 'permutations-and-combinations/chapter4 sample 4', output: '[[1, 3, 0, 2], [2, 0, 3, 1]]\n' },
	{ name: 'bitmasks/chapter1 sample 1', output: '13 4\n1 4\n0\n' },
	{ name: 'bitmasks/chapter1 sample 2', output: '7\n3\n2\n3\n' },
	{ name: 'bitmasks/chapter1 sample 3', output: '2 10 -6\n' },
	{ name: 'bitmasks/chapter2 sample 1', output: '22 2 20\n20 4 16\n16 16 0\n3\n' },
	{ name: 'bitmasks/chapter2 sample 2', output: '13 3\n' },
	{ name: 'bitmasks/chapter2 sample 3', output: '4\n5\n7\n6\n4\n' },
	{ name: 'bitmasks/chapter3 sample 1', output: '3 6 2 7\n' },
	{ name: 'bitmasks/chapter3 sample 2', output: '3\n4\n' },
	{ name: 'bitmasks/chapter3 sample 3', output: '10\n8\n2\n0\n' },
	{ name: 'bitmasks/chapter4 sample 1', output: '[0, 3, 5, 8] True\n' },
	{ name: 'bitmasks/chapter4 sample 2', output: '[1, 3, 6] 3 7\n' },
	{ name: 'bitmasks/chapter4 sample 3', output: '2\n' },
	{ name: 'two-pointers/chapter1 sample 1', output: '[3, 5]\n' },
	{ name: 'two-pointers/chapter1 sample 2', output: '49\n' },
	{ name: 'two-pointers/chapter1 sample 3', output: 'True\nFalse\n' },
	{ name: 'two-pointers/chapter2 sample 1', output: '3 [1, 2, 3]\n' },
	{ name: 'two-pointers/chapter2 sample 2', output: '[0, 0, 1, 1, 2, 2]\n' },
	{ name: 'two-pointers/chapter3 sample 1', output: '[1, 2, 3, 3, 5, 6, 7, 8, 9]\n' },
	{ name: 'two-pointers/chapter3 sample 2', output: '[1, 2, 3, 4, 5, 6, 7, 8]\n' },
	{ name: 'two-pointers/chapter3 sample 3', output: '[1, 1, 3]\n' },
	{ name: 'two-pointers/chapter4 sample 1', output: 'a 3\nb 2\n' },
	{ name: 'two-pointers/chapter4 sample 2', output: '[1, 2]\n' },
	{ name: 'two-pointers/chapter4 sample 3', output: '2\n' },
	{ name: 'two-pointers/chapter4 sample 4', output: '[[-1, -1, 2], [-1, 0, 1]]\n' },
	{ name: 'heaps-and-queues/chapter1 sample 1', output: '5\n8\n' },
	{ name: 'heaps-and-queues/chapter1 sample 2', output: '5\n1\n' },
	{ name: 'heaps-and-queues/chapter1 sample 3', output: '6\n' },
	{ name: 'heaps-and-queues/chapter1 sample 4', output: '3\n' },
	{ name: 'heaps-and-queues/chapter2 sample 1', output: '[0, 3, 1, 5, 9, 8, 2]\n0\n[1, 3, 2, 5, 9, 8]\n' },
	{ name: 'heaps-and-queues/chapter2 sample 2', output: '[-9, -4, -6]\n9 9 [-6, -4]\n' },
	{ name: 'heaps-and-queues/chapter2 sample 3', output: '[-1]\n' },
	{ name: 'heaps-and-queues/chapter3 sample 1', output: '[7, 7, 5, 5, 6, 6]\n' },
	{ name: 'heaps-and-queues/chapter4 sample 1', output: '[1, 2, 3, 4, 5, 6, 7, 9, 10]\n' },
	{ name: 'heaps-and-queues/chapter5 sample 1', output: '[0, 5, 2, 7, 12, 9, 14] 10\n' },
	{ name: 'heaps-and-queues/chapter5 sample 2', output: '3\n' },
	{ name: 'heaps-and-queues/chapter5 sample 3', output: '[1, 0, -1, 4, -3, 7]\n' },
	{ name: 'heaps-and-queues/chapter5 sample 4', output: '[4, 6, 8] 10\n' },
	{ name: 'prefix-sums/chapter1 sample 1', output: '[0, 3, 4, 8, 9, 14, 23, 25, 31]\n19\n' },
	{ name: 'prefix-sums/chapter1 sample 2', output: '3 -1 0\n' },
	{ name: 'prefix-sums/chapter1 sample 3', output: '[24, 12, 8, 6]\n' },
	{ name: 'prefix-sums/chapter2 sample 1', output: '7 {0: 2, 1: 3, 2: 1}\n' },
	{ name: 'prefix-sums/chapter2 sample 2', output: '6 {0: 0, -1: 1, 1: 3, 2: 4, 3: 5, 4: 6}\n' },
	{ name: 'prefix-sums/chapter3 sample 1', output: '[1, 1, 5, 0, -2, 0, -5]\n[1, 2, 7, 7, 5, 5]\n' },
	{ name: 'prefix-sums/chapter3 sample 2', output: '1960 2\n' },
	{ name: 'prefix-sums/chapter4 sample 1', output: '[0, 15, 33, 54, 78]\n34\n' },
	{ name: 'prefix-sums/chapter4 sample 2', output: '[[1, 1, 0], [1, 2, 1], [0, 1, 1]]\n' },
	{ name: 'binary-search/chapter1 sample 1', output: '5 -1\n' },
	{ name: 'binary-search/chapter1 sample 2', output: '(True, 5) (False, 6)\n' },
	{ name: 'binary-search/chapter2 sample 1', output: '1 4 6\n' },
	{ name: 'binary-search/chapter2 sample 2', output: '1 4\n3\n4\n4 4\n' },
	{ name: 'binary-search/chapter2 sample 3', output: '[3, 6, 8, 10, 11]\n[0, 4, 1, 5]\n' },
	{ name: 'binary-search/chapter2 sample 4', output: '[2, 9, 12, 16, 25]\n[1, 5, 3, 2, 3]\n' },
	{ name: 'binary-search/chapter3 sample 1', output: '[27, 15, 10, 8, 8, 6, 5, 5, 5, 5, 4]\n4\n30 23\n' },
	{ name: 'binary-search/chapter3 sample 2', output: '4 4\n' },
	{ name: 'binary-search/chapter3 sample 3', output: '6 5\n' },
	{ name: 'binary-search/chapter4 sample 1', output: '[3, 3, 2, 0]\n8\n' },
	{ name: 'binary-search/chapter4 sample 2', output: '3 1\n' },
	{ name: 'binary-search/chapter4 sample 3', output: '[-19, -11, -1, 11, 25]\n1 5 1 347369930\n' },
	{ name: 'binary-search/chapter4 sample 4', output: '4 0\n3 1\n0 11\n' },
	{ name: 'binary-search/chapter5 sample 1', output: '9 16\n' },
	{ name: 'binary-search/chapter5 sample 2', output: '2 8\n' },
	{ name: 'binary-search/chapter5 sample 3', output: '2 4 2\n' },
	{ name: 'sliding-window/chapter1 sample 1', output: '[8, 7, 9, 6] 9\n' },
	{ name: 'sliding-window/chapter1 sample 2', output: '[0, 6]\n' },
	{ name: 'sliding-window/chapter2 sample 1', output: '4 5\n' },
	{ name: 'sliding-window/chapter2 sample 2', output: 'ab 3\n' },
	{ name: 'sliding-window/chapter3 sample 1', output: '8\n' },
	{ name: 'sliding-window/chapter3 sample 2', output: '10\n' },
	{ name: 'sliding-window/chapter3 sample 3', output: '12 5 7\n' },
	{ name: 'modular-arithmetic/chapter1 sample 1', output: '2 3\n2 -3\n' },
	{ name: 'modular-arithmetic/chapter1 sample 2', output: '2\n' },
	{ name: 'modular-arithmetic/chapter1 sample 3', output: '[False, False, True, True]\n' },
	{ name: 'modular-arithmetic/chapter1 sample 4', output: '4 [2, 2, 2, 1]\n' },
	{ name: 'modular-arithmetic/chapter1 sample 5', output: '7 {0: 4, 1: 2}\n' },
	{ name: 'modular-arithmetic/chapter2 sample 1', output: '5\n' },
	{ name: 'modular-arithmetic/chapter2 sample 2', output: '3\n24\n' },
	{ name: 'modular-arithmetic/chapter2 sample 3', output: '3\n6\n9\n' },
	{ name: 'modular-arithmetic/chapter2 sample 4', output: '67600\n49\n' },
	{ name: 'modular-arithmetic/chapter2 sample 5', output: '96\n' },
	{ name: 'modular-arithmetic/chapter3 sample 1', output: '4 None\n' },
	{ name: 'modular-arithmetic/chapter3 sample 2', output: '1 1\n2 4\n3 5\n4 2\n5 3\n6 6\n' },
	{ name: 'modular-arithmetic/chapter3 sample 3', output: '500000004\n666666673\n' },
	{ name: 'modular-arithmetic/chapter3 sample 4', output: '[1, 1, 2, 6, 3, 1, 6]\n' },
	{ name: 'modular-arithmetic/chapter3 sample 5', output: '60\n10\n' },
	{ name: 'modular-arithmetic/chapter4 sample 1', output: '[1, 0, 0, 0, 0, 0, 0, 1]\n' },
	{ name: 'modular-arithmetic/chapter4 sample 2', output: '10 120 120 0\n' },
	{ name: 'modular-arithmetic/chapter4 sample 3', output: '4 0 6\n' },
	{ name: 'greedy/chapter1 sample 1', output: '3 [4, 1, 1]\n2 [3, 3]\n' },
	{ name: 'greedy/chapter1 sample 2', output: '2 [(2, 2), (3, 4)]\n' },
	{ name: 'greedy/chapter1 sample 3', output: '[-170, -10, 10, 350]\n110\n' },
	{ name: 'greedy/chapter2 sample 1', output: '[[1, 2], [2, 3], [3, 4]] 1\n' },
	{ name: 'greedy/chapter2 sample 2', output: '[3, 1, 2]\n[9, 7, 8]\n' },
	{ name: 'greedy/chapter2 sample 3', output: '[0, -2, -4, -6, -3, 0]\n0 3\n' },
	{ name: 'dynamic-programming/chapter1 sample 1', output: '[1, 1, 2, 3, 5, 8, 13]\n13\n' },
	{ name: 'dynamic-programming/chapter1 sample 2', output: '[2, 7, 11, 11, 12] 12\n' },
	{ name: 'dynamic-programming/chapter1 sample 3', output: '[0, 1, 2, 1, 1, 2, 2]\n2\n' },
	{ name: 'dynamic-programming/chapter2 sample 1', output: '[1, 1, 2, 3] 3\n' },
	{ name: 'dynamic-programming/chapter2 sample 2', output: '[True, False, False, True, False, True] True\n' },
	{ name: 'dynamic-programming/chapter2 sample 3', output: '[0, 1, 0, 1, 1, 1, 2] 5\n' },
	{ name: 'dynamic-programming/chapter3 sample 1', output: '[0, 0, 3, 5, 6] 6\n' },
	{ name: 'dynamic-programming/chapter3 sample 2', output: '[True, False, False, True, False, False, True]\n[True, False, False, True, False, False, False]\n' },
	{ name: 'dynamic-programming/chapter3 sample 3', output: '2 3\n' },
	{ name: 'trees/chapter1 sample 1', output: '[[1, 2], [0, 3, 4], [0, 5], [1], [1, 6], [2], [4]]\n' },
	{ name: 'trees/chapter1 sample 2', output: '[[1, 2], [3, 4], [5], [], [6], [], []]\n' },
	{ name: 'trees/chapter1 sample 3', output: '[0, 1, 2, 3, 4, 5, 6]\n[-1, 0, 0, 1, 1, 2, 4]\n[0, 1, 1, 2, 2, 2, 3]\n' },
	{ name: 'trees/chapter1 sample 4', output: '[0, 2, 5, 1, 4, 6, 3]\n' },
	{ name: 'trees/chapter2 sample 1', output: '[7, 4, 2, 1, 2, 1, 1]\n' },
	{ name: 'trees/chapter2 sample 2', output: '[18, 10, 6, 3, 6, 2, 1]\n4\n' },
	{ name: 'trees/chapter3 sample 1', output: '[16, 4, 4, 3, 1, 6, 2]\n[11, 5, 6, 0, 2, 0, 0]\n16\n' },
	{ name: 'trees/chapter3 sample 2', output: '4 12\n6 10\n12\n' },
	{ name: 'trees/chapter3 sample 3', output: '10 12\n12\n' },
	{ name: 'trees/chapter3 sample 4', output: '[4, 3, 2, 1, 2, 1, 1]\n6\n' },
	{ name: 'trees/chapter4 sample 1', output: '[3, 1, 0, 2, 5]\n' },
	{ name: 'trees/chapter4 sample 2', output: '6 3\n5 5\n' },
	{ name: 'trees/chapter5 sample 1', output: '[0, 5, 9, 12, 14, 15]\n10 10\n' },
	{ name: 'trees/chapter5 sample 2', output: '[1, 1, 2] 4\n' },
	{ name: 'range-queries/chapter1 sample 1', output: '28 35 21\n' },
	{ name: 'range-queries/chapter1 sample 2', output: '1 [0, 0, 4]\n' },
	{ name: 'range-queries/chapter1 sample 3', output: '63 8\n' },
	{ name: 'range-queries/chapter2 sample 1', output: '[12, 7, 5, 2, 5, 1, 4]\n[17, 7, 10, 2, 5, 6, 4]\n' },
	{ name: 'range-queries/chapter2 sample 2', output: '22 22\n' },
	{ name: 'range-queries/chapter2 sample 3', output: '6 4\n' },
	{ name: 'range-queries/chapter3 sample 1', output: '4 4 4\n' },
	{ name: 'range-queries/chapter3 sample 2', output: '2 0\n' },
	{ name: 'range-queries/chapter3 sample 3', output: '[3, 1, 4, 0]\n' },
	{ name: 'graphs/chapter1 sample 1', output: '[[1, 2], [0, 2, 3], [0, 1], [1, 4], [3]]\n[2, 3, 2, 2, 1]\n' },
	{ name: 'graphs/chapter1 sample 2', output: '[0, 1, 2, 3, 4]\n[0, 1, 1, 2, 3]\n' },
	{ name: 'graphs/chapter1 sample 3', output: '[[0, 1, 2], [1, 2, -1], [-1, 3, 4]]\n' },
	{ name: 'graphs/chapter2 sample 1', output: '3 [0, 0, 0, 1, 1, 2]\n' },
	{ name: 'graphs/chapter2 sample 2', output: 'False\nTrue\n' },
	{ name: 'graphs/chapter2 sample 3', output: 'False\nTrue\n' },
	{ name: 'graphs/chapter3 sample 1', output: '[0, 1, 2, 3]\n[]\n' },
	{ name: 'graphs/chapter3 sample 2', output: '[2, 4, 5, 6]\n' },
	{ name: 'graphs/chapter3 sample 3', output: 'True\nFalse\n' },
	{ name: 'kruskal-mst/chapter1 sample 1', output: 'True True True False\n[0, 0, 0, 3, 3, 5]\nTrue False\n' },
	{ name: 'kruskal-mst/chapter1 sample 2', output: 'до find(4): [0, 0, 1, 2, 3]\nкорень: 0 после find(4): [0, 0, 0, 0, 0]\n' },
	{ name: 'kruskal-mst/chapter2 sample 1', output: 'вес MST: 8\nрёбра: [(0, 2, 1), (1, 2, 2), (2, 3, 2), (1, 4, 3)]\n' },
	{ name: 'olympiad-number-theory/chapter1 sample 1', output: 'n = 10**16 - 1 | float: 100000000 isqrt: 99999999\nsq = (2**53 + 1)**2 | float: False isqrt: True\n' },
	{ name: 'olympiad-number-theory/chapter1 sample 2', output: 'gcd: 6 math.gcd: 6\nlcm: 144 math.lcm: 144\n' },
	{ name: 'olympiad-number-theory/chapter1 sample 3', output: '84 -> [2, 2, 3, 7]\n26 -> [2, 13]\n97 -> [97]\n' },
	{ name: 'olympiad-number-theory/chapter2 sample 1', output: '[2, 3, 5, 7, 11, 13, 17, 19]\n' },
	{ name: 'olympiad-number-theory/chapter2 sample 2', output: 'spf[12]: 2 84 -> [2, 2, 3, 7] 99 -> [3, 3, 11]\n' },
	{ name: 'olympiad-number-theory/chapter2 sample 3', output: 'путь 0 -> 4: 1\n' },
	{ name: 'olympiad-number-theory/chapter3 sample 1', output: 'phi(1) = 1\nphi(6) = 2\nphi(8) = 4\nphi(9) = 6\nphi(12) = 4\nphi(36) = 12\n' },
	{ name: 'olympiad-number-theory/chapter3 sample 2', output: '[1, 1, 2, 2, 4, 2, 6, 4, 6, 4, 10, 4]\n' },
	{ name: 'olympiad-number-theory/chapter3 sample 3', output: 'gcd(a, b) == 1 при N=3: 4\ngcd(a, b) == 2 при N=5: 2\n' },
	{ name: 'olympiad-mod-comb/chapter1 sample 1', output: '[5, 6, 1] -> key: (1, 3)\n[2, 3, 5] -> key: (1, 3)\n[1, 2, 5] -> key: (1, 4)\n[4] -> key: ()\npairs: 1\n' },
	{ name: 'olympiad-mod-comb/chapter1 sample 2', output: '3 13 1000 -> my: 323 pow: 323\n2 10 1000 -> my: 24 pow: 24\n5 0 1 -> my: 0 pow: 0\n7 1000000000000000000 1000000007 -> my: 259616729 pow: 259616729\n' },
	{ name: 'olympiad-mod-comb/chapter1 sample 3', output: 'p=7: invs=[1, 4, 5, 2, 3, 6], all_ok=True\np=11: invs=[1, 6, 4, 3, 9, 2, 8, 7, 5, 10], all_ok=True\n' },
	{ name: 'olympiad-mod-comb/chapter2 sample 1', output: 'C(4, 2) = 6 C(6, 3) = 20 C(5, 7) = 0\n' },
	{ name: 'olympiad-mod-comb/chapter2 sample 2', output: 'brute: 15 formula: 15\nwith mins: 3 formula: 3\n' },
	{ name: 'olympiad-mod-comb/chapter2 sample 3', output: 'aabbc -> 2\naabb -> 2\nabc -> 0\naaabbbccc -> 0\n' },
	{ name: 'olympiad-mod-comb/chapter3 sample 1', output: 'bad: 74 good: 26\n' },
	{ name: 'olympiad-mod-comb/chapter3 sample 2', output: 'ie: 5 brute: 5\n' },
	{ name: 'olympiad-mod-comb/chapter3 sample 3', output: 'ie: 1 brute: 1\n' },
	{ name: 'olympiad-prefixes-search/chapter1 sample 1', output: 'all: 21 sub: 11 col1: 7\n' },
	{ name: 'olympiad-prefixes-search/chapter1 sample 2', output: 'equal -> float: False int: False\nabove -> float: False int: True\n' },
	{ name: 'olympiad-prefixes-search/chapter1 sample 3', output: 'x=0: fast=11, brute=11\nx=5: fast=6, brute=6\nx=10: fast=19, brute=19\n' },
	{ name: 'olympiad-prefixes-search/chapter2 sample 1', output: 'fast: 6 best: 2 brute: 6\n' },
	{ name: 'olympiad-prefixes-search/chapter2 sample 2', output: 'union_len: 7 max_overlap: 2\n' },
	{ name: 'olympiad-prefixes-search/chapter2 sample 3', output: 'fast: 8 brute: 8\n' },
	{ name: 'olympiad-prefixes-search/chapter3 sample 1', output: 'min cap: 6 ok(lo-1): False\n' },
	{ name: 'olympiad-prefixes-search/chapter3 sample 2', output: 'merge: 6 brute: 6\n' },
	{ name: 'olympiad-prefixes-search/chapter3 sample 3', output: 'b: [0, 1, -1, 2, 1] inv: 3 brute: 3\n' },
	{ name: 'olympiad-stack-matrix/chapter1 sample 1', output: 'left: [-1, -1, 1, 1, 3, -1] ok: True\nright: [1, 5, 3, 5, 5, 6] ok: True\n' },
	{ name: 'olympiad-stack-matrix/chapter1 sample 2', output: 'fast: [6, 3, 3, 2, 2, 1] ok: True\n' },
	{ name: 'olympiad-stack-matrix/chapter1 sample 3', output: 'area: 10 ok: True\n' },
	{ name: 'olympiad-stack-matrix/chapter2 sample 1', output: 'pref: [0, -1, 0, 1, 0, 1, 0, -1]\ntotal_ok: False\n[1..6] ok: True\n[0..1] ok: False\n' },
	{ name: 'olympiad-stack-matrix/chapter2 sample 2', output: ')(()()) -> 4 ok: True\n((())) -> 3 ok: True\n()()() -> 6 ok: True\n)( -> 0 ok: True\n' },
	{ name: 'olympiad-stack-matrix/chapter2 sample 3', output: '[2, 2, 1, 3, 1, 3] -> True\n[2, 1, 1, 3, 2, 3] -> False\n[2, 1, 3, 2, 1] -> False\n' },
	{ name: 'olympiad-stack-matrix/chapter3 sample 1', output: 'max_submatrix: 11 ok: True\n' },
	{ name: 'olympiad-stack-matrix/chapter3 sample 2', output: 'max_ones_rect: 6\n' },
	{ name: 'olympiad-stack-matrix/chapter3 sample 3', output: 'count: 6 ok: True\n' },
	{ name: 'olympiad-greedy-constructive/chapter1 sample 1', output: 'coins(6): [4, 1, 1]\nintervals: 3\n' },
	{ name: 'olympiad-greedy-constructive/chapter1 sample 2', output: 'sorted_cost: 2 best_any: 2\n' },
	{ name: 'olympiad-greedy-constructive/chapter1 sample 3', output: "aabbccdd -> (3, 'dddbccdd')\naaaaaa -> (3, 'cddaaa')\nabcd -> (-1, ':(')\n" },
	{ name: 'olympiad-greedy-constructive/chapter2 sample 1', output: "dcba -> None ok: True\nabbbbc -> None ok: True\ncabaa -> ('c', 'a', 'baa') ok: True\nabac -> ('ab', 'a', 'c') ok: True\naaab -> ('a', 'a', 'ab') ok: True\n" },
	{ name: 'olympiad-greedy-constructive/chapter2 sample 2', output: 'm1: (1, 1, 2, 2)\nm2: (1, 1, 1, 1)\nm3: None\n' },
	{ name: 'olympiad-greedy-constructive/chapter2 sample 3', output: 'rows: [7, 7, 7]\ncols: [7, 7, 7]\n' },
	{ name: 'olympiad-greedy-constructive/chapter3 sample 1', output: '[1, 0, 1, 0] -> 2\n[1, 1, 0, 1] -> -1\n[0, 0, 0] -> 0\n[1, 0, 0, 1] -> 3\n' },
	{ name: 'olympiad-greedy-constructive/chapter3 sample 2', output: 'abccba fast: 0 bfs: 0 ok: True\nabcabc fast: 1 bfs: 1 ok: True\naab fast: 1 bfs: 1 ok: True\nbbacb fast: -1 bfs: -1 ok: True\nabac fast: -1 bfs: -1 ok: True\nccaba fast: 2 bfs: 2 ok: True\n' },
	{ name: 'olympiad-greedy-constructive/chapter3 sample 3', output: 'abc -> cba: 1\nabc -> bca: 2\naabc -> bcaa: 2\n' },
	{ name: 'olympiad-strings-hashing/chapter1 sample 1', output: 'base10 [1:4): 234\naba eq: True ab vs ba: False\n' },
	{ name: 'olympiad-strings-hashing/chapter1 sample 2', output: 'distinct k=2: 2 ok: True\n' },
	{ name: 'olympiad-strings-hashing/chapter1 sample 3', output: 'LCP(0, 4): 3 LCP(1, 5): 2\n' },
	{ name: 'olympiad-strings-hashing/chapter2 sample 1', output: 'ca: (1, 3) cat: (1, 1) do: (0, 1) x: (0, 0)\n' },
	{ name: 'olympiad-strings-hashing/chapter2 sample 2', output: 'S=6: max_distinct_lengths=3\nS=10: max_distinct_lengths=4\nS=100: max_distinct_lengths=13\nS=500000: max_distinct_lengths=999\n' },
	{ name: 'olympiad-strings-hashing/chapter2 sample 3', output: 'dup a: 4\nabab: 9\n' },
	{ name: 'olympiad-strings-hashing/chapter3 sample 1', output: 'abcabc -> 3\naba -> 3\naaaa -> 1\nabacaba -> 7\n' },
	{ name: 'olympiad-strings-hashing/chapter3 sample 2', output: 'edits: 3 ok: True\n' },
	{ name: 'olympiad-strings-hashing/chapter3 sample 3', output: 'best_window: 1 ok: True\n' },
	{ name: 'olympiad-graphs-dsu/chapter1 sample 1', output: 'path: [0, 1, 3, 4]\n' },
	{ name: 'olympiad-graphs-dsu/chapter1 sample 2', output: 'sizes: [3, 2, 1]\n' },
	{ name: 'olympiad-graphs-dsu/chapter1 sample 3', output: 'hops 0->3: 1\nsame node a=1: 0\n' },
	{ name: 'olympiad-graphs-dsu/chapter2 sample 1', output: '(0, 1) merged=True comps=4 max=2\n(2, 3) merged=True comps=3 max=2\n(1, 3) merged=True comps=2 max=4\n(0, 2) merged=False comps=2 max=4\n' },
	{ name: 'olympiad-graphs-dsu/chapter2 sample 2', output: '(0, 1) -> ordered=7 ok=True\n(2, 3) -> ordered=9 ok=True\n(1, 2) -> ordered=17 ok=True\n(0, 3) -> ordered=17 ok=True\n' },
	{ name: 'olympiad-graphs-dsu/chapter2 sample 3', output: 'fast: [0, 0, 4, 10] ok: True\n' },
	{ name: 'olympiad-graphs-dsu/chapter3 sample 1', output: 'connected: 6\nn=1: 0\ndisconnected: -1\n' },
	{ name: 'olympiad-graphs-dsu/chapter3 sample 2', output: 'bucket: 5 ok: True\nsame_w: 9 ok: True\n' },
	{ name: 'olympiad-graphs-dsu/chapter3 sample 3', output: 'pairs: [0, 1, 3, 6]\n' },
	{ name: 'olympiad-trees/chapter1 sample 1', output: 'sub: [5, 3, 1, 1, 1] depth: [0, 1, 1, 2, 2]\n' },
	{ name: 'olympiad-trees/chapter1 sample 2', output: 'max_path: 10\nall_neg: -2\n' },
	{ name: 'olympiad-trees/chapter1 sample 3', output: 'abc: True\ncba: True\nbad: False\n' },
	{ name: 'olympiad-trees/chapter2 sample 1', output: 'tin: [0, 1, 4, 2, 3] tout: [4, 3, 4, 2, 3]\n' },
	{ name: 'olympiad-trees/chapter2 sample 2', output: 'vals: [0, 1, 1, 2, 2, 1, 1, 0]\n' },
	{ name: 'olympiad-trees/chapter2 sample 3', output: 'disjoint: 1\n' },
	{ name: 'olympiad-trees/chapter3 sample 1', output: 'chain5: [2]\nchain6: [2, 3]\n' },
	{ name: 'olympiad-trees/chapter3 sample 2', output: 'pairs_k2: 4\n' },
	{ name: 'olympiad-trees/chapter3 sample 3', output: 'best: [6, 5, 2]\n' },
	{ name: 'olympiad-range-bits/chapter1 sample 1', output: '[12, 15]: fast=12 brute=12 ok=True\n[10, 12]: fast=8 brute=8 ok=True\n[5, 5]: fast=5 brute=5 ok=True\n[7, 8]: fast=0 brute=0 ok=True\n' },
	{ name: 'olympiad-range-bits/chapter1 sample 2', output: 'n=10, x=8 -> 12\nn=14, x=8 -> -1\nn=12, x=12 -> 12\nn=5, x=7 -> -1\nn=0, x=0 -> 0\n' },
	{ name: 'olympiad-range-bits/chapter1 sample 3', output: 'count: 11\n' },
	{ name: 'olympiad-range-bits/chapter2 sample 1', output: 'q(0,3): 2 q(1,5): 1\nafter: 2\n' },
	{ name: 'olympiad-range-bits/chapter2 sample 2', output: 'sums: 36 22\n' },
	{ name: 'olympiad-range-bits/chapter2 sample 3', output: 'composed: (6, 7) check x=2: 19\n' },
	{ name: 'olympiad-range-bits/chapter3 sample 1', output: 'orig: 3\nand_eq: True\nor_eq: True\nxor_eq: True\n' },
	{ name: 'olympiad-range-bits/chapter3 sample 2', output: 'tag: (1, 6) ok: True\n' },
	{ name: 'olympiad-range-bits/chapter3 sample 3', output: 'after mask=3: [4, 0, 0, 1, 0, 0, 0, 0] zeros: 4\n' },
	{ name: 'olympiad-dp/chapter1 sample 1', output: 'p[0..5]: [1, 1, 2, 3, 5, 7]\n' },
	{ name: 'olympiad-dp/chapter1 sample 2', output: 'p4[0..4]: [1, 4, 14, 40, 105]\n' },
	{ name: 'olympiad-dp/chapter1 sample 3', output: 'n=1 -> 1\nn=2 -> 2\nn=3 -> 6\nn=4 -> 1\nn=5 -> 8\nn=6 -> 2\n' },
	{ name: 'olympiad-dp/chapter2 sample 1', output: 'filtered: [(1, 5), (4, 7)]\n' },
	{ name: 'olympiad-dp/chapter2 sample 2', output: 'single: 4\n' },
	{ name: 'olympiad-dp/chapter2 sample 3', output: 'double: 4\n' },
	{ name: 'olympiad-dp/chapter3 sample 1', output: 'pareto: [(2, 3), (5, 2)]\nwith_ub: [(5, 2)]\n' },
	{ name: 'olympiad-dp/chapter3 sample 2', output: 'conv: [3, 7, 4, 4]\n' },
	{ name: 'olympiad-dp/chapter3 sample 3', output: 'rle: 1 impossible: -1\n' },
	{ name: 'starter code of a Codeforces task', output: '0\n0\n' },
];

// Each lesson sample with a run button runs through redlamp-runner, matching the browser run button.
// The test opens no page, so it needs no browser.
function extractRunnableSamples(tree: MarkdownNode): string[] {
	const blocks: string[] = [];
	const visit = (node: MarkdownNode): void => {
		if (node.type === 'code' && node.lang === 'python' && typeof node.value === 'string') {
			const metaTokens = (node.meta ?? '').split(' ');
			if (!metaTokens.includes('no-run')) blocks.push(node.value);
			return;
		}
		for (const child of node.children ?? []) visit(child);
	};
	visit(tree);
	return blocks;
}

function loadTrackSamples(dir: string, sets: ReturnType<typeof loadSetJsons>) {
	return sets.flatMap(set => set.chapters.flatMap(chapter => {
		const md = readFileSync(path.join(dir, set.slug, chapter.file), 'utf8');
		return extractRunnableSamples(parseMarkdown(md)).map((code, index) => ({
			name: `${set.slug}/chapter${chapter.number} sample ${index + 1}`,
			code,
			input: '',
		}));
	}));
}

const lessons = [
	...loadTrackSamples('content/sets', loadSetJsons()),
	...loadTrackSamples('content/topka', loadTopkaJsons()),
];
// The starter code of a Codeforces task is a function for one test, called once for each test. The placeholder returns 0.
const starter = 'def ans():\n    N = int(input())\n    a = list(map(int, input().split()))\n    # Посчитай ответ и верни его.\n    return 0\n\nt = int(input())\na = [ans() for _ in range(t)]\nfor res in a:\n    print(res)\n';
const samples = [...lessons, { name: 'starter code of a Codeforces task', code: starter, input: '2\n3\n1 2 3\n1\n5\n' }];

async function runSample(code: string, input = ''): Promise<string> {
	const response = await fetch(`${resolveRunnerUrl()}/run`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ code, spec: { mode: 'stdio' }, inputs: [input], timeoutSec: 2 }),
	});
	expect(response.status).toBe(200);
	const payload = await response.json() as {
		results: { output: string; error: { message: string; line: number | null } | null; timedOut?: boolean }[];
	};
	expect(payload.results).toHaveLength(1);
	const result = payload.results[0];
	expect(result.timedOut).toBeFalsy();
	expect(result.error).toBeNull();
	return result.output;
}

test('every reviewed sample remains runnable', () => {
	expect(samples.map(sample => sample.name).sort()).toEqual(expectedSamples.map(sample => sample.name).sort());
});

for (const sample of samples) {
	test(sample.name, async () => {
		const expected = expectedSamples.find(item => item.name === sample.name);
		expect(expected, `Add a reviewed expected output for ${sample.name}`).toBeDefined();
		expect(await runSample(sample.code, sample.input)).toBe(expected?.output);
	});
}

const countCases = [
	{
		name: 'Subsets copies each of three values into four answers', sample: 'permutations-and-combinations/chapter2 sample 1',
		replacements: [['res.append(path[:])', '_record("answers", res.append(_record("copied entries", path[:], len(path))))']],
		expected: { answers: 8, 'copied entries': 12 },
	},
	{
		name: 'Permutations checks three candidates at each of ten non-leaf calls', sample: 'permutations-and-combinations/chapter2 sample 2',
		replacements: [
			['dfs([])', '_record("calls", dfs([]))'],
			['            dfs(path)', '            _record("calls", dfs(path))'],
			['if used[i]:', 'if _record("candidate checks", used[i]):'],
			['res.append(path[:])', '_record("answers", res.append(_record("copied entries", path[:], len(path))))'],
		],
		expected: { calls: 16, 'candidate checks': 30, answers: 6, 'copied entries': 18 },
	},
	{
		name: 'Merge compares eight heads and writes nine output entries', sample: 'two-pointers/chapter3 sample 1',
		setup: `class _Output(list):
    def append(self, value):
        return _record("writes", super().append(value))
    def __iadd__(self, values):
        return _record("writes", super().__iadd__(values), len(values))
`,
		replacements: [['out = []', 'out = _Output()'], ['a[i] <= b[j]', '_record("comparisons", a[i] <= b[j])']],
		expected: { comparisons: 8, writes: 9 },
	},
	{
		name: 'Sliding Window counts failed back comparisons as well as removals', sample: 'heaps-and-queues/chapter3 sample 1',
		replacements: [
			['a[dq[-1]] <= x', '_record("back comparisons", a[dq[-1]] <= x)'],
			['dq.pop()', '_record("removals", dq.pop())'],
			['dq.append(i)', '_record("pushes", dq.append(i))'],
			['dq.popleft()', '_record("removals", dq.popleft())'],
			['res.append(a[dq[0]])', '_record("answers", res.append(a[dq[0]]))'],
		],
		expected: { pushes: 8, removals: 6, 'back comparisons': 10, answers: 6 },
	},
	{
		name: 'Stones performs three rounds after Heapify', sample: 'heaps-and-queues/chapter2 sample 3',
		replacements: [
			['heapq.heapify(h)', '_record("heapified entries", heapq.heapify(h), len(h))'],
			['heapq.heappop(h)', '_record("pops", heapq.heappop(h))'],
			['heapq.heappush(h, -(y - x))', '_record("pushes", heapq.heappush(h, -(y - x)))'],
		],
		expected: { 'heapified entries': 4, pops: 6, pushes: 3 },
	},
	{
		name: 'K-Way Merge pushes only the six successors after Heapify', sample: 'heaps-and-queues/chapter4 sample 1',
		replacements: [
			['heapq.heapify(h)', '_record("heapified entries", heapq.heapify(h), len(h))'],
			['heapq.heappop(h)', '_record("pops", heapq.heappop(h))'],
			['heapq.heappush(h, (lists[i][j + 1], i, j + 1))', '_record("pushes", heapq.heappush(h, (lists[i][j + 1], i, j + 1)))'],
			['out.append(v)', '_record("writes", out.append(v))'],
		],
		expected: { 'heapified entries': 3, pops: 9, pushes: 6, writes: 9 },
	},
];

for (const item of countCases) {
	test(item.name, async () => {
		const sample = samples.find(sample => sample.name === item.sample);
		expect(sample, item.sample).toBeDefined();
		let code = sample!.code;
		for (const [from, to] of item.replacements) {
			expect(code, `Review instrumentation for ${item.sample}`).toContain(from);
			code = code.replaceAll(from, to);
		}
		const output = await runSample(`_counts = {}
def _record(name, value, amount=1):
    _counts[name] = _counts.get(name, 0) + amount
    return value
${item.setup ?? ''}${code}
import json
print(json.dumps(_counts))`);
		const lines = output.trimEnd().split('\n');
		expect(JSON.parse(lines.pop()!)).toEqual(item.expected);
		expect(lines.join('\n') + '\n').toBe(expectedSamples.find(sample => sample.name === item.sample)?.output);
	});
}
