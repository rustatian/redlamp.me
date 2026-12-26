def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        r.Int(1, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(0, 1)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Mulberry32, Tests

    random = Mulberry32(seed)

    def bits(n: int, one: float) -> list[int]:
        return [1 if random() < one else 0 for _ in range(n)]

    def binary_deque(s: int, a: list[int]) -> str:
        return f"{len(a)} {s}\n{Join(a)}\n"

    # Draw s from 1 to the count of ones plus 1 so only the top value gives -1.
    def test(n: int, one: float) -> str:
        a = bits(n, one)
        return binary_deque(Between(random, 1, a.count(1) + 1), a)

    half = bits(200_000, 0.5)
    # Place ones only in the first and last 1000 positions so the solution removes from both ends.
    ends = [0] * 200_000
    for i in range(1000):
        ends[i] = 1
        ends[200_000 - 1 - i] = 1
    out = [
        "1\n1 1\n0\n",
        "1\n1 1\n1\n",
        "1\n3 3\n1 1 1\n",
        "1\n4 2\n1 1 1 1\n",
    ]
    for _ in range(4):
        out.append(Tests([test(Between(random, 1, 40), random()) for _ in range(100)]))
    # Checking all pairs of removal counts from both ends takes about 2 * 10^10 pairs.
    out.extend([
        Tests([binary_deque(half.count(1) // 2, half)]),
        Tests([binary_deque(1, [1] * 200_000)]),
        Tests([test(20, 0.5) for _ in range(10_000)]),
        Tests([binary_deque(1000, ends)]),
    ])
    return out


if __name__ == "__main__":
    import sys
    from bisect import bisect_right

    t = int(sys.stdin.readline())
    out = []
    for _ in range(t):
        n, s = map(int, sys.stdin.readline().split())
        a = list(map(int, sys.stdin.readline().split()))
        # p[j] - сумма первых j чисел
        p = [0] * (n + 1)
        for i in range(n):
            p[i + 1] = p[i] + a[i]
        best = 0
        for l in range(n):
            # самое правое место e с p[e] <= p[l] + s: окно a[l..e - 1]
            e = bisect_right(p, p[l] + s) - 1
            if p[e] - p[l] == s:
                best = max(best, e - l)
        out.append(n - best if best else -1)
    print("\n".join(map(str, out)))
