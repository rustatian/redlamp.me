def validate(raw_input: str) -> None:
    from constraints import Need, Reader

    r = Reader(raw_input)
    t = r.Int(1, 1_000)
    total = 0
    for _ in range(t):
        n = r.Int(1, 100)
        m = r.Int(3, 200_000)
        r.Int(1, n)
        r.Int(1, m)
        total += n * m
        Need(total <= 200_000)
        for _ in range(n):
            r.Int(0, 0)
            for _ in range(m - 2):
                r.Int(0, 1_000_000)
            r.Int(0, 0)
    r.End()


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Join, List, Mulberry32, Tests

    random = Mulberry32(seed)

    def bridges(k: int, d: int, rows: list[list[int]]) -> str:
        header = f"{len(rows)} {len(rows[0])} {k} {d}\n"
        return header + "".join(Join(row) + "\n" for row in rows)

    def river(n: int, m: int, deep: int) -> list[list[int]]:
        rows: list[list[int]] = []
        for _ in range(n):
            row = List(random, m, 0, deep)
            row[0] = 0
            row[m - 1] = 0
            rows.append(row)
        return rows

    out = [
        "1\n1 3 1 1\n0 0 0\n",
        "1\n1 3 1 3\n0 7 0\n",
        "1\n2 4 2 1\n0 1 1 0\n0 1 1 0\n",
        "1\n3 5 1 5\n0 9 9 9 0\n0 8 8 8 0\n0 7 7 7 0\n",
    ]
    for _ in range(4):
        blocks: list[str] = []
        for _ in range(20):
            n = Between(random, 1, 5)
            m = Between(random, 3, 50)
            blocks.append(bridges(Between(random, 1, n), Between(random, 1, m), river(n, m, 20)))
        out.append(Tests(blocks))
    # Taking the minimum of the last d + 1 dp values takes about 1.5 * 10^10 reads for m = 200_000 and d = 100_000.
    out.extend([
        Tests([bridges(1, 100_000, river(1, 200_000, 1_000_000))]),
        Tests([bridges(50, 1000, river(100, 2000, 1_000_000))]),
        Tests([bridges(1, 2, river(2, 100_000, 1_000_000))]),
        Tests([bridges(1, Between(random, 1, 100), river(2, 100, 1_000_000)) for _ in range(1000)]),
    ])
    return out


if __name__ == "__main__":
    import sys
    from collections import deque


    def row_cost(a, d):
        m = len(a)
        dp = [0] * m
        dp[0] = 1  # опора на берегу стоит 0 + 1
        dq = deque([0])  # столбцы окна, dp растёт от начала к концу
        for j in range(1, m):
            # предыдущая опора стоит в столбцах j - d - 1..j - 1
            if dq[0] < j - d - 1:
                dq.popleft()
            dp[j] = a[j] + 1 + dp[dq[0]]
            while dp[dq[-1]] >= dp[j]:
                dq.pop()
            dq.append(j)
        return dp[-1]


    def main():
        t = int(sys.stdin.readline())
        out = []
        for _ in range(t):
            n, _, k, d = map(int, sys.stdin.readline().split())
            cost = [row_cost(list(map(int, sys.stdin.readline().split())), d) for _ in range(n)]
            s = sum(cost[:k])
            best = s
            for i in range(k, n):
                s += cost[i] - cost[i - k]
                best = min(best, s)
            out.append(best)
        print("\n".join(map(str, out)))


    main()
