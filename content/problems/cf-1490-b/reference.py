def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(3, 30_000)
        Need(n % 3 == 0)
        total += n
        Need(total <= 150_000)
        for _ in range(n):
            r.Int(0, 100)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests
    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    return [
        "4\n6\n0 2 5 5 4 8\n6\n2 0 2 1 0 0\n9\n7 1 3 4 2 10 3 9 6\n6\n0 1 2 3 4 5\n",
        Tests([block([0, 0, 0]), block([1, 1, 1]), block([2, 2, 2])]),
        Tests([block([100, 100, 99])]),
        Tests([block([100, 100, 100])]),
        Tests([block([0, 1, 2, 3, 4, 5, 6, 7, 8])]),
        Tests([block(List(random, 3 * Between(random, 1, 10), 0, 100)) for _ in range(10)]),
        Tests([block(List(random, 3 * Between(random, 1, 100), 0, 100)) for _ in range(100)]),
        Tests([block([3 * Between(random, 0, 33) + 1 for _ in range(300)])]),
        Tests([block(List(random, 15, 0, 100)) for _ in range(10000)]),
        Tests([block([3 * Between(random, 0, 33) for _ in range(30000)]) for _ in range(5)]),
        Tests([block(List(random, 30000, 0, 100)) for _ in range(5)]),
        Tests([block([3 * Between(random, 0, 32) + 2 for _ in range(30000)])]),
    ]


if __name__ == "__main__":
    import sys

    readline = sys.stdin.readline
    answers = []
    for _ in range(int(readline())):
        n = int(readline())
        parts = readline().split()
        counts = [0, 0, 0]
        for part in parts:
            counts[int(part) % 3] += 1

        target = n // 3
        x = max(0, target - counts[0], counts[2] - target)
        y = counts[0] + x - target
        z = target + x - counts[2]
        answers.append(str(x + y + z))

    print("\n".join(answers))
