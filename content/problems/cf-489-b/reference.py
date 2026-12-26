n = int(input())
a = sorted(map(int, input().split()))
m = int(input())
b = sorted(map(int, input().split()))

dp = [[0] * (m + 1) for _ in range(n + 1)]

for i in range(1, n + 1):
    for j in range(1, m + 1):
        best = max(dp[i - 1][j], dp[i][j - 1])
        if abs(a[i - 1] - b[j - 1]) <= 1:
            best = max(best, dp[i - 1][j - 1] + 1)
        dp[i][j] = best

print(dp[n][m])
