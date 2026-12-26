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
