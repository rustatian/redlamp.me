import sys

tokens = sys.stdin.read().split()
n = int(tokens[0])

mx = int(tokens[1])
cur = 1
best = 1
for i in range(2, n + 1):
    x = int(tokens[i])
    if x > mx:
        mx = x
        cur = 1
        best = 1
    elif x == mx:
        cur += 1
        if cur > best:
            best = cur
    else:
        cur = 0

print(best)
