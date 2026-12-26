def validate(raw_input: str) -> None:
    from constraints import Reader
    r = Reader(raw_input)
    r.Int(1, 1_000_000_000)
    r.Int(1, 1_000_000_000)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, Mulberry32
    random = Mulberry32(seed)

    def line(*values: int) -> str:
        return Join(values) + "\n"

    return [
        line(1, 3),
        line(2, 2),
        line(1, 1),
        line(5, 2),
        line(1, 500_000_003),
        *(line(Between(random, 1, 1_000_000_000), Between(random, 1, 1_000_000_000)) for _ in range(4)),
        line(1_000_000_000, 1),
        line(1, 1_000_000_000),
        line(1_000_000_000, 1_000_000_000),
    ]


if __name__ == "__main__":
    n, m = map(int, input().split())
    MOD = 1_000_000_007
    choices = (pow(2, m, MOD) - 1) % MOD
    answer = pow(choices, n, MOD)
    print(answer)
