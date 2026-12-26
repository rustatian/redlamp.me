import sys

data = list(map(int, sys.stdin.read().split()))
n, m = data[0], data[1]
a = data[2 : 2 + n]
b = data[2 + n : 2 + n + m]

j = 0
for x in a:
    if j < m and x >= b[j]:
        j += 1

print("yes" if j == m else "no")
