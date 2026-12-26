def solve():
    k = int(input())
    target = 10
    max_len = 8

    dp = [[0] * (target + 1) for _ in range(max_len + 1)]
    dp[0][0] = 1
    for length in range(1, max_len + 1):
        for s in range(target + 1):
            for d in range(min(9, s) + 1):
                dp[length][s] += dp[length - 1][s - d]

    length = 1
    while dp[length][target] < k:
        length += 1

    rem = target
    ans = 0
    for pos in range(length, 0, -1):
        for d in range(min(9, rem) + 1):
            cnt = dp[pos - 1][rem - d]
            if k <= cnt:
                ans = ans * 10 + d
                rem -= d
                break
            k -= cnt
    print(ans)


solve()
