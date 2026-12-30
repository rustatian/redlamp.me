class Solution:
    def triePrefixQueries(self, words: list[str], queries: list[str]) -> list[list[int]]:
        children: list[dict[str, int]] = [{}]
        end_cnt = [0]
        pref_cnt = [0]

        def insert_word(word: str) -> None:
            # TODO: добавь word в Trie и обнови pref_cnt и end_cnt.
            pass

        def query_counts(q: str) -> list[int]:
            # TODO: верни [end_cnt, pref_cnt] для строки q или [0, 0].
            pass

        for w in words:
            insert_word(w)
        return [query_counts(q) for q in queries]
