n, k = map(int, input().split())
s = input().strip()
allowed = set(input().split())

ans = 0
cur = 0
for ch in s:
    if ch in allowed:
        cur += 1
    else:
        cur = 0
    ans += cur

print(ans)
