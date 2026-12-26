class Solution:
    def letterCasePermutation(self, s: str) -> list[str]:
        level = ['']
        for ch in s:
            options = (ch.lower(), ch.upper()) if ch.isalpha() else (ch,)
            # каждый префикс продлеваем каждым вариантом символа ch
            level = [p + c for p in level for c in options]
        return level


def validate(raw_input: str) -> None:
    from constraints import Str, parse_call_args

    args = parse_call_args(raw_input, 1)
    Str(args[0], r"^[a-zA-Z0-9]{1,12}$")
