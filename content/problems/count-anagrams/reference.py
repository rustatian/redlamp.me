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
    from constraints import LOWER, Need, Str, parse_call_args
    args = parse_call_args(raw_input, 1)
    s = args[0]
    Need(isinstance(s, str) and 1 <= len(s) <= 100_000)
    for word in s.split(" "):
        Str(word, LOWER, 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, Shuffle
    random = Mulberry32(seed)
    alphabet = "abcdefghijklmnopqrstuvwxyz"

    def word(n: int, letters_count: int) -> str:
        return "".join(alphabet[Between(random, 0, letters_count - 1)] for _ in range(n))

    def words(n: int, longest: int, letters_count: int) -> str:
        parts: list[str] = []
        size = 0
        while True:
            w = word(Between(random, 1, longest), letters_count)
            if size + len(w) + len(parts) > n:
                return " ".join(parts)
            size += len(w)
            parts.append(w)

    letters = list(alphabet)
    Shuffle(random, letters)
    return Calls([
        ["too hot"],
        ["aa"],
        ["a"],
        ["abc def"],
        ["aab bba ccc"],
        ["a" * 15 + "b" * 15],
        ["".join(letters)],
        [words(9999, 1, 26)],
        [words(10000, 10, 3)],
        [words(30000, 100, 26)],
        [word(100000, 2)],
        [word(100000, 26)],
        [" ".join(word(19999, 26) for _ in range(5))],
    ])
