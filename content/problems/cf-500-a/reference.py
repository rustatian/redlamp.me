import sys

data = sys.stdin.read().split()
n = int(data[0])
t = int(data[1])
a = [int(x) for x in data[2 : n + 1]]

pos = 1
while pos < t:
    pos += a[pos - 1]

print("YES" if pos == t else "NO")
