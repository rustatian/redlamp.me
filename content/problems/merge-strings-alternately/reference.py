class Solution:
    def mergeAlternately(self, word1: str, word2: str) -> str:
        n, m = len(word1), len(word2)
        out = []
        i = j = 0
        while i < n or j < m:
            if i < n:
                out.append(word1[i])
                i += 1
            if j < m:
                out.append(word2[j])  # в одном шаге буква word2 идёт после буквы word1
                j += 1
        return "".join(out)


def validate(raw_input: str) -> None:
    from constraints import Need, Str, parse_call_args

    args = parse_call_args(raw_input, 2)
    a = Str(args[0], r"^[a-z]*$")
    Need(1 <= len(a) <= 100)
    b = Str(args[1], r"^[a-z]*$")
    Need(1 <= len(b) <= 100)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32, RandomText

    random = Mulberry32(seed)
    lower = "abcdefghijklmnopqrstuvwxyz"
    cases: list[list[object]] = [
        ["a", "b"],
        ["a", "bcdef"],
        ["abcde", "f"],
        ["ab", "ab"],
        ["a" * 100, "b"],
        ["x", "y" * 100],
    ]
    for _ in range(4):
        cases.append(
            [
                RandomText(random, Between(random, 1, 30), lower),
                RandomText(random, Between(random, 1, 30), lower),
            ]
        )
    cases.append([RandomText(random, 100, lower), RandomText(random, 100, lower)])
    cases.append([RandomText(random, 100, lower), RandomText(random, 100, lower)])
    return Calls(cases)
