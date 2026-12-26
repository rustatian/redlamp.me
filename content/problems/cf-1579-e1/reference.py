def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 1_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        total += n
        Need(total <= 200_000)
        seen = [False] * (n + 1)
        for _ in range(n):
            x = r.Int(1, n)
            Need(not seen[x])
            seen[x] = True
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Mulberry32, Permutation, Tests

    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    # Use n = 150_000 so output stays within the judge route size limit.
    # In the decreasing permutation each number moves to the front, causing about 1.1 * 10^10 shifts for list.insert(0, x).
    out = [
        "1\n1\n1\n",
        "1\n2\n1 2\n",
        "1\n2\n2 1\n",
        "1\n5\n1 2 3 4 5\n",
        "1\n5\n5 4 3 2 1\n",
        "3\n4\n3 1 2 4\n1\n1\n6\n4 6 2 5 1 3\n",
    ]
    for _ in range(4):
        count = Between(random, 1, 5)
        out.append(Tests([block(Permutation(random, Between(random, 1, 30))) for _ in range(count)]))
    out.extend([
        Tests([block(Permutation(random, 200)) for _ in range(1000)]),
        Tests([block(Permutation(random, 150_000))]),
        Tests([block([150_000 - i for i in range(150_000)])]),
    ])
    return out


if __name__ == "__main__":
    import sys
    from collections import deque

    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n = int(data[pos])
        d = deque()
        # первое число: Deque пуст, начало и конец совпадают
        d.append(int(data[pos + 1]))
        for i in range(pos + 2, pos + 1 + n):
            x = int(data[i])
            # [x, d[0], ...] или [d[0], ..., x]: первое различие x и d[0]
            if x < d[0]:
                d.appendleft(x)
            else:
                d.append(x)
        pos += 1 + n
        out.append(" ".join(map(str, d)))
    print("\n".join(out))
