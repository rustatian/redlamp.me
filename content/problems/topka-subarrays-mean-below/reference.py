import sys


def count_inversions(a: list[int]) -> int:
    n = len(a)
    buf = [0] * n
    inv = 0
    step = 1
    while step < n:
        for l in range(0, n - step, step * 2):
            m = l + step
            r = min(l + step * 2, n)
            if a[m - 1] <= a[m]:
                continue
            i, j, k = l, m, l
            while i < m and j < r:
                if a[i] <= a[j]:
                    buf[k] = a[i]
                    i += 1
                else:
                    buf[k] = a[j]
                    j += 1
                    inv += m - i
                k += 1
            if i < m:
                buf[k:r] = a[i:m]
            elif j < r:
                buf[k:r] = a[j:r]
            a[l:r] = buf[l:r]
        step *= 2
    return inv


def main() -> None:
    data = sys.stdin.read().split()
    n = int(data[0])
    x = int(data[1])
    b = [0] * (n + 1)
    acc = 0
    for i in range(n):
        acc += int(data[2 + i]) - x
        b[i + 1] = acc
    sys.stdout.write(f"{count_inversions(b)}\n")


if __name__ == "__main__":
    main()


def validate(raw_input: str) -> None:
    from constraints import Reader

    r = Reader(raw_input)
    n = r.Int(1, 50_000)
    r.Signed(-10**9, 10**9)
    for _ in range(n):
        r.Signed(-10**9, 10**9)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Join, Lines, List, Mulberry32

    random = Mulberry32(seed)

    def pack(x: int, a: list[int]) -> str:
        return Lines([f"{len(a)} {x}", Join(a)])

    return [
        pack(0, [0]),
        pack(0, [-1]),
        pack(10**9, [-10**9] * 100),
        pack(-10**9, [10**9] * 100),
        pack(5, list(range(10, 0, -1))),
        pack(5, list(range(1, 11))),
        pack(0, List(random, 50, -10, 10)),
        pack(100, List(random, 500, 0, 200)),
        pack(0, List(random, 5000, -10**6, 10**6)),
        pack(-50, List(random, 20_000, -1000, 1000)),
        pack(1, [1, 0, 2, 0, 1, 2, 0]),
        pack(10, List(random, 300, -20, 40)),
    ]
