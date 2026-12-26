def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 10_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(0, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    # Generate a hero card with probability 0.5 or a bonus card up to hi.
    def deck(n: int, hi: int) -> list[int]:
        return [0 if random() < 0.5 else Between(random, 1, hi) for _ in range(n)]

    out = [
        "1\n1\n0\n",
        "1\n1\n1000000000\n",
        "1\n2\n0 5\n",
        "1\n2\n5 0\n",
        "1\n5\n0 0 0 0 0\n",
        "1\n6\n1000000000 1000000000 1000000000 0 0 0\n",
    ]
    for _ in range(4):
        count = Between(random, 1, 5)
        out.append(Tests([block(deck(Between(random, 1, 30), Between(random, 1, 1_000_000_000))) for _ in range(count)]))
    out.extend([
        Tests([block(deck(20, 1_000_000_000)) for _ in range(10_000)]),
        Tests([block(deck(200_000, 1_000_000_000))]),
        Tests([block(List(random, 100_000, 1, 1_000_000_000) + [0] * 100_000)]),
    ])
    return out


if __name__ == "__main__":
    import heapq
    import sys

    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n = int(data[pos])
        h = []  # доступные бонусы со знаком минус: -h[0] равно наибольшему бонусу
        total = 0
        for i in range(pos + 1, pos + 1 + n):
            s = int(data[i])
            if s > 0:
                heapq.heappush(h, -s)
            elif h:
                # герой берёт наибольший доступный бонус
                total += -heapq.heappop(h)
        pos += 1 + n
        out.append(str(total))
    print("\n".join(out))
