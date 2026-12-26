def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    for _ in range(r.Int(1, 650)):
        s = r.Word(r"^[a-z]{2}$")
        Need(s[0] != s[1])
    r.End()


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
