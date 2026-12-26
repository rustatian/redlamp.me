import sys

read = sys.stdin.readline
n = int(read())
a = list(map(int, read().split()))
cur = best = 1
for i in range(1, n):
    if a[i] > a[i - 1]:
        cur += 1
    else:
        cur = 1
    best = max(best, cur)
print(best)
