import bisect
import itertools
import sys


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    q = int(data[1])
    a = sorted(int(x) for x in data[2 : 2 + n])
    p = list(itertools.accumulate(a, initial=0))
    total = p[n]
    out = []
    for raw_x in data[2 + n : 2 + n + q]:
        x = int(raw_x)
        pos = bisect.bisect_left(a, x)
        left = x * pos - p[pos]
        right = (total - p[pos]) - x * (n - pos)
        out.append(str(left + right))
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 50_000)
    q = r.Int(1, 50_000)
    for _ in range(n):
        r.Signed(-10**9, 10**9)
    for _ in range(q):
        r.Signed(-10**9, 10**9)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Join, Lines, List, Mulberry32

    random = Mulberry32(seed)

    def pack(a: list[int], xs: list[int]) -> str:
        return Lines([f"{len(a)} {len(xs)}", Join(a), Join(xs)])

    return [
        pack([0], [0]),
        pack([-10**9, 10**9], [-10**9, 0, 10**9]),
        pack([5, 5, 5, 5, 5], [5, 0, 10]),
        pack(List(random, 50, -100, 100), List(random, 50, -150, 150)),
        pack(List(random, 500, -10**6, 10**6), List(random, 500, -10**6, 10**6)),
        pack(List(random, 10_000, -10**9, 10**9), List(random, 10_000, -10**9, 10**9)),
        pack(List(random, 50_000, -10**9, 10**9), List(random, 5000, -10**9, 10**9)),
        pack([10**9] * 1000, [-10**9] * 1000),
        pack(list(range(-500, 501)), [-500, -250, 0, 250, 500]),
        pack(List(random, 200, 0, 10), List(random, 100, -5, 15)),
        pack([-10**9] * 20_000 + [10**9] * 20_000, [-10**9, 0, 10**9]),
        pack(List(random, 5000, -1000, 1000), [0] * 100),
    ]
