n, t, c = map(int, input().split())
a = list(map(int, input().split()))

pref = [0] * (n + 1)
for i in range(n):
    bad = 1 if a[i] > t else 0
    pref[i + 1] = pref[i] + bad

ans = 0
for l in range(n - c + 1):
    if pref[l + c] - pref[l] == 0:
        ans += 1

print(ans)
