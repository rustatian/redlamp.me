def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    for _ in range(r.Int(1, 10_000)):
        n = int(r.Word(r"[1-9][0-9]{0,16}"))
        Need(n <= 10_000_000_000_000_000)
    r.End()


if __name__ == "__main__":
    import sys

    read = sys.stdin.readline
    t = int(read())
    answers = []

    for _ in range(t):
        n = int(read())
        total = 2 * n - n.bit_count()
        answers.append(str(total))

    print("\n".join(answers))
