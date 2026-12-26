n = int(input())
a = list(map(int, input().split()))

min_val = a[0]
prev = 0
ans = n

for i in range(1, n):
    if a[i] < min_val:
        min_val = a[i]
        prev = i
        ans = n
    elif a[i] == min_val:
        ans = min(ans, i - prev)
        prev = i

print(ans)
