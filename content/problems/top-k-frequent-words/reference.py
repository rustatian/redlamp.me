import heapq
from collections import Counter


class Solution:
    def topKFrequent(self, words: list[str], k: int) -> list[str]:
        cnt = Counter(words)
        h = []  # Max-Heap: в h[0] худшая из выбранных пар
        for w, c in cnt.items():
            p = (-c, w)
            if len(h) < k:
                heapq.heappush_max(h, p)
            elif p < h[0]:
                heapq.heapreplace_max(h, p)  # p лучше худшей пары
        h.sort()
        return [w for c, w in h]


def validate(raw_input: str) -> None:
    from constraints import Int, Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    words = args[0]
    Need(isinstance(words, (list, tuple)) and 1 <= len(words) <= 500)
    unique: set[str] = set()
    for w in words:
        unique.add(Str(w, "abcdefghijklmnopqrstuvwxyz", 1, 10))
    Int(args[1], 1, len(unique))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, RandomText

    random = Mulberry32(seed)

    def word() -> str:
        return RandomText(random, Between(random, 1, 10), "abcdefghijklmnopqrstuvwxyz")

    def words(n: int, size: int) -> list[object]:
        vocabulary = [word() for _ in range(size)]
        picked = [vocabulary[Between(random, 0, size - 1)] for _ in range(n)]
        return [picked, Between(random, 1, len(set(picked)))]

    cases: list[list[object]] = [
        [["a"], 1],
        [["abcdefghij"], 1],
        [["b", "a"], 2],
        [["a", "aa", "a", "aa", "b"], 2],
        [["z", "y", "x", "y"], 3],
        [["word"] * 500, 1],
    ]
    for _ in range(4):
        cases.append(words(Between(random, 2, 60), Between(random, 1, 15)))
    cases.extend([
        words(500, 50),
        words(500, 500),
    ])
    return Calls(cases)
