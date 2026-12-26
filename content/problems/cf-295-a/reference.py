def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 100_000)
    m = r.Int(1, 100_000)
    k = r.Int(1, 100_000)
    for _ in range(n):
        r.Int(0, 100_000)
    for _ in range(m):
        lo = r.Int(1, n)
        r.Int(lo, n)
        r.Int(0, 100_000)
    for _ in range(k):
        x = r.Int(1, m)
        r.Int(x, m)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Join, List, Mulberry32

    random = Mulberry32(seed)

    def segment(size: int, length: int) -> tuple[int, int]:
        lo = Between(random, 1, size)
        return lo, Between(random, lo, min(size, lo + length - 1))

    def operations_input(
        a: list[int],
        m: int,
        k: int,
        op_length: int,
        hi_d: int,
        query_length: int,
        whole: bool,
    ) -> str:
        n = len(a)
        rows = [f"{n} {m} {k}", Join(a)]
        for _ in range(m):
            lo, r = segment(n, op_length)
            rows.append(f"{lo} {r} {Between(random, 0, hi_d)}")
        for _ in range(k):
            x, y = (1, m) if whole else segment(m, query_length)
            rows.append(f"{x} {y}")
        return "\n".join(rows) + "\n"

    def make_medium(i: int) -> str:
        hi = 10 if i % 2 == 0 else 100_000
        n = Between(random, 1, 30)
        m = Between(random, 1, 30)
        return operations_input(
            List(random, n, 0, hi), m, Between(random, 1, 30), n, hi, m, False
        )

    # A loop over operations for each query performs k * m = 9 * 10^8 steps on the second largest input.
    return [
        "1 1 1\n0\n1 1 0\n1 1\n",
        "1 1 1\n100000\n1 1 100000\n1 1\n",
        "3 2 1\n0 0 0\n1 3 5\n2 2 7\n1 2\n",
        *From(4, make_medium),
        operations_input(
            List(random, 30_000, 0, 100_000),
            30_000,
            30_000,
            30_000,
            100_000,
            30_000,
            False,
        ),
        operations_input(
            List(random, 30_000, 0, 100_000),
            30_000,
            30_000,
            10,
            100_000,
            0,
            True,
        ),
        operations_input(
            List(random, 30_000, 0, 100_000),
            30_000,
            30_000,
            10,
            9,
            10,
            False,
        ),
    ]


if __name__ == "__main__":
    import sys

    input = sys.stdin.readline
    n, m, k = map(int, input().split())
    a = list(map(int, input().split()))
    ops = [tuple(map(int, input().split())) for _ in range(m)]

    # запрос [x, y] прибавляет 1 к cnt операций с x по y
    cd = [0] * (m + 1)
    for _ in range(k):
        x, y = map(int, input().split())
        cd[x - 1] += 1
        cd[y] -= 1

    ad = [0] * (n + 1)
    cnt = 0
    for i in range(m):
        # после сложения cnt это число запросов с операцией номер i + 1
        cnt += cd[i]
        l, r, d = ops[i]
        ad[l - 1] += d * cnt
        ad[r] -= d * cnt

    s = 0
    for i in range(n):
        # после сложения s это вся прибавка к элементу номер i + 1
        s += ad[i]
        a[i] += s
    print(" ".join(map(str, a)))
