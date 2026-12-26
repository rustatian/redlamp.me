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
        unique.add(Str(w, r"^[a-z]{1,10}$"))
    Int(args[1], 1, len(unique))
