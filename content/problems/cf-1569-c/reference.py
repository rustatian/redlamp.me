def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Shuffle, Tests
    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    def unique_max(n: int, top: int, k: int) -> str:
        a = [top] + [top - 1] * k + List(random, n - k - 1, 1, top - 2)
        Shuffle(random, a)
        return block(a)

    return [
        "4\n2\n1 2\n3\n5 5 5\n4\n1 3 3 7\n6\n3 4 2 1 3 3\n",
        Tests([block([7, 7])]),
        Tests([block([1, 1, 3])]),
        Tests([block([2, 2, 3])]),
        Tests([block([1_000_000_000, 999_999_999, 1, 1, 1])]),
        Tests([block([5, 4, 4, 4] + [1] * 9)]),
        Tests([block(List(random, Between(random, 2, 8), 1, 5)) for _ in range(100)]),
        Tests([block(List(random, 20, 1, 4)) for _ in range(10000)]),
        Tests([block(List(random, 100000, 1, 1_000_000_000)) for _ in range(2)]),
        Tests([unique_max(200000, 1_000_000_000, 5)]),
        Tests([block([1_000_000_000, 1_000_000_000] + List(random, 199998, 1, 1_000_000_000))]),
        Tests([unique_max(200000, 1_000_000_000, 199999)]),
    ]


if __name__ == "__main__":
    import sys

    M = 998244353
    read = sys.stdin.readline
    answers = []
    for _ in range(int(read())):
        n = int(read())
        tasks = list(map(int, read().split()))
        high = max(tasks)
        leader_step = None
        if tasks.count(high) == 1:
            leader_step = tasks.count(high - 1) + 1

        ways = 1
        for size in range(1, n + 1):
            places = size
            if size == leader_step:
                places -= 1
            ways = ways * places % M
        answers.append(str(ways))

    print("\n".join(answers))
