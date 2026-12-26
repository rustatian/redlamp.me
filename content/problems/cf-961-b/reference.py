def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    r.Int(1, n)
    for _ in range(n):
        r.Int(1, 10_000)
    for _ in range(n):
        r.Int(0, 1)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)

    def bits(n: int, one: float) -> list[int]:
        return [1 if random() < one else 0 for _ in range(n)]

    def lecture(k: int, a: list[int], t: list[int]) -> str:
        return f"{len(a)} {k}\n{Join(a)}\n{Join(t)}\n"

    # Set t = 1 everywhere except one block of 30_000 sleep minutes.
    sleep_block = [1] * 100_000
    at = Between(random, 0, 100_000 - 30_000)
    for i in range(at, at + 30_000):
        sleep_block[i] = 0
    out = [
        "1 1\n1\n1\n",
        "1 1\n7\n0\n",
        lecture(5, List(random, 5, 1, 10_000), [0] * 5),
        lecture(1, List(random, 5, 1, 10_000), [1] * 5),
    ]
    for _ in range(4):
        n = Between(random, 50, 2000)
        out.append(lecture(Between(random, 1, n), List(random, n, 1, 10_000), bits(n, 0.5)))
    # Recomputing each window of 50_000 minutes takes 2.5 * 10^9 additions.
    out.extend([
        lecture(50_000, List(random, 100_000, 1, 10_000), bits(100_000, 0.5)),
        lecture(1, List(random, 100_000, 1, 10_000), bits(100_000, 0.5)),
        lecture(100_000, List(random, 100_000, 1, 10_000), bits(100_000, 0.5)),
        lecture(30_000, List(random, 100_000, 1, 10_000), sleep_block),
    ])
    return out


if __name__ == "__main__":
    import sys

    n, k = map(int, sys.stdin.readline().split())
    a = list(map(int, sys.stdin.readline().split()))
    t = list(map(int, sys.stdin.readline().split()))
    # base - теоремы минут с t = 1, p[j] - теоремы минут сна среди первых j минут
    base = 0
    p = [0] * (n + 1)
    for i in range(n):
        if t[i] == 1:
            base += a[i]
            p[i + 1] = p[i]
        else:
            p[i + 1] = p[i] + a[i]
    best = 0
    for r in range(k, n + 1):
        # окно из минут r - k..r - 1 даёт p[r] - p[r - k]
        best = max(best, p[r] - p[r - k])
    print(base + best)
