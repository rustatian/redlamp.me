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
