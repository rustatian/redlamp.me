class Solution:
    def countAnagrams(self, s: str) -> int:
        mod = 1_000_000_007
        numerator = 1
        denominator = 1
        length = 0
        freq = [0] * 26
        for letter in s:
            if letter == ' ':
                length = 0
                freq = [0] * 26
                continue
            length += 1
            index = ord(letter) - ord('a')
            freq[index] += 1
            numerator = numerator * length % mod
            denominator = denominator * freq[index] % mod
        return numerator * pow(denominator, mod - 2, mod) % mod


def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args
    args = parse_call_args(raw_input, 1)
    s = Str(args[0], r"[a-z]+(?: [a-z]+)*")
    Need(len(s) <= 100_000)
