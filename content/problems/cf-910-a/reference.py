import sys

n, d = map(int, sys.stdin.readline().split())
s = sys.stdin.readline()
pos = last = 1
jumps = 0
for point in range(2, n + 1):
    if s[point - 1] == "1":
        last = point
    if point == min(pos + d, n):
        if last == pos:
            jumps = -1
            break
        pos = last
        jumps += 1
print(jumps)
