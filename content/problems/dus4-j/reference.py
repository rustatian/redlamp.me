import sys

MOD = 10**9 + 7
data = list(map(int, sys.stdin.read().split()))
n, l, r = data[0], data[1], data[2]
a = data[3 : 3 + n]

pref = [0] * (n + 1)
for i, val in enumerate(a):
    pref[i + 1] = pref[i] + val

dp_pref = [0] * (n + 2)
dp_pref[1] = 1  # dp[0] = 1

left = 0
right = 0
dp_i = 0
for i in range(1, n + 1):
    cur = pref[i]
    while left < i and cur - pref[left] > r:
        left += 1
    while right < i and cur - pref[right] >= l:
        right += 1
    dp_i = (dp_pref[right] - dp_pref[left]) % MOD if left < right else 0
    dp_pref[i + 1] = (dp_pref[i] + dp_i) % MOD

print(dp_i)
