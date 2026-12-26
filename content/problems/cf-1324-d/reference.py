import sys

data = list(map(int, sys.stdin.buffer.read().split()))
n = data[0]
a = data[1:1 + n]
b = data[1 + n:1 + 2 * n]

c = sorted(ai - bi for ai, bi in zip(a, b))
left = 0
right = n - 1
ans = 0
while left < right:
    if c[left] + c[right] > 0:
        # Все пары (k, right) для left <= k < right дают сумму > 0
        ans += right - left
        right -= 1
    else:
        left += 1

print(ans)
