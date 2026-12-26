import sys

data = list(map(int, sys.stdin.read().split()))
n = data[0]
best = data[1]
for i in range(2, n + 1):
    if data[i] > best:
        best = data[i]
print(best)
