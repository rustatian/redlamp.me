class Solution:
    def countConsistentStrings(self, allowed: str, words: list[str]) -> int:
        def letters(text):
            mask = 0
            for c in text:
                mask |= 1 << (ord(c) - ord("a"))
            return mask

        permitted = letters(allowed)
        count = 0
        for word in words:
            mask = letters(word)
            if (mask & permitted) == mask:
                count += 1
        return count


def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    allowed = Str(args[0], r"^[a-z]{1,26}$")
    Need(len(set(allowed)) == len(allowed))
    words = args[1]
    Need(isinstance(words, (list, tuple)) and 1 <= len(words) <= 10_000)
    for value in words:
        Str(value, r"^[a-z]{1,10}$")
