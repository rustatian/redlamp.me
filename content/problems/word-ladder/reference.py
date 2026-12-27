from collections import defaultdict, deque


class Solution:
    def ladderLength(self, beginWord: str, endWord: str, wordList: list[str]) -> int:
        if endWord not in wordList:
            return 0

        word_len = len(beginWord)
        buckets: dict[str, list[str]] = defaultdict(list)
        for word in wordList:
            for i in range(word_len):
                buckets[word[:i] + "*" + word[i + 1 :]].append(word)

        seen = {beginWord}
        q = deque([(beginWord, 1)])
        while q:
            word, steps = q.popleft()
            for i in range(word_len):
                pat = word[:i] + "*" + word[i + 1 :]
                neighbors = buckets.get(pat)
                if not neighbors:
                    continue
                for nxt in neighbors:
                    if nxt == endWord:
                        return steps + 1
                    if nxt not in seen:
                        seen.add(nxt)
                        q.append((nxt, steps + 1))
                neighbors.clear()

        return 0


def validate(raw_input: str) -> None:
    from constraints import LOWER, Need, Str, parse_call_args

    args = parse_call_args(raw_input, 3)
    begin_word = Str(args[0], LOWER, 1, 10)
    length = len(begin_word)
    end_word = Str(args[1], LOWER, length, length)
    Need(begin_word != end_word)
    words = args[2]
    Need(isinstance(words, (list, tuple)) and 1 <= len(words) <= 5000)
    seen: set[str] = set()
    for item in words:
        w = Str(item, LOWER, length, length)
        Need(w not in seen)
        seen.add(w)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Shuffle

    random = Mulberry32(seed)
    alpha = "abcdefghijklmnopqrstuvwxyz"

    def encode_base(idx: int, length: int, base: int) -> str:
        chars = []
        v = idx
        for _ in range(length):
            chars.append(alpha[v % base])
            v //= base
        return "".join(reversed(chars))

    # Build a long Gray-code-like single-letter chain of length 200.
    chain_len = 200
    cur = list("aaaaaaaaaa")
    chain_words: list[str] = []
    used_chain = {"".join(cur)}
    begin_chain = "".join(cur)
    for step in range(chain_len):
        pos = step % 10
        for offset in range(1, 26):
            ch = alpha[(ord(cur[pos]) - ord("a") + offset) % 26]
            cand = "".join(cur[:pos]) + ch + "".join(cur[pos + 1 :])
            if cand not in used_chain:
                cur[pos] = ch
                used_chain.add(cand)
                chain_words.append(cand)
                break
    end_chain = chain_words[-1]
    Shuffle(random, chain_words)

    # Dense 4-letter cube of 5000 unique words (base 9: 9^4 = 6561).
    dense_pool = [encode_base(i, 4, 9) for i in range(5001)]
    Shuffle(random, dense_pool)
    dense_begin = dense_pool[0]
    dense_list = dense_pool[1:]
    dense_end = dense_list[-1]

    # Max-length 10-letter stress test with 5000 words where a path exists.
    stress_words: list[str] = []
    stress_seen: set[str] = set()
    s_cur = list("bbbbbbbbbb")
    stress_begin = "".join(s_cur)
    stress_seen.add(stress_begin)
    for i in range(10):
        s_cur[i] = "c"
        w = "".join(s_cur)
        stress_seen.add(w)
        stress_words.append(w)
    stress_end = stress_words[-1]
    while len(stress_words) < 5000:
        w = "".join(alpha[Between(random, 0, 3)] for _ in range(10))
        if w not in stress_seen:
            stress_seen.add(w)
            stress_words.append(w)
    Shuffle(random, stress_words)

    # Disconnected stress test: endWord is in wordList but unreachable.
    disc_words = [encode_base(i, 5, 6) for i in range(1000)]
    disc_begin = "aaaaa"
    disc_end = "zzzzz"
    disc_list = [w for w in disc_words if w != disc_begin and w != disc_end][:999] + [disc_end]
    Shuffle(random, disc_list)

    # Random small/medium cases.
    def small_case(length: int, alphabet_size: int, count: int) -> list[object]:
        pool: set[str] = set()
        while len(pool) < count + 1:
            pool.add("".join(alpha[Between(random, 0, alphabet_size - 1)] for _ in range(length)))
        items = sorted(pool)
        Shuffle(random, items)
        return [items[0], items[1], items[1:]]

    cases = [
        ["a", "z", ["z"]],
        ["ab", "cd", ["ad", "cd"]],
        ["ab", "cd", ["ef", "cd"]],
        ["qa", "sq", ["si", "go", "se", "cm", "so", "ph", "mt", "db", "mb", "sb", "kr", "ln", "tm", "le", "av", "sm", "ar", "ci", "ca", "br", "ti", "ba", "to", "ra", "fa", "yo", "ow", "sn", "ya", "cr", "po", "fe", "ho", "ma", "re", "or", "rn", "au", "ur", "rh", "sr", "tc", "lt", "lo", "as", "fr", "nb", "yb", "if", "pb", "ge", "th", "pm", "rb", "sh", "co", "ga", "li", "ha", "hz", "no", "bi", "di", "hi", "qa", "pi", "os", "uh", "wm", "an", "me", "mo", "na", "la", "st", "er", "sc", "ne", "mn", "mi", "am", "ex", "pt", "io", "be", "fm", "ta", "tb", "ni", "mr", "pa", "he", "lr", "sq", "ye"]],
        small_case(3, 4, 25),
        small_case(4, 3, 50),
        small_case(5, 3, 120),
        [begin_chain, end_chain, chain_words],
        [disc_begin, disc_end, disc_list],
        [dense_begin, dense_end, dense_list],
        [stress_begin, stress_end, stress_words],
    ]
    return Calls(cases)
