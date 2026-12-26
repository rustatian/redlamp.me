import sys

read = sys.stdin.readline
n = int(read())
left = 0
for _ in range(n):
    x, y = map(int, read().split())
    if x < 0:
        left += 1

right = n - left
print("Yes" if min(left, right) <= 1 else "No")
