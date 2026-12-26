def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    n = r.Int(1, 100)
    for _ in range(n):
        line = r.Word(r"^[.C]+$")
        Need(len(line) == n)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Lines, Mulberry32, Repeat

    random = Mulberry32(seed)

    # Build an n x n cake where each cell holds a chocolate with probability p.
    def cake(n: int, p: float) -> str:
        return Lines(
            [
                str(n),
                *Repeat(
                    n,
                    lambda: "".join(
                        Repeat(n, lambda: "C" if random() < p else ".")
                    ),
                ),
            ]
        )

    return [
        "1\n.\n",
        "1\nC\n",
        "2\nCC\nCC\n",
        "3\n...\n...\n...\n",
        "4\nCCCC\n....\n....\n....\n",
        "4\nC...\n.C..\n..C.\n...C\n",
        *Repeat(6, lambda: cake(Between(random, 2, 30), random())),
        cake(100, 1.0),
        cake(100, random()),
    ]


if __name__ == "__main__":
    n = int(input())
    rows = [0] * n  # rows[i]: шоколадки в строке i
    cols = [0] * n  # cols[j]: шоколадки в столбце j
    for i in range(n):
        line = input()
        for j in range(n):
            if line[j] == "C":
                rows[i] += 1
                cols[j] += 1
    pairs = 0
    for k in rows + cols:
        pairs += k * (k - 1) // 2  # C(k, 2) пар в одном ряду
    print(pairs)
