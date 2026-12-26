n = int(input())
lucky = [4, 7]
i = 0
ans = "NO"
while i < len(lucky):
    x = lucky[i]
    i += 1
    if x <= n:
        if n % x == 0:
            ans = "YES"
            break
        if 10 * x + 4 <= n:
            lucky.append(10 * x + 4)
        if 10 * x + 7 <= n:
            lucky.append(10 * x + 7)
print(ans)
