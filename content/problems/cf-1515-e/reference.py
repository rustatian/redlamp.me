import sys


def solve() -> None:
    n, mod = map(int, sys.stdin.buffer.read().split())
    # dp[length][j]: ways to have total length ON computers in j blocks
    # separated by gaps of at least 2 OFF computers.
    max_cols = n // 2 + 3
    dp = [[0] * max_cols for _ in range(n + 4)]
    dp[1][1] = 1

    for length in range(1, n):
        row = dp[length]
        row1 = dp[length + 1]
        row2 = dp[length + 2]
        row3 = dp[length + 3]
        limit_j = min(length, (n - length) // 2 + 1)
        for j in range(1, limit_j + 1):
            v = row[j]
            if not v:
                continue
            # 1. Start a new block in one of j + 1 slots.
            row1[j + 1] = (row1[j + 1] + v * (j + 1)) % mod
            # 2. Extend one end of a block by 1 (no auto) or by 2 (1 auto).
            ext = v * (2 * j) % mod
            row1[j] = (row1[j] + ext) % mod
            row2[j] = (row2[j] + ext) % mod
            if j >= 2:
                jm1 = j - 1
                # 3. Merge two blocks across a gap of 2 (either cell).
                row2[jm1] = (row2[jm1] + v * (2 * jm1)) % mod
                # 4. Merge two blocks across a gap of 3 (middle cell).
                row3[jm1] = (row3[jm1] + v * jm1) % mod

    print(dp[n][1] % mod)


solve()
