n, k = map(int, input().split())
target = (1 << (k + 1)) - 1
ans = 0
for _ in range(n):
    x = int(input())
    mask = 0
    while x > 0:
        d = x % 10
        if d <= k:
            mask |= 1 << d
        x //= 10
    if mask == target:
        ans += 1
print(ans)
