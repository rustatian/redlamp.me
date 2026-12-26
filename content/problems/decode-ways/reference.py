class Solution:
    def numDecodings(self, s: str) -> int:
        prev2, prev1 = 0, 1
        for i in range(len(s)):
            cur = 0
            if s[i] != "0":
                cur += prev1
            if i > 0 and ("10" <= s[i - 1 : i + 1] <= "26"):
                cur += prev2
            prev2, prev1 = prev1, cur
        return prev1


def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args
    args = parse_call_args(raw_input, 1)
    s = Str(args[0], r"[0-9]{1,100}")
    prev2, prev1 = 0, 1
    for i, ch in enumerate(s):
        cur = 0
        if ch != "0":
            cur += prev1
        if i > 0 and (s[i - 1] == "1" or (s[i - 1] == "2" and ch <= "6")):
            cur += prev2
        Need(cur <= 2_147_483_647)
        prev2, prev1 = prev1, cur
