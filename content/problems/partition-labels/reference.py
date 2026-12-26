class Solution:
    def partitionLabels(self, s: str) -> list[int]:
        last = {ch: i for i, ch in enumerate(s)}
        parts = []
        start = 0
        end = 0
        for i, ch in enumerate(s):
            if last[ch] > end:
                end = last[ch]
            if i == end:
                parts.append(end - start + 1)
                start = i + 1
        return parts


def validate(raw_input: str) -> None:
    from constraints import LOWER, Str, parse_call_args
    args = parse_call_args(raw_input, 1)
    Str(args[0], LOWER, 1, 500)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    alphabet = "abcdefghijklmnopqrstuvwxyz"
    inputs = Calls([
        ["a"],
        ["abcde"],
        ["aaaaa"],
        ["abacdd"],
        ["abccaddbeffe"],
        ["zyxwvutsrqponmlkjihgfedcba"],
    ])
    for length, letters in ((4, 3), (12, 6), (40, 10), (120, 20), (300, 26), (500, 26)):
        text = "".join(alphabet[Between(random, 0, letters - 1)] for _ in range(length))
        inputs.append(Call(text))
    return inputs
