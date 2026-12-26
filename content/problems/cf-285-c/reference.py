import sys

data = list(map(int, sys.stdin.buffer.read().split()))
n = data[0]
a = data[1 : n + 1]
a.sort()

moves = 0
for i in range(n):
    moves += abs(a[i] - (i + 1))

print(moves)
