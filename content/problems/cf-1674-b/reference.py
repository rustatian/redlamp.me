def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 650)):
        s = r.Word("abcdefghijklmnopqrstuvwxyz", 2, 2)
        Need(s[0] != s[1])
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32, Repeat, Shuffle

    random = Mulberry32(seed)
    alphabet = "abcdefghijklmnopqrstuvwxyz"
    words = [a + b for a in alphabet for b in alphabet if b != a]

    def cases(items: list[str]) -> str:
        return Lines([str(len(items)), *items])

    def word() -> str:
        return words[Between(random, 0, 649)]

    return [
        "1\nab\n",
        "1\nzy\n",
        "1\naz\n",
        "1\nba\n",
        "1\nza\n",
        "2\nyz\nmn\n",
        *Repeat(6, lambda: cases(Repeat(Between(random, 2, 30), word))),
        cases(Shuffle(random, list(words))),
        cases(Repeat(650, word)),
    ]


if __name__ == "__main__":
    import sys

    letters = "abcdefghijklmnopqrstuvwxyz"
    index = {}
    for x in letters:
        for y in letters:
            if x != y:
                index[x + y] = len(index) + 1  # слова идут в порядке словаря
    t = int(sys.stdin.readline())
    out = []
    for _ in range(t):
        out.append(index[sys.stdin.readline().strip()])
    print("\n".join(map(str, out)))
