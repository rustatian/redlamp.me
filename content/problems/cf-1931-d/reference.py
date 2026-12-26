def validate(raw_input: str) -> None:
    from constraints import Need, Reader
    r = Reader(raw_input)
    total = 0
    for _ in range(r.Int(1, 10_000)):
        n = r.Int(2, 200_000)
        r.Int(1, 1_000_000_000)
        r.Int(1, 1_000_000_000)
        total += n
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(1, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests
    random = Mulberry32(seed)

    def divisible(x: int, y: int, a: list[int]) -> str:
        return f"{len(a)} {x} {y}\n{Join(a)}\n"

    return [
        "7\n6 5 2\n1 2 7 4 9 6\n7 9 5\n1 10 15 3 8 12 15\n9 4 10\n14 10 2 2 11 11 13 5 6\n9 5 6\n10 7 6 7 9 7 7 10 10\n9 6 2\n4 9 7 1 2 2 13 3 15\n9 2 3\n14 6 1 15 12 15 8 2 15\n10 5 7\n13 3 3 2 12 11 3 7 13 14\n",
        Tests([divisible(1, 1, [1, 1])]),
        Tests([divisible(2, 3, [Between(random, 1, 1_000_000_000)] * 6)]),
        Tests([divisible(1_000_000_000, 1_000_000_000, [1_000_000_000, 1, 1_000_000_000, 999_999_999, 1_000_000_000])]),
        Tests([divisible(3, 1, [3, 6, 9, 12])]),
        Tests([
            divisible(Between(random, 1, 10), Between(random, 1, 10), List(random, Between(random, 2, 20), 1, 100))
            for _ in range(100)
        ]),
        Tests([
            divisible(
                Between(random, 1, 100),
                Between(random, 1, 100),
                List(random, Between(random, 2, 2000), 1, 1_000_000_000),
            )
            for _ in range(10)
        ]),
        Tests([
            divisible(Between(random, 1, 20), Between(random, 1, 20), List(random, 20, 1, 1_000_000_000))
            for _ in range(10000)
        ]),
        Tests([divisible(1_000_000_000, 999_999_999, List(random, 200000, 1, 1_000_000_000))]),
        Tests([divisible(5, 7, List(random, 200000, 1, 1_000_000_000))]),
        Tests([divisible(2, 3, List(random, 100000, 1, 1_000_000_000)) for _ in range(2)]),
    ]


if __name__ == "__main__":
    import sys
    from bisect import bisect_left, bisect_right


    def count_pairs(values, x, y):
        keys = sorted((v % x, v % y) for v in values)
        pairs = 0
        for i, (rx, ry) in enumerate(keys):
            need = (-rx % x, ry)
            left = bisect_left(keys, need, i + 1)
            right = bisect_right(keys, need, i + 1)
            pairs += right - left
        return pairs


    read = sys.stdin.readline
    answers = []
    for _ in range(int(read())):
        n, x, y = map(int, read().split())
        values = list(map(int, read().split()))
        answers.append(str(count_pairs(values, x, y)))
    print("\n".join(answers))
