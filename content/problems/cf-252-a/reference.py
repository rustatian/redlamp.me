n = int(input())
a = list(map(int, input().split()))

pref = [0] * (n + 1)
for i in range(n):
    pref[i + 1] = pref[i] ^ a[i]

ans = a[0]
for l in range(n):
    for r in range(l, n):
        ans = max(ans, pref[r + 1] ^ pref[l])

print(ans)
