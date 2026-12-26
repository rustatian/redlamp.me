n, k = map(int, input().split())
ans = 1

while k % 2 == 0:
    k //= 2
    ans += 1

print(ans)
