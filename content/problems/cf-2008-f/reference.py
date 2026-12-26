def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 200_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(0, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Shuffle, Tests
    random = Mulberry32(seed)

    def block(a: list[int]) -> str:
        return f"{len(a)}\n{Join(a)}\n"

    def half_zeros() -> str:
        a = [0] * 500 + List(random, 500, 1, 1_000_000_000)
        Shuffle(random, a)
        return block(a)

    return [
        "3\n3\n3 2 3\n4\n2 2 2 4\n5\n1 2 3 4 5\n",
        Tests([block([0, 0])]),
        Tests([block([1_000_000_000, 1_000_000_000])]),
        Tests([block([1, 1, 2])]),
        Tests([block([0, 1_000_000_000, 0, 1_000_000_000])]),
        Tests([block(List(random, Between(random, 2, 20), 0, 10)) for _ in range(100)]),
        Tests([block(List(random, Between(random, 2, 2000), 0, 1_000_000_000)) for _ in range(10)]),
        Tests([half_zeros() for _ in range(2)]),
        Tests([block(List(random, 20, 0, 1_000_000_000)) for _ in range(10000)]),
        Tests([block(List(random, 200000, 0, 1_000_000_000))]),
        Tests([block(List(random, 200000, 1_000_000_000 - 10, 1_000_000_000))]),
        Tests([block([1_000_000_000] * 200000)]),
    ]


if __name__ == "__main__":
    import sys

    MOD = 1_000_000_007
    read = sys.stdin.readline
    answers = []

    for _ in range(int(read())):
        n = int(read())
        values = read().split()
        prefix = 0
        products = 0
        for x in map(int, values):
            products += prefix * x
            prefix += x

        pairs = n * (n - 1) // 2
        inverse = pow(pairs % MOD, MOD - 2, MOD)
        answers.append(str(products * inverse % MOD))

    print("\n".join(answers))
