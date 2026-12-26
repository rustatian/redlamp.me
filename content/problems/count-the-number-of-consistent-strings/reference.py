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


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, From, Mulberry32, RandomText

    random = Mulberry32(seed)
    alphabet = "abcdefghijklmnopqrstuvwxyz"
    inputs = Calls(
        [
            ["z", ["z"]],
            ["a", ["b"]],
            ["za", ["az", "za", "zzz", "zazb"]],
            ["a", ["a", "a", "aaaaaaaaaa"]],
            [alphabet, ["z", "az", "redlamp"]],
        ]
    )
    for n in (2, 5, 10, 30, 100, 10_000):
        allowed = alphabet[: Between(random, 1, 25)]
        words = From(
            n,
            lambda i, allow=allowed: RandomText(random, 10, allow)
            if i % 2 == 0
            else RandomText(random, Between(random, 1, 10), alphabet),
        )
        inputs.append(Call(allowed, words))
    return inputs
