class Solution:
    def wordBreak(self, s: str, wordDict: list[str]) -> bool:
        words = set(wordDict)
        max_len = max(len(w) for w in words)
        n = len(s)
        dp = [False] * (n + 1)
        dp[0] = True
        for i in range(1, n + 1):
            for length in range(1, min(max_len, i) + 1):
                if dp[i - length] and s[i - length : i] in words:
                    dp[i] = True
                    break
        return dp[n]


def validate(raw_input: str) -> None:
    from constraints import LOWER, Need, Str, parse_call_args
    args = parse_call_args(raw_input, 2)
    Str(args[0], LOWER, 1, 300)
    raw_dict = args[1]
    Need(isinstance(raw_dict, (list, tuple)) and 1 <= len(raw_dict) <= 1_000)
    words = set()
    for item in raw_dict:
        w = Str(item, LOWER, 1, 20)
        Need(w not in words)
        words.add(w)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        ["a", ["a"]],
        ["a", ["b"]],
        ["aaaaaaa", ["aaaa", "aaa"]],
        ["aaaaaaa", ["aaaa", "aa"]],
        ["a" * 150 + "b", ["a", "aa", "aaa", "aaaa", "aaaaa"]],
        ["cars", ["car", "ca", "rs"]],
    ])
    alpha = "abcd"
    for n, word_count, ok in ((8, 4, True), (20, 8, False), (60, 15, True), (150, 25, True), (300, 30, False)):
        seen: set[str] = set()
        word_dict: list[str] = []
        while len(word_dict) < word_count:
            w_len = Between(random, 2, 7)
            w = "".join(alpha[Between(random, 0, len(alpha) - 1)] for _ in range(w_len))
            if w not in seen:
                seen.add(w)
                word_dict.append(w)
        parts: list[str] = []
        total_len = 0
        while total_len < n:
            w = word_dict[Between(random, 0, len(word_dict) - 1)]
            if total_len + len(w) > n:
                break
            parts.append(w)
            total_len += len(w)
        s = "".join(parts)
        if not s:
            s = word_dict[0]
        if not ok:
            if len(s) == 300:
                s = s[:299] + "z"
            else:
                s += "z"
        inputs.append(Call(s, word_dict))
    return inputs
