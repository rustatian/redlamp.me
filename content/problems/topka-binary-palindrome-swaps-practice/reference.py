class Solution:
    def minBinaryPalindromeSwaps(self, s: str) -> int:
        n = len(s)
        ones = s.count("1")
        zeros = n - ones
        if (ones & 1) and (zeros & 1):
            return -1
        m = sum(1 for i in range(n // 2) if s[i] != s[n - 1 - i])
        if n & 1:
            mid = "1" if (ones & 1) else "0"
            if s[n // 2] != mid:
                return m // 2 + 1
        return m // 2


def validate(raw_input: str) -> None:
    from constraints import Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    s = args[0]
    Need(isinstance(s, str) and 1 <= len(s) <= 200_000 and set(s) <= {"0", "1"})


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases = [
        ["0"],
        ["1"],
        ["01"],
        ["0011"],
        ["10111"],
        ["00111"],
        ["".join("1" if Between(random, 0, 1) else "0" for _ in range(51))],
        ["".join("1" if Between(random, 0, 1) else "0" for _ in range(2000))],
        ["0" * 100_000 + "1" * 100_000],
        ["0" * 99_999 + "1" * 100_000],
        ["01" * 100_000],
        ["".join("1" if Between(random, 0, 1) else "0" for _ in range(100_000))],
    ]
    return Calls(cases)
