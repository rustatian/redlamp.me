class Solution:
    def numberOfSubstrings(self, s: str) -> int:
        cnt = {"a": 0, "b": 0, "c": 0}
        l = 0
        res = 0
        for ch in s:
            cnt[ch] += 1
            while cnt["a"] > 0 and cnt["b"] > 0 and cnt["c"] > 0:
                cnt[s[l]] -= 1
                l += 1
            res += l
        return res


def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 1)
    s = Str(args[0], r"^[abc]+$")
    Need(3 <= len(s) <= 50_000)
