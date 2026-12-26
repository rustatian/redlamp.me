x = int(input())

ans = 0
while x > 0:
    x &= x - 1
    ans += 1

print(ans)
