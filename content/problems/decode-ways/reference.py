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
    from constraints import DIGITS, Need, Str, parse_call_args
    args = parse_call_args(raw_input, 1)
    s = Str(args[0], DIGITS, 1, 100)
    prev2, prev1 = 0, 1
    for i, ch in enumerate(s):
        cur = 0
        if ch != "0":
            cur += prev1
        if i > 0 and (s[i - 1] == "1" or (s[i - 1] == "2" and ch <= "6")):
            cur += prev2
        Need(cur <= 2_147_483_647)
        prev2, prev1 = prev1, cur


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        ["0"],
        ["6"],
        ["10"],
        ["27"],
        ["100"],
        ["2101"],
        ["1" * 40],
    ])
    for n in (4, 10, 20, 40, 80):
        buf: list[str] = []
        for i in range(n):
            # Build 4-character blocks [7..9][1..2][3..6][3..9] so total ways stay below 2^31 - 1.
            rem = i % 4
            if rem == 0:
                buf.append(chr(ord("7") + Between(random, 0, 2)))
            elif rem == 1:
                buf.append(chr(ord("1") + Between(random, 0, 1)))
            elif rem == 2:
                buf.append(chr(ord("3") + Between(random, 0, 3)))
            else:
                buf.append(chr(ord("3") + Between(random, 0, 6)))
        inputs.append(Call("".join(buf)))
    return inputs
