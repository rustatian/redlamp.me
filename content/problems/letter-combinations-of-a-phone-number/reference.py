KEYS = {'2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl',
        '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz'}


class Solution:
    def letterCombinations(self, digits: str) -> list[str]:
        level = ['']
        for d in digits:
            # каждый префикс продлеваем каждой буквой кнопки d
            level = [p + ch for p in level for ch in KEYS[d]]
        return level


def validate(raw_input: str) -> None:
    from constraints import Str, parse_call_args

    args = parse_call_args(raw_input, 1)
    Str(args[0], "23456789", 1, 4)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32, RandomText, Repeat

    random = Mulberry32(seed)
    return [
        Call("2"),
        Call("7"),
        Call("9"),
        Call("22"),
        Call("79"),
        *Repeat(
            6,
            lambda: Call(RandomText(random, Between(random, 2, 3), "23456789")),
        ),
        Call(RandomText(random, 4, "23456789")),
        Call(RandomText(random, 4, "79")),
    ]
