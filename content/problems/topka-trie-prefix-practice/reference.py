class Trie:
    def __init__(self) -> None:
        self.children: list[dict[str, int]] = [{}]
        self.end_cnt = [0]
        self.pref_cnt = [0]

    def insert_word(self, word: str) -> None:
        u = 0
        self.pref_cnt[0] += 1
        for ch in word:
            nxt = self.children[u].get(ch)
            if nxt is None:
                nxt = len(self.children)
                self.children[u][ch] = nxt
                self.children.append({})
                self.end_cnt.append(0)
                self.pref_cnt.append(0)
            u = nxt
            self.pref_cnt[u] += 1
        self.end_cnt[u] += 1

    def query_counts(self, q: str) -> list[int]:
        u = 0
        for ch in q:
            nxt = self.children[u].get(ch)
            if nxt is None:
                return [0, 0]
            u = nxt
        return [self.end_cnt[u], self.pref_cnt[u]]


class Solution:
    def triePrefixQueries(self, words: list[str], queries: list[str]) -> list[list[int]]:
        trie = Trie()
        for w in words:
            trie.insert_word(w)
        return [trie.query_counts(q) for q in queries]


def validate(raw_input: str) -> None:
    from constraints import LOWER, Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    words, queries = args[0], args[1]
    Need(isinstance(words, (list, tuple)) and 1 <= len(words) <= 100_000)
    Need(isinstance(queries, (list, tuple)) and 1 <= len(queries) <= 100_000)
    sw = 0
    for w in words:
        Str(w, LOWER, 1, 100_000)
        sw += len(w)
    sq = 0
    for q in queries:
        Str(q, LOWER, 1, 100_000)
        sq += len(q)
    Need(sw <= 100_000 and sq <= 100_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    alpha = "abcdefghijklmnopqrstuvwxyz"

    def rand_words(cnt: int, max_len: int) -> list[str]:
        return ["".join(alpha[Between(random, 0, 3)] for _ in range(Between(random, 1, max_len))) for _ in range(cnt)]

    return Calls([
        [["a"], ["a", "b"]],
        [["a", "a", "a"], ["a", "aa"]],
        [["ca", "cat", "car", "dog", "ca"], ["c", "ca", "car", "cats", "d", "z"]],
        [rand_words(200, 10), rand_words(200, 10)],
        [["a" * 5000], ["a" * 2500, "a" * 5000, "a" * 5001]],
        [["a" * i for i in range(1, 300)], ["a" * 150, "a" * 299, "a" * 300]],
        [rand_words(10_000, 8), rand_words(10_000, 8)],
        [["ab" * 20] * 1000, ["ab" * 10, "ab" * 20, "ba"]],
        [rand_words(5000, 12), rand_words(5000, 12)],
        [["z" * 10_000], ["z" * 9999, "z" * 10_000]],
    ])
