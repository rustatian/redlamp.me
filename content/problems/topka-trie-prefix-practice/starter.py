class Trie:
    def __init__(self) -> None:
        self.children: list[dict[str, int]] = [{}]
        self.end_cnt = [0]
        self.pref_cnt = [0]

    def insert_word(self, word: str) -> None:
        # TODO: добавь word в Trie и обнови self.pref_cnt и self.end_cnt.
        pass

    def query_counts(self, q: str) -> list[int]:
        # TODO: верни [end_cnt, pref_cnt] для строки q или [0, 0].
        pass


class Solution:
    def triePrefixQueries(self, words: list[str], queries: list[str]) -> list[list[int]]:
        trie = Trie()
        for w in words:
            trie.insert_word(w)
        return [trie.query_counts(q) for q in queries]
