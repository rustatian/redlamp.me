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
