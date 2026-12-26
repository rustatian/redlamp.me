n, a, b = map(int, input().split())

left = 1
right = min(a, b)
ans = 1

while left <= right:
    mid = (left + right) // 2
    if a // mid + b // mid >= n:
        ans = mid
        left = mid + 1
    else:
        right = mid - 1

print(ans)
