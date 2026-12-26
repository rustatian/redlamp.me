def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    side = 1000
    sum_n = 0
    sum_q = 0
    for _ in range(r.Int(1, 100)):
        n = r.Int(1, 100_000)
        q = r.Int(1, 100_000)
        sum_n += n
        sum_q += q
        Need(sum_n <= 100_000 and sum_q <= 100_000)
        for _ in range(n):
            r.Int(1, side)
            r.Int(1, side)
        for _ in range(q):
            hs = r.Int(1, side - 1)
            ws = r.Int(1, side - 1)
            r.Int(hs + 1, side)
            r.Int(ws + 1, side)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, From, Mulberry32, Tests

    random = Mulberry32(seed)

    def rectangles(n: int, q: int, hi: int, whole: bool) -> str:
        rows = [f"{n} {q}"]
        for _ in range(n):
            rows.append(f"{Between(random, 1, hi)} {Between(random, 1, hi)}")
        top = min(hi + 1, 1000)
        for _ in range(q):
            if whole:
                rows.append("1 1 1000 1000")
            else:
                hs = Between(random, 1, top - 1)
                ws = Between(random, 1, top - 1)
                hb = Between(random, hs + 1, top)
                wb = Between(random, ws + 1, top)
                rows.append(f"{hs} {ws} {hb} {wb}")
        return "\n".join(rows) + "\n"

    # Every input has t <= 3 so a Python solution can build a 1001 x 1001 table per test.
    return [
        "1\n1 1\n1 1\n1 1 2 2\n",
        "1\n1 1\n2 2\n1 1 3 3\n",
        "1\n1 1\n1000 1000\n999 999 1000 1000\n",
        "1\n2 2\n500 500\n500 501\n499 499 501 501\n499 499 501 502\n",
        *From(
            4,
            lambda _: Tests(
                From(
                    Between(random, 1, 3),
                    lambda _: rectangles(
                        Between(random, 1, 50), Between(random, 1, 50), 20, False
                    ),
                )
            ),
        ),
        Tests([rectangles(30_000, 20_000, 1000, False)]),
        Tests([rectangles(30_000, 20_000, 1000, True)]),
        Tests(From(2, lambda _: rectangles(10_000, 10_000, 1000, False))),
    ]


if __name__ == "__main__":
    import sys

    C = 1000  # стороны прямоугольников от 1 до C
    data = sys.stdin.buffer.read().split()
    t = int(data[0])
    pos = 1
    out = []
    for _ in range(t):
        n, q = int(data[pos]), int(data[pos + 1])
        pos += 2
        # A[h][w] - сумма площадей всех прямоугольников h × w
        A = [[0] * (C + 1) for _ in range(C + 1)]
        for _ in range(n):
            h, w = int(data[pos]), int(data[pos + 1])
            pos += 2
            A[h][w] += h * w
        # P[h][w] - сумма A в строках 1..h и столбцах 1..w
        P = [[0] * (C + 1) for _ in range(C + 1)]
        for h in range(1, C + 1):
            a, up, cur = A[h], P[h - 1], P[h]
            for w in range(1, C + 1):
                # клетка + сверху + слева - угол
                cur[w] = a[w] + up[w] + cur[w - 1] - up[w - 1]
        for _ in range(q):
            hs, ws, hb, wb = int(data[pos]), int(data[pos + 1]), int(data[pos + 2]), int(data[pos + 3])
            pos += 4
            # строки hs + 1..hb - 1, столбцы ws + 1..wb - 1
            out.append(P[hb - 1][wb - 1] - P[hs][wb - 1] - P[hb - 1][ws] + P[hs][ws])
    print("\n".join(map(str, out)))
