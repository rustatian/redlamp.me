import sys

n = int(sys.stdin.readline())
a = list(map(int, sys.stdin.readline().split()))
run = best = 1
for i in range(1, n):
    if a[i] >= a[i - 1]:
        run += 1
    else:
        run = 1
    best = max(best, run)
print(best)
