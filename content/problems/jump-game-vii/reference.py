class Solution:
    def canReach(self, s: str, minJump: int, maxJump: int) -> bool:
        n = len(s)
        dp = [False] * n
        dp[0] = True
        window = 0
        for i in range(1, n):
            if i >= minJump and dp[i - minJump]:
                window += 1
            if i > maxJump and dp[i - maxJump - 1]:
                window -= 1
            dp[i] = s[i] == "0" and window > 0
        return dp[-1]


def validate(raw_input: str) -> None:
    from constraints import Int, Need, Str, parse_call_args
    args = parse_call_args(raw_input, 3)
    s = Str(args[0], r"[01]+")
    Need(2 <= len(s) <= 100_000 and s[0] == "0")
    min_jump = Int(args[1], 1, len(s) - 1)
    Int(args[2], min_jump, len(s) - 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        ["00", 1, 1],
        ["01", 1, 1],
        ["011010", 2, 3],
        ["01101110", 2, 3],
        ["0" + "0" * 5000, 2, 2500],
        ["0" + "1" * 10 + "0", 5, 9],
    ])
    for n, lo, hi in ((10, 2, 4), (30, 3, 7), (200, 5, 15), (2000, 10, 40), (20000, 50, 500)):
        buf = ["0"] * n
        for i in range(1, n - 1):
            if Between(random, 0, 2) == 0:
                buf[i] = "1"
        inputs.append(Call("".join(buf), lo, hi))
    return inputs
