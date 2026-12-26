n, x = map(int, input().split())
ans = 0
i = 1
while i * i <= x and i <= n:
    if x % i == 0:
        j = x // i
        if j <= n:
            if i == j:
                ans += 1
            else:
                ans += 2
    i += 1
print(ans)
