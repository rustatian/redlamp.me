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
    from constraints import Need, Str, parse_call_args
    args = parse_call_args(raw_input, 2)
    Str(args[0], r"[a-z]{1,300}")
    raw_dict = args[1]
    Need(isinstance(raw_dict, (list, tuple)) and 1 <= len(raw_dict) <= 1_000)
    words = set()
    for item in raw_dict:
        w = Str(item, r"[a-z]{1,20}")
        Need(w not in words)
        words.add(w)
