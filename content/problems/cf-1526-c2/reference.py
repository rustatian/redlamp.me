def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 200_000)
    for _ in range(n):
        r.Signed(-1_000_000_000, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32

    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    out = [
        "1\n0\n",
        "1\n-1000000000\n",
        "1\n1000000000\n",
        "2\n-1 1\n",
        "2\n1 -1\n",
        "5\n-1 -2 -3 -4 -5\n",
        "3\n1000000000 -1000000000 -1000000000\n",
    ]
    for _ in range(4):
        out.append(block(List(random, Between(random, 2, 60), -20, 20)))
    # Repeating 2, -2, -2 drops one potion in each three so scanning for the worst potion reads about 4 * 10^9 values.
    out.extend([
        block(List(random, 200_000, -1_000_000_000, 1_000_000_000)),
        block([2 if i % 3 == 0 else -2 for i in range(200_000)]),
    ])
    return out


if __name__ == "__main__":
    import sys
    import heapq

    data = sys.stdin.buffer.read().split()
    n = int(data[0])
    h = []
    health = 0
    for i in range(1, n + 1):
        x = int(data[i])
        health += x
        heapq.heappush(h, x)
        if health < 0:
            # наименьшее число Heap не больше x, поэтому одного удаления хватает
            health -= heapq.heappop(h)
    print(len(h))
