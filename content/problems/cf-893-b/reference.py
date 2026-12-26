n = int(input())

ans = 1
k = 1
while True:
    beautiful = (2 ** k - 1) * (2 ** (k - 1))
    if beautiful > n:
        break
    if n % beautiful == 0:
        ans = beautiful
    k += 1

print(ans)
