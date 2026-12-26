def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        r.Int(1, n)
        s = r.Word(r"^[WB]+$")
        total += n
        Need(len(s) == n and total <= 200_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Mulberry32, Tests

    random = Mulberry32(seed)

    def stripe(n: int, k: int, white_prob: float) -> str:
        cells = "".join("W" if random() < white_prob else "B" for _ in range(n))
        return f"{n} {k}\n{cells}\n"

    # All cells are W except one B.
    white = ["W"] * 200_000
    white[Between(random, 0, 200_000 - 1)] = "B"
    out = [
        "1\n1 1\nW\n",
        "1\n1 1\nB\n",
        "1\n10 5\nBBBBBBBBBB\n",
        "1\n8 8\nWWWWWWWW\n",
    ]
    probs = (0.2, 0.5, 0.8)
    for _ in range(5):
        count = Between(random, 50, 200)
        blocks: list[str] = []
        for _ in range(count):
            n = Between(random, 1, 60)
            blocks.append(stripe(n, Between(random, 1, n), probs[Between(random, 0, 2)]))
        out.append(Tests(blocks))
    # Counting each window from scratch for n = 200_000 and k = 100_000 reads about 10^10 cells.
    out.extend([
        Tests([stripe(20, Between(random, 1, 20), 0.5) for _ in range(10_000)]),
        Tests([stripe(200_000, 100_000, 0.5)]),
        Tests([stripe(200_000, 200_000 - 1, 0.5)]),
        Tests([f"200000 1\n{''.join(white)}\n"]),
    ])
    return out


if __name__ == "__main__":
    import sys

    t = int(sys.stdin.readline())
    out = []
    for _ in range(t):
        n, k = map(int, sys.stdin.readline().split())
        s = sys.stdin.readline()
        # p[j] - число W среди первых j клеток
        p = [0] * (n + 1)
        for i in range(n):
            p[i + 1] = p[i] + (s[i] == "W")
        best = k
        for r in range(k, n + 1):
            # окно из клеток r - k..r - 1 содержит p[r] - p[r - k] клеток W
            best = min(best, p[r] - p[r - k])
        out.append(best)
    print("\n".join(map(str, out)))
