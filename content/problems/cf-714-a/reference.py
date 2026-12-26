l1, r1, l2, r2, k = map(int, input().split())

left = max(l1, l2)
right = min(r1, r2)

if left > right:
    print(0)
else:
    ans = right - left + 1
    if left <= k <= right:
        ans -= 1
    print(ans)
