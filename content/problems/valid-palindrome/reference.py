class Solution:
    def isPalindrome(self, s: str) -> bool:
        t = [c.lower() for c in s if c.isalnum()]
        return t == t[::-1]


def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 1)
    t = Str(args[0], r"^[\x20-\x7e]*$")
    Need(1 <= len(t) <= 200_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, RandomText

    random = Mulberry32(seed)
    lower = "abcdefghijklmnopqrstuvwxyz"
    printable = "".join(chr(c) for c in range(32, 127))
    alnums = lower + lower.upper() + "0123456789"
    alnum_set = set(alnums)
    other = "".join(c for c in printable if c not in alnum_set)

    def char_of(chars: str) -> str:
        return chars[Between(random, 0, len(chars) - 1)]

    # Mirror letters and digits of the left half in random case, with non-alphanumeric characters between them.
    def make_input(n: int, palindrome: bool) -> list[object]:
        half = n >> 1
        left = [
            char_of(alnums if random() < 0.7 else other) for _ in range(half)
        ]
        right: list[str] = []
        for c in left:
            if c not in alnum_set:
                right.append(char_of(other))
            elif random() < 0.5:
                right.append(c.upper())
            else:
                right.append(c.lower())
        right.reverse()
        if not palindrome:
            i = Between(random, 0, len(right) - 1)
            right[i] = "b" if right[i].lower() == "a" else "a"
        middle = char_of(printable) if n % 2 != 0 else ""
        return ["".join(left) + middle + "".join(right)]

    cases: list[list[object]] = [
        [" "],
        ["a"],
        [".,"],
        ["0P"],
        ["Aa"],
        ["ab@#BA"],
        ["\\'\""],
        ["1a2"],
    ]
    for _ in range(4):
        cases.append(make_input(Between(random, 2, 60), random() < 0.5))
    cases.append([RandomText(random, Between(random, 1, 60), printable)])
    cases.append(make_input(200_000, True))
    cases.append(make_input(200_000, False))
    return Calls(cases)
